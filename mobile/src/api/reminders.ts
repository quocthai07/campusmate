import { ApiError, apiJson } from './client';

export type Reminder = {
  id: string;
  kind: 'task' | 'class';
  title: string;
  triggerAtUtc: string;
  taskId: string | null;
  subjectId: string | null;
  scheduleId: string | null;
  occurrenceDate: string | null;
};

export async function getReminders(signal: AbortSignal): Promise<Reminder[]> {
  const reminders = await apiJson<unknown>('/reminders?days=14', { signal });
  if (!Array.isArray(reminders) || !reminders.every(isReminder)
    || new Set(reminders.map(reminder => reminder.id)).size !== reminders.length) {
    throw new ApiError('Danh sách nhắc nhận được không hợp lệ.');
  }
  return reminders;
}

function isReminder(value: unknown): value is Reminder {
  if (!value || typeof value !== 'object') return false;
  const reminder = value as Partial<Reminder>;
  return typeof reminder.id === 'string' && reminder.id.length > 0
    && (reminder.kind === 'task' || reminder.kind === 'class')
    && typeof reminder.title === 'string'
    && typeof reminder.triggerAtUtc === 'string'
    && /(?:Z|\+00:00)$/.test(reminder.triggerAtUtc)
    && Number.isFinite(Date.parse(reminder.triggerAtUtc))
    && [reminder.taskId, reminder.subjectId, reminder.scheduleId, reminder.occurrenceDate]
      .every(field => field === null || typeof field === 'string');
}
