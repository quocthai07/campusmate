import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { demoTasks } from '@/api/demo';
import { AppText, Badge, Button, Card, ProgressBar, Screen, ScreenHeader, StateView, uiStyles } from '@/components/ui/app-ui';
import { useSession } from '@/features/auth/session';
import { shortDate } from './display-date';
export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { mode } = useSession();
  const task = mode === 'demo' ? demoTasks.find(value => value.id === id) : undefined;
  return <Screen><ScreenHeader title="Chi tiết công việc" eyebrow="" onBack={() => router.back()} />
    {!task ? <StateView status="empty" title="Nội dung chưa sẵn sàng" message="Quay lại danh sách để xem nội dung hiện có." /> : <>
      <View style={uiStyles.row}><Badge label={task.status} />{task.overdue && <Badge label="Quá hạn" tone="error" />}</View>
      <AppText variant="heading">{task.title}</AppText><AppText tone="textSecondary">{task.subject}</AppText>
      <Card><View style={uiStyles.between}><AppText variant="label">Tiến độ</AppText><AppText variant="title" tone="primary">{task.progress}%</AppText></View><ProgressBar value={task.progress} /><AppText variant="caption" tone="textSecondary">Chỉ hoàn thành sau khi bạn xác nhận.</AppText></Card>
      <Card><AppText variant="label">Ngày dự định</AppText><AppText>{shortDate(task.plannedDate)}</AppText><AppText variant="label">Hạn chót</AppText><AppText>{shortDate(task.dueDate)} · {task.dueTime}</AppText><AppText variant="label">Mức ưu tiên</AppText><Badge label={task.priority} tone="warning" /></Card>
      <Card><AppText variant="label">Nhắc nhở</AppText><AppText variant="bodySmall" tone="textSecondary">Trước hạn chót 1 ngày và 2 giờ.</AppText></Card>
      <Button title="Hoàn thành công việc" icon="check" onPress={() => undefined} disabled />
    </>}
  </Screen>;
}
