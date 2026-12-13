import { apiJson, jsonBody } from './client';

export type User = { id: string; fullName: string; email: string; timeZoneId: string };
export type AuthResponse = {
  accessToken: string;
  tokenType: string;
  expiresAt: string;
  refreshToken: string;
  refreshExpiresAt: string;
  user: User;
};

function post<T>(action: string, body: unknown) {
  return apiJson<T>('/auth/' + action, jsonBody('POST', body));
}

export const register = (fullName: string, email: string, password: string) =>
  post<{ email: string; requiresEmailVerification: true }>('register', { fullName: fullName.trim(), email: email.trim(), password });
export const signIn = (email: string, password: string) =>
  post<AuthResponse>('login', { email: email.trim(), password });
export const verifyEmail = (email: string, code: string) =>
  post<AuthResponse>('verify-email', { email: email.trim(), code });
export const resendVerification = (email: string) => post<void>('resend-verification', { email: email.trim() });
export const forgotPassword = (email: string) => post<void>('forgot-password', { email: email.trim() });
export const resetPassword = (email: string, code: string, newPassword: string) =>
  post<void>('reset-password', { email: email.trim(), code, newPassword });
export const signInWithGoogle = (idToken: string) => post<AuthResponse>('google', { idToken });
export const refresh = (refreshToken: string) => post<AuthResponse>('refresh', { refreshToken });
export const logout = (refreshToken: string) => post<void>('logout', { refreshToken });
export const getMe = () => apiJson<User>('/me');
