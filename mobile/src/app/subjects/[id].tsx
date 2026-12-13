import RequireSession from '@/features/auth/RequireSession';
import { useSession } from '@/features/auth/session';
import SubjectMaterialsScreen from '@/features/materials/SubjectMaterialsScreen';
import SubjectPreviewScreen from '@/features/materials/SubjectPreviewScreen';

export default function SubjectRoute() {
  const { mode } = useSession();
  return (
    <RequireSession>
      {mode === 'demo' ? <SubjectPreviewScreen /> : <SubjectMaterialsScreen />}
    </RequireSession>
  );
}
