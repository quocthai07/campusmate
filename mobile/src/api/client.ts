import { getCacheNamespace, readCache, writeCache } from './cache';
import type { SessionTokens } from './session-tokens';

let session: SessionTokens | null = null;
let online = true;
const requests = new Set<AbortController>();
export const apiConfigured = Boolean(process.env.EXPO_PUBLIC_API_URL?.trim());
export function setApiOnline(value: boolean) { online = value; }
export function configureApiSession(next: SessionTokens | null) {
  requests.forEach(controller => controller.abort());
  session = next;
}
export class ApiError extends Error {
  constructor(message: string, public status = 0, public fields: Record<string, string[]> = {}, public code?: string) {
    super(message); this.name = 'ApiError';
  }
}
export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Chưa thể thực hiện. Vui lòng thử lại.';
}
export async function apiRequest(path: string, init: RequestInit = {}): Promise<Response> {
  if (path.startsWith('/api/v1/auth/') || !session) return send(path, init);

  const active = session;
  const attempt = async (token: string) => {
    if (session !== active) throw new ApiError('Phiên đăng nhập đã thay đổi.');
    const response = await send(path, init, token);
    if (session !== active) throw new ApiError('Phiên đăng nhập đã thay đổi.');
    return response;
  };
  const token = await active.access();
  const response = await attempt(token);
  if (response.status !== 401 || init.signal?.aborted) return response;
  const retry = await attempt(await active.access(token));
  if (retry.status === 401) active.expire();
  return retry;
}

async function send(path: string, init: RequestInit, accessToken?: string): Promise<Response> {
  const base = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');
  if (!base) throw new ApiError('Chưa thể kết nối dịch vụ. Vui lòng thử lại sau.');
  if (!/^https:\/\//i.test(base) && !(__DEV__ && /^http:\/\//i.test(base))) throw new ApiError('Kết nối cần được bảo mật bằng HTTPS.');
  if (!online) throw new ApiError('Bạn đang ngoại tuyến. Nội dung vẫn được giữ để thử lại.');
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (init.signal?.aborted) controller.abort();
  init.signal?.addEventListener('abort', cancel, { once: true });
  const timeout = setTimeout(() => controller.abort(), 15000);
  // Auth calls (especially an in-flight refresh before logout) don't use the bearer.
  if (accessToken) requests.add(controller);
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (accessToken) headers.set('Authorization', 'Bearer ' + accessToken);
  try {
    return await fetch(base + path, { ...init, headers, signal: controller.signal });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new ApiError(controller.signal.aborted ? 'Kết nối quá lâu. Vui lòng thử lại.' : 'Không kết nối được. Kiểm tra mạng rồi thử lại.');
  } finally {
    clearTimeout(timeout); requests.delete(controller); init.signal?.removeEventListener('abort', cancel);
  }
}
const fieldCodes: Record<string, string> = {
  required: 'Vui lòng nhập thông tin này.', too_short: 'Mật khẩu cần ít nhất 8 ký tự.',
  too_long: 'Thông tin vượt quá độ dài cho phép.', invalid_format: 'Định dạng chưa hợp lệ.',
};
const identityErrors: Record<string, string> = {
  invalid_credentials: 'Email hoặc mật khẩu chưa đúng.',
  email_taken: 'Email này đã được đăng ký. Hãy đăng nhập hoặc chọn Quên mật khẩu.',
  email_not_verified: 'Bạn cần xác thực email để đăng nhập.',
  invalid_code: 'Mã không đúng hoặc đã hết hạn. Hãy yêu cầu mã mới.',
  rate_limited: 'Bạn đã thử quá nhiều lần. Hãy chờ rồi thử lại.',
  email_unavailable: 'Chưa gửi được email. Vui lòng thử lại sau.',
  google_unavailable: 'Dịch vụ đăng nhập Google chưa sẵn sàng.',
  invalid_google_token: 'Không xác thực được tài khoản. Hãy dùng Gmail hoặc Google Workspace đã xác minh.',
  google_account_conflict: 'Email này đã liên kết với tài khoản Google khác.',
  identity_changed: 'Tài khoản vừa thay đổi. Vui lòng thử lại.',
};
export async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => null);
  if (response.ok) return body as T;
  const fields: Record<string, string[]> = {};
  for (const [key, values] of Object.entries(body?.errors ?? {})) {
    fields[key] = (Array.isArray(values) ? values : [values]).map(value => fieldCodes[String(value)] ?? String(value));
  }
  const common: Record<number, string> = { 401: 'Phiên đăng nhập đã hết hạn.', 404: 'Nội dung không còn tồn tại.', 413: 'Tệp vượt quá giới hạn 10 MB.' };
  const message = identityErrors[body?.code] || Object.values(fields).flat().join(' ')
    || common[response.status] || 'Chưa thể thực hiện. Vui lòng thử lại.';
  throw new ApiError(message, response.status, fields, body?.code);
}
export async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  return parseResponse<T>(await apiRequest('/api/v1' + path, init));
}
export function jsonBody(method: 'POST' | 'PUT', value: unknown): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) };
}
// Keep the existing Subjects Response contract; cache only confirmed GET responses.
export async function cachedApiRequest(path: string, init: RequestInit = {}, onCache?: (cachedAt?: string) => void) {
  const key = 'http:' + path;
  const scope = getCacheNamespace();
  if ((init.method ?? 'GET') !== 'GET') return apiRequest(path, init);
  try {
    const response = await apiRequest(path, init);
    if (response.ok) { await writeCache(key, await response.clone().json(), scope); onCache?.(undefined); }
    return response;
  } catch (error) {
    if (init.signal?.aborted || scope !== getCacheNamespace()) throw error;
    const cache = await readCache(key, scope);
    if (!cache) throw error;
    onCache?.(cache.cachedAt);
    return new Response(JSON.stringify(cache.data), { status: 200, headers: { 'Content-Type': 'application/json', 'X-CampusMate-Cached': cache.cachedAt } });
  }
}
