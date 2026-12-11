import { apiJson, jsonBody } from './client';
export type User = { id: string; fullName: string; email: string; timeZoneId: string };
export type AuthResponse = { accessToken: string; tokenType: string; expiresAt: string; user: User };
export const signIn = (email: string, password: string) => apiJson<AuthResponse>('/auth/login', jsonBody('POST', { email: email.trim(), password }));
export const register = (fullName: string, email: string, password: string) => apiJson<AuthResponse>('/auth/register', jsonBody('POST', { fullName: fullName.trim(), email: email.trim(), password }));
export const getMe = () => apiJson<User>('/me');
