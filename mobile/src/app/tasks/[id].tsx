import RequireSession from '@/features/auth/RequireSession';
import TaskDetailScreen from '@/features/tasks/TaskDetailScreen';
export default function TaskRoute() { return <RequireSession><TaskDetailScreen /></RequireSession>; }
