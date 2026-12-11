import RequireSession from '@/features/auth/RequireSession';
import SettingsScreen from '@/features/auth/SettingsScreen';
export default function SettingsRoute() { return <RequireSession><SettingsScreen /></RequireSession>; }
