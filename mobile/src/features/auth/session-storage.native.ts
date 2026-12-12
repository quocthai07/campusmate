import * as SecureStore from 'expo-secure-store';
import type { AuthResponse } from '@/api/identity';
const key = 'campusmate.session.v1';
export async function readSession(): Promise<AuthResponse | null> {
  const value = await SecureStore.getItemAsync(key);
  try { return value ? JSON.parse(value) as AuthResponse : null; } catch { return null; }
}
export async function saveSession(value: AuthResponse | null) {
  if (value) await SecureStore.setItemAsync(key, JSON.stringify(value), { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
  else await SecureStore.deleteItemAsync(key);
}
