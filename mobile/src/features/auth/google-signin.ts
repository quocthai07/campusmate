export const googleAvailable = false;

export async function requestGoogleIdToken(): Promise<string | null> {
  throw new Error('Đăng nhập Google chỉ hỗ trợ trên bản Android đã cấu hình OAuth.');
}

export async function signOutGoogle(): Promise<void> {
  // Không có SDK Google native trên web.
}
