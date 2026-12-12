import { useNetworkState } from 'expo-network';
import { AppState } from 'react-native';
import { createContext, useCallback, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { configureApiSession, setApiOnline } from '@/api/client';
import { clearUserCache, setCacheNamespace } from '@/api/cache';
import * as identity from '@/api/identity';
import { clearReminders, initializeReminders, refreshReminders, setReminderAccount } from '@/features/reminders/notifications';
import { readSession, saveSession } from './session-storage';

type Session = { ready: boolean; mode: 'signedOut' | 'live' | 'demo'; user: identity.User | null; isOnline: boolean;
  signIn: (email: string, password: string) => Promise<void>; register: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>; enterDemo: () => void };
const Context = createContext<Session | null>(null);
export const demoAllowed = __DEV__ || process.env.EXPO_PUBLIC_DEMO_MODE === '1';
export function SessionProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<Pick<Session, 'ready' | 'mode' | 'user'>>({ ready: false, mode: 'signedOut', user: null });
  const network = useNetworkState();
  const isOnline = network.isConnected !== false && network.isInternetReachable !== false;
  const signOut = useCallback(async () => {
    configureApiSession(null); setCacheNamespace('signed-out');
    setState({ ready: true, mode: 'signedOut', user: null });
    await Promise.all([saveSession(null), clearUserCache(), clearReminders()]);
  }, []);
  const accept = useCallback(async (response: identity.AuthResponse) => {
    await saveSession(response);
    setCacheNamespace(`${process.env.EXPO_PUBLIC_API_URL ?? ''}:${response.user.id}`);
    configureApiSession(response.accessToken, () => { void signOut().catch(() => undefined); });
    setReminderAccount(response.user.id);
    setState({ ready: true, mode: 'live', user: response.user });
  }, [signOut]);
  useEffect(() => {
    let cancelled = false;
    void readSession().then(async session => {
      if (cancelled) return;
      if (session && Date.parse(session.expiresAt) > Date.now()) await accept(session);
      else await signOut();
    }).catch(() => { if (!cancelled) setState({ ready: true, mode: 'signedOut', user: null }); });
    return () => { cancelled = true; };
  }, [accept, signOut]);
  useEffect(() => { setApiOnline(isOnline); }, [isOnline]);
  useEffect(() => {
    if (state.mode !== 'live') return;
    void initializeReminders();
    if (isOnline) void refreshReminders();
    const subscription = AppState.addEventListener('change', value => { if (value === 'active' && isOnline) void refreshReminders(); });
    return () => subscription.remove();
  }, [state.mode, state.user?.id, isOnline]);
  const value: Session = { ...state, isOnline, signOut,
    signIn: async (email, password) => accept(await identity.signIn(email, password)),
    register: async (name, email, password) => accept(await identity.register(name, email, password)),
    enterDemo: () => {
      if (!demoAllowed) return;
      configureApiSession(null); setCacheNamespace('demo');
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
