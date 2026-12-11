import { Redirect } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { Screen, StateView } from '@/components/ui/app-ui';
import { useSession } from './session';
export default function RequireSession({ children }: PropsWithChildren) {
  const session = useSession();
  if (!session.ready) return <Screen notice={false}><StateView status="loading" /></Screen>;
  return session.mode === 'signedOut' ? <Redirect href="/sign-in" /> : children;
}
