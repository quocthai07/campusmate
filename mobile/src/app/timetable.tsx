import { apiRequest } from '@/api/client';
import { createClassSessionLoader } from '@/api/subjects/timetable';
import TimetableScreen from '@/features/subjects/TimetableScreen';

const loadSessions = createClassSessionLoader((path, signal) => apiRequest(path, { signal }));

export default function TimetableRoute() {
  return <TimetableScreen loadSessions={loadSessions} />;
}
