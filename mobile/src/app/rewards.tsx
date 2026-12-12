import RequireSession from '@/features/auth/RequireSession';
import RewardsScreen from '@/features/focus/RewardsScreen';
export default function RewardsRoute() { return <RequireSession><RewardsScreen /></RequireSession>; }
