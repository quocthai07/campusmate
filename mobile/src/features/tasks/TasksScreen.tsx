import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { demoTasks, type TaskPreview } from '@/api/demo';
import { AppText, Button, IconButton, Screen, ScreenHeader, StateView, uiStyles } from '@/components/ui/app-ui';
import { Spacing } from '@/constants/theme';
import { useSession } from '@/features/auth/session';
import { useTheme } from '@/hooks/use-theme';
import TaskCard from './TaskCard';
const statuses = ['Tất cả', 'Chưa làm', 'Đang làm', 'Hoàn thành'] as const;
export default function TasksScreen() {
  const { mode } = useSession();
  const c = useTheme();
  const [filter, setFilter] = useState<string>('Tất cả');
  const [todayOnly, setTodayOnly] = useState(false);
  const tasks = (todayOnly ? demoTasks.slice(1) : demoTasks).filter(task => filter === 'Tất cả' || task.status === filter);
  const group = (title: string, rows: TaskPreview[]) => rows.length ? <View style={{ gap: Spacing.md }}><AppText variant="title">{title}</AppText>{rows.map(task => <TaskCard key={task.id} task={task} />)}</View> : null;
  return <Screen>
    <ScreenHeader title="Công việc" subtitle="Từng việc nhỏ, tiến thêm một chút." right={<IconButton name="plus" label="Xem biểu mẫu thêm công việc" onPress={() => router.push('/tasks/new')} />} />
    {mode === 'demo' ? <>
      <Button title={todayOnly ? 'Hôm nay · 10/12' : 'Tất cả ngày'} icon="calendar" variant="secondary" onPress={() => setTodayOnly(value => !value)} />
      <View style={[uiStyles.row, { gap: Spacing.sm }]}>{statuses.map(status => <Pressable key={status} accessibilityRole="button" accessibilityLabel={status} accessibilityState={{ selected: filter === status }} aria-pressed={filter === status} onPress={() => setFilter(status)} style={({ pressed }) => ({ flex: 1, minHeight: 48, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 12, borderWidth: 1, borderColor: filter === status ? c.primary : c.controlBorder, backgroundColor: filter === status ? c.primary : c.surface, justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}><AppText variant="caption" tone={filter === status ? 'onPrimary' : 'textSecondary'} style={{ textAlign: 'center' }}>{status}</AppText></Pressable>)}</View>
      {tasks.length ? <>{group('Quá hạn', tasks.filter(task => task.overdue))}{group('Hôm nay · 10/12', tasks.filter(task => !task.overdue))}</> : <StateView status="empty" title="Không có công việc phù hợp" message="Thử chọn một trạng thái khác." action={<Button title="Xem tất cả" onPress={() => setFilter('Tất cả')} />} />}
    </> : <StateView status="empty" title="Công việc đang được hoàn thiện" message="Bạn sẽ quản lý ngày dự định, hạn chót và tiến độ tại đây khi tính năng sẵn sàng." action={<Button title="Xem biểu mẫu" variant="secondary" onPress={() => router.push('/tasks/new')} />} />}
  </Screen>;
}
