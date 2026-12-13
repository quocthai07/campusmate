export type SubjectInput = {
  name: string;
  color: string;
  code: string | null;
  credits: number | null;
  lecturer: string | null;
};

export type Subject = SubjectInput & { id: string; scheduleCount: number };

export type SubjectDeletionImpact = {
  scheduleCount: number;
  taskCount: number;
  noteCount: number;
  documentCount: number;
};

export type ScheduleInput = {
  weekday: string;
  startsOn: string;
  endsOn: string;
  startsAt: string;
  endsAt: string;
  room: string | null;
  mode: 'inPerson' | 'online';
};

export type Schedule = ScheduleInput & { id: string; subjectId: string };

export function createSubjectCatalogClient(request: (path: string, init?: RequestInit) => Promise<Response>) {
  async function send<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await request('/api/v1' + path, init);
    if (!response.ok) {
      const problem: { errors?: Record<string, string[]> } | null = await response.json().catch(() => null);
      const message = Object.values(problem?.errors ?? {}).flat().join(' ');
      throw new Error(message || (response.status === 404 ? 'Dữ liệu không còn tồn tại.' : 'Không kết nối được hoặc yêu cầu không thành công.'));
    }
    return response.status === 204 ? (undefined as T) : response.json();
  }

  const json = (method: 'POST' | 'PUT', body: SubjectInput | ScheduleInput): RequestInit =>
    ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

  return {
    listSubjects: (signal: AbortSignal) => send<Subject[]>('/subjects', { signal }),
    getSubject: (id: string, signal?: AbortSignal) => send<Subject>('/subjects/' + id, { signal }),
    listSchedules: (id: string, signal: AbortSignal) => send<Schedule[]>('/subjects/' + id + '/schedules', { signal }),
    saveSubject: (input: SubjectInput, id?: string) =>
      send<Subject>(id ? '/subjects/' + id : '/subjects', json(id ? 'PUT' : 'POST', input)),
    saveSchedule: (subjectId: string, input: ScheduleInput, id?: string) =>
      send<Schedule>(id ? '/schedules/' + id : '/subjects/' + subjectId + '/schedules', json(id ? 'PUT' : 'POST', input)),
    getSubjectDeletionImpact: (id: string) => send<SubjectDeletionImpact>('/subjects/' + id + '/deletion-impact'),
    deleteSubject: (id: string) => send<void>('/subjects/' + id, { method: 'DELETE' }),
    deleteSchedule: (id: string) => send<void>('/schedules/' + id, { method: 'DELETE' }),
  };
}

export type SubjectCatalogClient = ReturnType<typeof createSubjectCatalogClient>;
