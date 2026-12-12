import RequireSession from '@/features/auth/RequireSession';
import SubjectPreviewScreen from '@/features/materials/SubjectPreviewScreen';
export default function SubjectRoute() { return <RequireSession><SubjectPreviewScreen /></RequireSession>; }
