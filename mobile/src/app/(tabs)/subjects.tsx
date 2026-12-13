import { cachedApiRequest } from '@/api/client';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { createSubjectCatalogClient } from '@/api/subjects/catalog';
import { Screen } from '@/components/ui/app-ui';
import { useSession } from '@/features/auth/session';
import { refreshReminders } from '@/features/reminders/notifications';
import SubjectCatalogScreen from '@/features/subjects/SubjectCatalogScreen';
import SubjectsPreviewScreen from '@/features/subjects/SubjectsPreviewScreen';

export default function SubjectsRoute() {
  const { mode, isOnline, user } = useSession();
  const [cachedAt, setCachedAt] = useState<string>();
  const client = useMemo(() => createSubjectCatalogClient((path, init) => cachedApiRequest(path, init, setCachedAt)), []);
  if (mode === 'demo') return <SubjectsPreviewScreen />;
  return (
    <Screen scroll={false} cachedAt={cachedAt}>
      <SubjectCatalogScreen
        client={client}
        readOnly={!isOnline || Boolean(cachedAt)}
        timeZone={user?.timeZoneId}
        onTimetableChanged={() => void refreshReminders()}
        openMaterials={subject => router.push({ pathname: '/subjects/[id]', params: { id: subject.id } })}
      />
    </Screen>
  );
}
