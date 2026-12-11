const apiUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
const previewEnabled = __DEV__ && process.env.EXPO_PUBLIC_SUBJECTS_PREVIEW === '1';
let previewSession: Promise<string> | undefined;

async function createPreviewSession(baseUrl: string) {
  const host = new URL(baseUrl).hostname;
  if (!['localhost', '127.0.0.1', '[::1]'].includes(host)) {
    throw new Error('Chế độ thử Subjects cần kết nối API local.');
  }

  const response = await fetch(baseUrl + '/api/v1/dev/subjects-session', { method: 'POST' });
  if (!response.ok) throw new Error('Không mở được phiên chạy thử Subjects.');
  const body = await response.json() as { accessToken?: string };
  if (!body.accessToken) throw new Error('API chạy thử không trả về phiên hợp lệ.');
  return body.accessToken;
}

function getPreviewSession(baseUrl: string) {
  previewSession ??= createPreviewSession(baseUrl).catch(error => {
    previewSession = undefined;
    throw error;
  });
  return previewSession;
}

export async function apiRequest(path: string, init?: RequestInit): Promise<Response> {
  if (!apiUrl) throw new Error('Chưa cấu hình địa chỉ API CampusMate.');
  if (!__DEV__ && !apiUrl.startsWith('https://')) throw new Error('API CampusMate cần địa chỉ HTTPS.');

  if (!previewEnabled) return fetch(apiUrl + path, init);

  const headers = new Headers(init?.headers);
  const session = getPreviewSession(apiUrl);
  headers.set('Authorization', 'Bearer ' + await session);
  const response = await fetch(apiUrl + path, { ...init, headers });
  if (response.status !== 401) return response;

  if (previewSession === session) previewSession = undefined;
  headers.set('Authorization', 'Bearer ' + await getPreviewSession(apiUrl));
  return fetch(apiUrl + path, { ...init, headers });
}
