import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { errorMessage } from '@/api/client';
import { completeTask, deleteTask, getTask, reopenTask, setTaskProgress, type Task } from '@/api/tasks';
import { AppText, Badge, Button, Card, InlineError, ProgressBar, Screen, ScreenHeader, StateView, uiStyles } from '@/components/ui/app-ui';
import { Radius, Spacing } from '@/constants/theme';
import { useSession } from '@/features/auth/session';
import { refreshReminders } from '@/features/reminders/notifications';
import { useResource } from '@/hooks/use-resource';
import { useTheme } from '@/hooks/use-theme';
import { ConfirmSheet } from './confirm-sheet';
import { demoTaskList, useTaskSubjects } from './task-data';
import { displayDay, priorityLabels, progressSteps, shownProgress, statusLabels } from './task-rules';

type Sheet = 'complete' | 'delete' | null;

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { mode, isOnline } = useSession();
  const c = useTheme();
  const { byId } = useTaskSubjects();
  const load = useCallback((signal: AbortSignal) => {
    if (mode !== 'demo') return getTask(id, signal);
    const task = demoTaskList.find(item => item.id === id);
    return task ? Promise.resolve(task) : Promise.reject(new Error('Công việc mẫu không tồn tại.'));
  }, [mode, id]);
  const resource = useResource('task:' + id, load);
  const [updated, setUpdated] = useState<{ base?: Task; task: Task }>();
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();
  const [sheet, setSheet] = useState<Sheet>(null);
  const task = updated && updated.base === resource.data ? updated.task : resource.data;
  const writable = mode === 'live' && isOnline && !busy;

  async function run(key: string, action: () => Promise<Task | void>, after?: (task?: Task) => void) {
    setBusy(key); setError(undefined);
    try {
      const result = await action();
      void refreshReminders();
      if (result) setUpdated({ base: resource.data, task: result });
      after?.(result ?? undefined);
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(undefined); }
  }

  const pickProgress = (value: number) => run('progress:' + value, () => setTaskProgress(id, value), result => { if (result?.progressPercent === 100) setSheet('complete'); });
  const complete = () => run('complete', () => completeTask(id), () => setSheet(null));
  const reopen = () => run('reopen', () => reopenTask(id));
  const remove = () => run('delete', () => deleteTask(id), () => { setSheet(null); router.back(); });

  if (!task) return <Screen><ScreenHeader title="Chi tiết công việc" eyebrow="" onBack={() => router.back()} />
    <StateView status={resource.loading ? 'loading' : 'error'} title={resource.loading ? 'Đang tải công việc' : 'Chưa thể tải công việc'} message={resource.error} onRetry={resource.loading ? undefined : resource.reload} />
  </Screen>;

  const overdue = task.isOverdue && task.status !== 'Completed';
  const done = task.status === 'Completed';
  const progress = shownProgress(task);
  const subject = task.subjectId ? byId.get(task.subjectId) : undefined;
  return <Screen onRefresh={resource.reload} refreshing={resource.loading} cachedAt={resource.error ? resource.cachedAt : undefined}>
    <ScreenHeader title="Chi tiết công việc" eyebrow="" onBack={() => router.back()} />
    {resource.error && <InlineError message={'Đang xem nội dung đã tải. ' + resource.error} />}
    <View style={uiStyles.row}>
      <Badge label={statusLabels[task.status]} tone={done ? 'success' : task.status === 'NotStarted' ? 'neutral' : 'info'} />
      {overdue && <Badge label="Quá hạn" tone="error" />}
    </View>
    <AppText variant="heading">{task.title}</AppText>
    {subject ? <View style={uiStyles.row}><View style={[styles.dot, { backgroundColor: subject.color }]} /><AppText tone="textSecondary" style={styles.flex}>{subject.name}</AppText></View>
      : <AppText tone="textSecondary">{task.subjectId ? 'Môn học không còn tồn tại' : 'Không gắn môn học'}</AppText>}
    {task.description && <AppText variant="bodySmall" tone="textSecondary">{task.description}</AppText>}
    <Card>
      <View style={uiStyles.between}><AppText variant="label">Tiến độ</AppText><AppText variant="title" tone="primary">{progress}%</AppText></View>
      <ProgressBar value={progress} />
      {done ? <AppText variant="caption" tone="textSecondary">Công việc đã hoàn thành. Mở lại để đổi tiến độ.</AppText> : <>
        <View style={styles.steps} accessibilityRole="radiogroup" accessibilityLabel="Chọn tiến độ">
          {progressSteps.map(value => {
            const selected = task.progressPercent === value;
            return <Pressable key={value} accessibilityRole="radio" accessibilityLabel={value + '%'} accessibilityState={{ checked: selected, disabled: !writable }} disabled={!writable || selected} onPress={() => void pickProgress(value)}
              style={({ pressed }) => [styles.step, { borderColor: selected ? c.primary : c.controlBorder, backgroundColor: selected ? c.primary : c.surface, opacity: pressed || (!writable && !selected) ? 0.6 : 1 }]}>
              <AppText variant="caption" tone={selected ? 'onPrimary' : 'textSecondary'}>{busy === 'progress:' + value ? '…' : value + '%'}</AppText>
            </Pressable>;
          })}
        </View>
        <AppText variant="caption" tone="textSecondary">Chọn 100% chưa tự hoàn thành. Bạn sẽ được hỏi trước khi đánh dấu.</AppText>
      </>}
    </Card>
    <Card>
      <AppText variant="label">Ngày dự định</AppText><AppText>{task.plannedDate ? displayDay(task.plannedDate) : 'Chưa xếp ngày'}</AppText>
      <AppText variant="label">Hạn chót</AppText><AppText tone={overdue ? 'error' : 'text'}>{task.dueDate ? displayDay(task.dueDate) + ' · ' + (task.dueTime?.slice(0, 5) ?? '23:59') : 'Chưa có hạn chót'}</AppText>
      <AppText variant="label">Mức ưu tiên</AppText><View style={uiStyles.row}><Badge label={priorityLabels[task.priority]} tone={task.priority === 'High' ? 'warning' : task.priority === 'Low' ? 'neutral' : 'info'} /></View>
    </Card>
    <InlineError message={sheet ? undefined : error} />
    {done ? <Button title="Mở lại công việc" icon="refresh" variant="secondary" loading={busy === 'reopen'} disabled={!writable} onPress={() => void reopen()} />
      : <Button title="Đánh dấu hoàn thành" icon="check" loading={busy === 'complete'} disabled={!writable} onPress={() => void complete()} />}
    <View style={uiStyles.row}>
      <Button title="Sửa" variant="secondary" disabled={!writable} onPress={() => router.push({ pathname: '/tasks/new', params: { id } })} style={styles.flex} />
      <Button title="Xóa" variant="danger" disabled={!writable} onPress={() => { setError(undefined); setSheet('delete'); }} style={styles.flex} />
    </View>
    {mode === 'demo' && <AppText variant="caption" tone="textSecondary">Đây là dữ liệu mẫu nên không thể đổi tiến độ, sửa hay xóa.</AppText>}
    {sheet === 'complete' && <ConfirmSheet title="Đánh dấu hoàn thành?" message="Tiến độ đã đạt 100%. Bạn có muốn đánh dấu công việc này là Hoàn thành không?" icon="check" confirmTitle="Đánh dấu hoàn thành" confirmIcon="check" busy={busy === 'complete'} disabled={!isOnline} error={error} onConfirm={() => void complete()} onClose={() => { setError(undefined); setSheet(null); }} />}
    {sheet === 'delete' && <ConfirmSheet title="Xóa công việc?" subtitle={task.title} message="Công việc sẽ bị xóa và không thể hoàn tác." icon="close" confirmTitle="Xóa công việc" variant="danger" cancelTitle="Hủy" busy={busy === 'delete'} disabled={!isOnline} error={error} onConfirm={() => void remove()} onClose={() => { setError(undefined); setSheet(null); }} />}
  </Screen>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  dot: { width: 10, height: 10, borderRadius: Radius.pill },
  steps: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  step: { width: 56, minHeight: 44, borderWidth: 1, borderRadius: Radius.input, alignItems: 'center', justifyContent: 'center' },
});
