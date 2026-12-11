export type ClassSession = {
  scheduleId: string;
  subjectId: string;
  subjectName: string;
  subjectColor: string;
  date: string;
  startsAt: string;
  endsAt: string;
  room: string | null;
};

export type LoadClassSessions = (
  from: string,
  to: string,
  signal: AbortSignal,
  includeVle?: boolean,
) => Promise<ClassSession[]>;

export function createClassSessionLoader(
  request: (path: string, signal: AbortSignal) => Promise<Response>,
): LoadClassSessions {
  return async (from, to, signal, includeVle = false) => {
    const query = new URLSearchParams({ from, to });
    if (includeVle) query.set('includeVle', 'true');
    const response = await request('/api/v1/sessions?' + query, signal);
    if (!response.ok) {
      throw new Error('Không tải được thời khóa biểu.');
    }
    return response.json();
  };
}
