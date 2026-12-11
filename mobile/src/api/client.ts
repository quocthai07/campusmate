import { getCacheNamespace, readCache, writeCache } from './cache';

let accessToken: string | null = null;
let online = true;
let unauthorized: (() => void) | undefined;
const requests = new Set<AbortController>();
export const apiConfigured = Boolean(process.env.EXPO_PUBLIC_API_URL?.trim());
export function setApiOnline(value: boolean) { online = value; }
export function configureApiSession(token: string | null, onUnauthorized?: () => void) {
  requests.forEach(controller => controller.abort());
  accessToken = token; unauthorized = onUnauthorized;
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
  const base = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');
  if (!base) throw new ApiError('Chưa thể kết nối dịch vụ. Vui lòng thử lại sau.');
  if (!/^https:\/\//i.test(base) && !(__DEV__ && /^http:\/\//i.test(base))) throw new ApiError('Kết nối cần được bảo mật bằng HTTPS.');
  if (!online) throw new ApiError('Bạn đang ngoại tuyến. Nội dung vẫn được giữ để thử lại.');
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (init.signal?.aborted) controller.abort();
  init.signal?.addEventListener('abort', cancel, { once: true });
  const timeout = setTimeout(() => controller.abort(), 15000);
  requests.add(controller);
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  const isPublic = path === '/api/v1/auth/login' || path === '/api/v1/auth/register';
  if (accessToken && !isPublic) headers.set('Authorization', 'Bearer ' + accessToken);
  try {
    const response = await fetch(base + path, { ...init, headers, signal: controller.signal });
    if (response.status === 401 && !isPublic) unauthorized?.();
    return response;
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
export async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => null);
  if (response.ok) return body as T;
  const fields: Record<string, string[]> = {};
  for (const [key, values] of Object.entries(body?.errors ?? {})) {
    fields[key] = (Array.isArray(values) ? values : [values]).map(value => fieldCodes[String(value)] ?? String(value));
  }
  const common: Record<number, string> = { 401: 'Phiên đăng nhập đã hết hạn.', 404: 'Nội dung không còn tồn tại.', 413: 'Tệp vượt quá giới hạn 10 MB.' };
  const message = body?.code === 'invalid_credentials' ? 'Email hoặc mật khẩu chưa đúng.'
    : body?.code === 'email_taken' ? 'Email này đã được đăng ký.'
      : Object.values(fields).flat().join(' ') || common[response.status] || 'Chưa thể thực hiện. Vui lòng thử lại.';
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
