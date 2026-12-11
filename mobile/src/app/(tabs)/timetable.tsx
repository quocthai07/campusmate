import { useCallback, useState } from 'react';
import { cachedApiRequest } from '@/api/client';
import { createClassSessionLoader } from '@/api/subjects/timetable';
import { demoSessions, DEMO_DATE } from '@/api/demo';
import { Screen } from '@/components/ui/app-ui';
import { useSession } from '@/features/auth/session';
import TimetableScreen from '@/features/subjects/TimetableScreen';
export default function TimetableRoute() {
  const { mode, isOnline, user } = useSession();
  const [cachedAt, setCachedAt] = useState<string>();
  const load = useCallback<ReturnType<typeof createClassSessionLoader>>((from, to, signal, includeVle) => mode === 'demo'
    ? Promise.resolve(demoSessions.filter(session => session.date >= from && session.date <= to)) : createClassSessionLoader((path, inputSignal) => cachedApiRequest(path, { signal: inputSignal }, setCachedAt))(from, to, signal, includeVle), [mode]);
  return <Screen scroll={false} cachedAt={cachedAt}><TimetableScreen loadSessions={load} timeZone={user?.timeZoneId} readOnly={mode === 'demo' || !isOnline} now={mode === 'demo' ? new Date(DEMO_DATE + 'T09:41:00+07:00') : undefined} /></Screen>;
}
