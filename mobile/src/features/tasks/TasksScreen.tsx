import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { listTasks, type TaskStatus } from '@/api/tasks';
import { AppText, Button, IconButton, InlineError, Screen, ScreenHeader, StateView, uiStyles } from '@/components/ui/app-ui';
import { DatePickerModal } from '@/components/ui/date-time-combo';
import { Radius, Spacing } from '@/constants/theme';
import { useSession } from '@/features/auth/session';
import { useResource } from '@/hooks/use-resource';
import { useTheme } from '@/hooks/use-theme';
import TaskCard from './TaskCard';
import { demoTaskList, useTaskSubjects, useTaskToday } from './task-data';
import { dayMonth, groupTasks, shiftDay, statusLabels, taskDay } from './task-rules';
import { dateLabel } from './display-date';

const filters: (TaskStatus | null)[] = [null, 'NotStarted', 'InProgress', 'Completed'];

export default function TasksScreen() {
  const { mode, isOnline } = useSession();
  const c = useTheme();
  const today = useTaskToday();
  const [day, setDay] = useState<string | null>(null);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [status, setStatus] = useState<TaskStatus | null>(null);
  const { byId } = useTaskSubjects();
  const load = useCallback((signal: AbortSignal) => mode === 'demo'
    ? Promise.resolve(demoTaskList.filter(task => (!day || taskDay(task) === day) && (!status || task.status === status)))
    : listTasks({ date: day ?? undefined, status: status ?? undefined }, signal), [mode, day, status]);
  const resource = useResource('tasks:' + (day ?? 'all') + ':' + (status ?? 'all'), load);
  const tasks = resource.data;
  const writable = mode === 'live' && isOnline;
  const dayTitle = !day ? 'Tất cả ngày' : day === today ? 'Hôm nay · ' + dayMonth(day) : day === shiftDay(today, 1) ? 'Ngày mai · ' + dayMonth(day) : dateLabel(day);
  const card = (id: string) => { const task = tasks!.find(item => item.id === id)!; return <TaskCard key={id} task={task} subject={task.subjectId ? byId.get(task.subjectId) : undefined} today={today} />; };

  return <Screen onRefresh={resource.reload} refreshing={resource.loading && Boolean(tasks)} cachedAt={resource.error ? resource.cachedAt : undefined}>
    <ScreenHeader title="Công việc" subtitle="Từng việc nhỏ, tiến thêm một chút."
      right={<IconButton name="plus" label="Thêm công việc" disabled={!writable} onPress={() => router.push('/tasks/new')} />} />
    <View style={[uiStyles.row, styles.days]}>
      <IconButton name="back" label="Ngày trước" onPress={() => setDay(shiftDay(day ?? today, -1))} />
      <Pressable accessibilityRole="button" accessibilityLabel={day ? 'Đang xem ' + dayTitle + '. Chạm để xem tất cả ngày' : 'Đang xem tất cả ngày. Chạm để xem hôm nay'} onPress={() => setDay(day ? null : today)}
        style={({ pressed }) => [styles.dayLabel, { borderColor: c.controlBorder, backgroundColor: c.surface, opacity: pressed ? 0.75 : 1 }]}>
        <AppText variant="label" style={styles.center}>{dayTitle}</AppText>
        <AppText variant="caption" tone="textSecondary" style={styles.center}>{day ? 'Chạm để xem tất cả' : 'Chạm để xem hôm nay'}</AppText>
      </Pressable>
      <IconButton name="chevron" label="Ngày sau" onPress={() => setDay(shiftDay(day ?? today, 1))} />
      <IconButton name="calendar" label="Chọn ngày trên lịch" onPress={() => setDatePickerOpen(true)} />
    </View>
    {datePickerOpen && (
      <DatePickerModal
        visible={datePickerOpen}
        title="Lọc công việc theo ngày"
        valueIso={day}
        todayIso={today}
        allowClear
        onSelectIso={iso => setDay(iso)}
        onClear={() => setDay(null)}
        onClose={() => setDatePickerOpen(false)}
      />
    )}
    <View style={[uiStyles.row, { gap: Spacing.sm }]} accessibilityRole="radiogroup">
      {filters.map(value => {
        const selected = status === value;
        const label = value ? statusLabels[value] : 'Tất cả';
        return <Pressable key={label} accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ checked: selected }} onPress={() => setStatus(value)}
          style={({ pressed }) => [styles.chip, { borderColor: selected ? c.primary : c.controlBorder, backgroundColor: selected ? c.primary : c.surface, opacity: pressed ? 0.75 : 1 }]}>
          <AppText variant="caption" tone={selected ? 'onPrimary' : 'textSecondary'} style={styles.center}>{label}</AppText>
        </Pressable>;
      })}
    </View>
    {!tasks ? <StateView status={resource.loading ? 'loading' : 'error'} title={resource.loading ? 'Đang tải công việc' : 'Chưa thể tải công việc'} message={resource.error} onRetry={resource.loading ? undefined : resource.reload} /> : <>
      {resource.error && <InlineError message={'Đang xem danh sách đã tải. ' + resource.error} />}
      {tasks.length === 0 ? <StateView status="empty" title={status || day ? 'Không có công việc phù hợp' : 'Chưa có công việc'}
        message={status || day ? 'Thử chọn ngày hoặc trạng thái khác.' : 'Thêm việc đầu tiên để lên kế hoạch cho ngày của bạn.'}
        action={status || day ? <Button title="Xem tất cả" variant="secondary" onPress={() => { setStatus(null); setDay(null); }} /> : <Button title="Thêm công việc" icon="plus" disabled={!writable} onPress={() => router.push('/tasks/new')} />} />
        : day ? <View style={{ gap: Spacing.md }}>{tasks.map(task => card(task.id))}</View>
          : groupTasks(tasks, today).map(group => <View key={group.key} style={{ gap: Spacing.md }}>
            <AppText variant="title" accessibilityRole="header">{group.title} · {group.tasks.length}</AppText>
            {group.tasks.map(task => card(task.id))}
          </View>)}
    </>}
  </Screen>;
}

const styles = StyleSheet.create({
  days: { gap: Spacing.sm },
  dayLabel: { flex: 1, minHeight: 48, borderWidth: 1, borderRadius: Radius.input, paddingVertical: Spacing.xs, paddingHorizontal: Spacing.sm, justifyContent: 'center' },
  chip: { flex: 1, minHeight: 48, paddingVertical: 10, paddingHorizontal: 4, borderRadius: Radius.input, borderWidth: 1, justifyContent: 'center' },
  center: { textAlign: 'center' },
});
