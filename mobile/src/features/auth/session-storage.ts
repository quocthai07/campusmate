import type { AuthResponse } from '@/api/identity';
// Web is a UI preview target; never persist a bearer token in localStorage.
let session: AuthResponse | null = null;
export async function readSession() { return session; }
export async function saveSession(value: AuthResponse | null) { session = value; }
