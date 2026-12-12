import type { AuthResponse } from './identity';

export function canRestore(session: AuthResponse | null): session is AuthResponse {
  return !!session?.refreshToken && Date.parse(session.refreshExpiresAt) > Date.now();
}

// Each login gets an independent coordinator. A rotated refresh token is single-use,
// so all requests that encounter the same expired access token must share one renewal.
export function createSessionTokens(
  initial: AuthResponse,
  refresh: (token: string) => Promise<AuthResponse>,
  persist: (value: AuthResponse) => Promise<void>,
  onExpired: () => void,
) {
  let current = initial;
  let pending: Promise<string> | undefined;
  let closed = false;

  function expire() {
    if (closed) return;
    closed = true;
    onExpired();
  }

  async function renew() {
    try {
      const next = await refresh(current.refreshToken);
      current = next;
      if (!closed) await persist(next);
      return next.accessToken;
    } catch (error) {
      // Keep the session and offline cache on network errors or server outages.
      if (error instanceof Error && 'status' in error && error.status === 401) expire();
      throw error;
    } finally {
      pending = undefined;
    }
  }

  return {
    async access(rejected?: string) {
      if (closed || !canRestore(current)) {
        expire();
        throw new Error('Phiên đăng nhập đã hết hạn.');
      }
      if (pending) return pending;
      if (Date.parse(current.expiresAt) > Date.now() && rejected !== current.accessToken) {
        return current.accessToken;
      }
      pending = renew();
      return pending;
    },
    expire,
    async close() {
      closed = true;
      // Logout must revoke the latest token even if a rotation was in flight.
      await pending?.catch(() => undefined);
      return current.refreshToken;
    },
  };
}

export type SessionTokens = ReturnType<typeof createSessionTokens>;
