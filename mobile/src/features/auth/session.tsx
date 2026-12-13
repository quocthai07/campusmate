import { useNetworkState } from 'expo-network';
import { AppState } from 'react-native';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { configureApiSession, setApiOnline } from '@/api/client';
import { clearUserCache, setCacheNamespace } from '@/api/cache';
import * as identity from '@/api/identity';
import { canRestore, createSessionTokens, type SessionTokens } from '@/api/session-tokens';
import { clearReminders, initializeReminders, refreshReminders, setReminderAccount } from '@/features/reminders/notifications';
import { requestGoogleIdToken, signOutGoogle } from './google-signin';
import { readSession, saveSession } from './session-storage';

type Session = {
  ready: boolean;
  mode: 'signedOut' | 'live' | 'demo';
  user: identity.User | null;
  isOnline: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  verifyEmail: (email: string, code: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  enterDemo: () => void;
};

const Context = createContext<Session | null>(null);
export const demoAllowed = process.env.EXPO_PUBLIC_DEMO_MODE === '1';

// Serialize secure storage writes so a pending refresh cannot overwrite a later logout.
let writing = Promise.resolve();
function persist(value: identity.AuthResponse | null) {
  writing = writing.catch(() => undefined).then(() => saveSession(value));
  return writing;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<Pick<Session, 'ready' | 'mode' | 'user'>>({ ready: false, mode: 'signedOut', user: null });
  const current = useRef<SessionTokens | null>(null);
  const network = useNetworkState();
  const isOnline = network.isConnected !== false && network.isInternetReachable !== false;

  const clearLocal = useCallback(async () => {
    current.current = null;
    configureApiSession(null);
    setCacheNamespace('signed-out');
    setState({ ready: true, mode: 'signedOut', user: null });
    await Promise.all([persist(null), clearUserCache(), clearReminders()]);
  }, []);

  const signOut = useCallback(async () => {
    const session = current.current;
    // Always remove local credentials, including when the device is offline.
    const revoke = session?.close().then(identity.logout).catch(() => undefined);
    await Promise.all([clearLocal(), revoke, signOutGoogle()]);
  }, [clearLocal]);

  const activate = useCallback((response: identity.AuthResponse) => {
    const session = createSessionTokens(response, identity.refresh, persist, () => {
      if (current.current === session) void clearLocal().catch(() => undefined);
    });
    current.current = session;
    setCacheNamespace(`${process.env.EXPO_PUBLIC_API_URL ?? ''}:${response.user.id}`);
    configureApiSession(session);
    setReminderAccount(response.user.id);
    setState({ ready: true, mode: 'live', user: response.user });
  }, [clearLocal]);

  async function accept(response: identity.AuthResponse) {
    await persist(response);
    activate(response);
  }

  useEffect(() => {
    let cancelled = false;
    void readSession().then(async session => {
      if (cancelled) return;
      if (canRestore(session)) activate(session);
      else await clearLocal();
    }).catch(() => { if (!cancelled) setState({ ready: true, mode: 'signedOut', user: null }); });
    return () => { cancelled = true; };
  }, [activate, clearLocal]);

  useEffect(() => { setApiOnline(isOnline); }, [isOnline]);
  useEffect(() => {
    if (state.mode !== 'live') return;
    void initializeReminders();
    if (!isOnline) return;
    function checkSession() {
      // Verify restored sessions and see revocations on foreground/reconnect.
      void identity.getMe().then(() => refreshReminders()).catch(() => undefined);
    }
    checkSession();
    const subscription = AppState.addEventListener('change', value => { if (value === 'active') checkSession(); });
    return () => subscription.remove();
  }, [state.mode, state.user?.id, isOnline]);

  const value: Session = { ...state, isOnline, signOut,
    signIn: async (email, password) => accept(await identity.signIn(email, password)),
    register: async (name, email, password) => { await identity.register(name, email, password); },
    verifyEmail: async (email, code) => accept(await identity.verifyEmail(email, code)),
    signInWithGoogle: async () => {
      const idToken = await requestGoogleIdToken();
      if (idToken) await accept(await identity.signInWithGoogle(idToken));
    },
    enterDemo: () => {
      if (!demoAllowed) return;
      configureApiSession(null);
      setCacheNamespace('demo');
      void clearReminders().catch(() => undefined);
      setState({ ready: true, mode: 'demo', user: { id: 'demo', fullName: 'Nguyễn Hoàng Long', email: 'long@student.edu.vn', timeZoneId: 'Asia/Ho_Chi_Minh' } });
    },
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useSession() {
  const value = useContext(Context);
  if (!value) throw new Error('SessionProvider is required.');
  return value;
}
