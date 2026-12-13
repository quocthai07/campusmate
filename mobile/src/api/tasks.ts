import { taskProblem, type Task, type TaskInput, type TaskStatus } from '@/features/tasks/task-rules';
import { ApiError, apiRequest, jsonBody, parseResponse } from './client';

export type { Task, TaskInput, TaskPriority, TaskStatus } from '@/features/tasks/task-rules';

async function send<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await apiRequest('/api/v1' + path, init);
  if (response.ok) return parseResponse<T>(response);
  const problem = taskProblem(await response.clone().json().catch(() => null));
  try { return await parseResponse<T>(response); }
  catch (error) {
    if (!(error instanceof ApiError)) throw error;
    throw new ApiError(problem.message ?? error.message, error.status, problem.fields, error.code);
  }
}

export function listTasks(filter: { date?: string; status?: TaskStatus; subjectId?: string }, signal: AbortSignal) {
  const query = Object.entries(filter).filter(([, value]) => value).map(([key, value]) => key + '=' + encodeURIComponent(value)).join('&');
  return send<Task[]>('/tasks' + (query ? '?' + query : ''), { signal });
}

export const getTask = (id: string, signal: AbortSignal) => send<Task>('/tasks/' + id, { signal });
export const saveTask = (input: TaskInput, id?: string) => send<Task>(id ? '/tasks/' + id : '/tasks', jsonBody(id ? 'PUT' : 'POST', input));
export const deleteTask = (id: string) => send<void>('/tasks/' + id, { method: 'DELETE' });
export const setTaskProgress = (id: string, progressPercent: number) => send<Task>('/tasks/' + id + '/progress', jsonBody('PUT', { progressPercent }));
export const completeTask = (id: string) => send<Task>('/tasks/' + id + '/complete', { method: 'POST' });
export const reopenTask = (id: string) => send<Task>('/tasks/' + id + '/reopen', { method: 'POST' });
