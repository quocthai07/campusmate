export type TaskStatus = 'NotStarted' | 'InProgress' | 'Completed';
export type TaskPriority = 'Low' | 'Medium' | 'High';
export type Task = {
  id: string; title: string; description: string | null; priority: TaskPriority; subjectId: string | null;
  plannedDate: string | null; dueDate: string | null; dueTime: string | null; progressPercent: number;
  status: TaskStatus; isOverdue: boolean; completedAt: string | null; createdAt: string;
};
export type TaskInput = {
  title: string; description: string | null; priority: TaskPriority; subjectId: string | null;
  plannedDate: string | null; dueDate: string | null; dueTime: string | null;
};
export type TaskFormValues = {
  title: string; description: string; priority: TaskPriority; subjectId: string | null;
  plannedDate: string; dueDate: string; dueTime: string;
};

export const statusLabels: Record<TaskStatus, string> = { NotStarted: 'Chưa làm', InProgress: 'Đang làm', Completed: 'Hoàn thành' };
export const priorityLabels: Record<TaskPriority, string> = { Low: 'Thấp', Medium: 'Trung bình', High: 'Cao' };
export const progressSteps = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

export function shiftDay(iso: string, days: number) {
  const date = new Date(iso + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function dayMonth(iso: string) {
  const [, month, day] = iso.split('-');
  return day + '/' + month;
}

export function displayDay(iso: string | null) {
  return iso ? iso.split('-').reverse().join('/') : '';
}

export function taskDay(task: Pick<Task, 'plannedDate' | 'dueDate'>) {
  return task.plannedDate ?? task.dueDate;
}

export function shownProgress(task: Pick<Task, 'status' | 'progressPercent'>) {
  return task.status === 'Completed' ? 100 : task.progressPercent;
}

export function dueLabel(task: Pick<Task, 'dueDate' | 'dueTime'>, today: string) {
  if (!task.dueDate) return 'Chưa có hạn chót';
  const time = task.dueTime ? task.dueTime.slice(0, 5) : '23:59';
  const day = task.dueDate === today ? 'hôm nay' : task.dueDate === shiftDay(today, 1) ? 'ngày mai' : dayMonth(task.dueDate);
  return 'Hạn ' + day + ' · ' + time;
}

export type TaskGroup = { key: string; title: string; tasks: Task[] };

export function groupTasks(tasks: Task[], today: string): TaskGroup[] {
  const weekEnd = shiftDay(today, 7);
  const groups: TaskGroup[] = [
    { key: 'overdue', title: 'Quá hạn', tasks: [] },
    { key: 'today', title: 'Hôm nay', tasks: [] },
    { key: 'week', title: '7 ngày tới', tasks: [] },
    { key: 'later', title: 'Sau đó', tasks: [] },
    { key: 'unscheduled', title: 'Chưa xếp ngày', tasks: [] },
    { key: 'done', title: 'Đã hoàn thành', tasks: [] },
  ];
  const at = (key: string) => groups.find(group => group.key === key)!.tasks;
  for (const task of tasks) {
    const day = taskDay(task);
    if (task.status === 'Completed') at('done').push(task);
    else if (task.isOverdue) at('overdue').push(task);
    else if (!day) at('unscheduled').push(task);
    else if (day <= today) at('today').push(task);
    else if (day <= weekEnd) at('week').push(task);
    else at('later').push(task);
  }
  return groups.filter(group => group.tasks.length > 0);
}

export function priorityTasks(tasks: Task[], today: string, limit = 3) {
  return tasks.filter(task => task.status !== 'Completed' && (task.isOverdue || (taskDay(task) ?? '9999') <= today)).slice(0, limit);
}

export function normalizeDay(value: string) {
  const text = value.trim();
  if (!text) return null;
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  if (!match) return undefined;
  const iso = match[3] + '-' + match[2].padStart(2, '0') + '-' + match[1].padStart(2, '0');
  const date = new Date(iso + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === iso && !iso.startsWith('0000') ? iso : undefined;
}

export function normalizeTime(value: string) {
  const text = value.trim();
  if (!text) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(text);
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) return undefined;
  return match[1].padStart(2, '0') + ':' + match[2] + ':00';
}

export function formValues(task?: Task): TaskFormValues {
  return {
    title: task?.title ?? '', description: task?.description ?? '', priority: task?.priority ?? 'Medium', subjectId: task?.subjectId ?? null,
    plannedDate: displayDay(task?.plannedDate ?? null), dueDate: displayDay(task?.dueDate ?? null), dueTime: task?.dueTime?.slice(0, 5) ?? '',
  };
}

export function parseTaskForm(values: TaskFormValues): { input?: TaskInput; errors: Record<string, string>; warning?: string } {
  const errors: Record<string, string> = {};
  const title = values.title.trim();
  const description = values.description.trim();
  if (!title) errors.title = 'Vui lòng nhập tiêu đề công việc.';
  else if (title.length > 200) errors.title = 'Tiêu đề tối đa 200 ký tự.';
  if (description.length > 2000) errors.description = 'Mô tả tối đa 2000 ký tự.';
  const plannedDate = normalizeDay(values.plannedDate);
  const dueDate = normalizeDay(values.dueDate);
  const dueTime = normalizeTime(values.dueTime);
  if (plannedDate === undefined) errors.plannedDate = 'Nhập ngày theo dạng DD/MM/YYYY.';
  if (dueDate === undefined) errors.dueDate = 'Nhập ngày theo dạng DD/MM/YYYY.';
  if (dueTime === undefined) errors.dueTime = 'Nhập giờ theo dạng HH:mm, ví dụ 18:00.';
  else if (dueTime && dueDate === null) errors.dueTime = 'Có giờ hạn chót thì cần chọn ngày hạn chót.';
  if (Object.keys(errors).length) return { errors };
  const warning = plannedDate && dueDate && plannedDate > dueDate ? 'Ngày dự định đang sau hạn chót. Bạn vẫn có thể lưu.' : undefined;
  return {
    errors,
    warning,
    input: { title, description: description || null, priority: values.priority, subjectId: values.subjectId, plannedDate: plannedDate ?? null, dueDate: dueDate ?? null, dueTime: dueTime ?? null },
  };
}

const fieldText: Record<string, Record<string, string>> = {
  title: { required: 'Vui lòng nhập tiêu đề công việc.', too_long: 'Tiêu đề tối đa 200 ký tự.' },
  description: { too_long: 'Mô tả tối đa 2000 ký tự.' },
  priority: { invalid_value: 'Mức ưu tiên chưa hợp lệ.' },
  progressPercent: { required: 'Vui lòng chọn tiến độ.', invalid_value: 'Tiến độ phải từ 0 đến 100%, mỗi nấc 10%.' },
  status: { invalid_value: 'Trạng thái lọc chưa hợp lệ.' },
};
const codeText: Record<string, string> = {
  due_time_requires_due_date: 'Có giờ hạn chót thì cần chọn ngày hạn chót.',
  subject_not_found: 'Môn học không còn tồn tại. Hãy chọn môn khác.',
  task_not_found: 'Công việc không còn tồn tại. Kéo xuống để tải lại.',
  title_required: 'Vui lòng nhập tiêu đề công việc.',
  invalid_progress: 'Tiến độ phải từ 0 đến 100%.',
};

export function taskProblem(body: unknown): { fields: Record<string, string[]>; message?: string } {
  const problem = (body ?? {}) as { code?: string; errors?: Record<string, unknown> };
  const fields: Record<string, string[]> = {};
  for (const [key, values] of Object.entries(problem.errors ?? {})) {
    fields[key] = (Array.isArray(values) ? values : [values]).map(value => fieldText[key]?.[String(value)] ?? String(value));
  }
  const message = (problem.code && codeText[problem.code]) || Object.values(fields).flat().join(' ') || undefined;
  return { fields, message };
}
