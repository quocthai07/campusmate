import { useCallback, useMemo } from 'react';
import { apiRequest } from '@/api/client';
import { DEMO_DATE, demoSubjects, demoTasks, type TaskPreview } from '@/api/demo';
import { createSubjectCatalogClient } from '@/api/subjects/catalog';
import type { Task, TaskPriority, TaskStatus } from '@/api/tasks';
import { useSession } from '@/features/auth/session';
import { useResource } from '@/hooks/use-resource';
import { accountDate } from './display-date';

const subjectClient = createSubjectCatalogClient((path, init) => apiRequest(path, init));
const statusByLabel: Record<string, TaskStatus> = { 'Chưa làm': 'NotStarted', 'Đang làm': 'InProgress', 'Hoàn thành': 'Completed' };
const priorityByLabel: Record<string, TaskPriority> = { Thấp: 'Low', 'Trung bình': 'Medium', Cao: 'High' };

export type TaskSubject = { id: string; name: string; color: string };

export function fromPreview(task: TaskPreview): Task {
  return {
    id: task.id, title: task.title, description: null, priority: priorityByLabel[task.priority] ?? 'Medium',
    subjectId: demoSubjects.find(subject => subject.name === task.subject)?.id ?? null,
    plannedDate: task.plannedDate, dueDate: task.dueDate, dueTime: task.dueTime + ':00', progressPercent: task.progress,
    status: statusByLabel[task.status] ?? 'NotStarted', isOverdue: task.overdue, completedAt: null, createdAt: DEMO_DATE + 'T00:00:00Z',
  };
}

export function previewSubject(task: TaskPreview): TaskSubject | undefined {
  const subject = demoSubjects.find(item => item.name === task.subject);
  return subject && { id: subject.id, name: subject.name, color: subject.color };
}

export const demoTaskList: Task[] = demoTasks.map(fromPreview);

export function useTaskSubjects() {
  const { mode } = useSession();
  const load = useCallback((signal: AbortSignal) => mode === 'demo' ? Promise.resolve(demoSubjects) : subjectClient.listSubjects(signal), [mode]);
  const resource = useResource('task-subjects', load);
  const subjects: TaskSubject[] = useMemo(() => (resource.data ?? []).map(({ id, name, color }) => ({ id, name, color })), [resource.data]);
  const byId = useMemo(() => new Map(subjects.map(subject => [subject.id, subject])), [subjects]);
  return { subjects, byId, loading: resource.loading, error: resource.error, reload: resource.reload };
}

export function useTaskToday() {
  const { mode, user } = useSession();
  return mode === 'demo' ? DEMO_DATE : accountDate(user?.timeZoneId);
}
