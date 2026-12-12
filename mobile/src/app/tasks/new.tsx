import RequireSession from '@/features/auth/RequireSession';
import TaskFormScreen from '@/features/tasks/TaskFormScreen';
export default function NewTaskRoute() { return <RequireSession><TaskFormScreen /></RequireSession>; }
