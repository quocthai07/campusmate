import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import type { TaskPreview } from '@/api/demo';
import { AppText, Badge, Card, ProgressBar, uiStyles } from '@/components/ui/app-ui';
export default function TaskCard({ task }: { task: TaskPreview }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={'Xem công việc ' + task.title} onPress={() => router.push({ pathname: '/tasks/[id]', params: { id: task.id } })} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
    <Card>
      <View style={uiStyles.between}><Badge label={task.overdue ? 'Quá hạn' : task.status} tone={task.overdue ? 'error' : task.status === 'Hoàn thành' ? 'success' : task.status === 'Chưa làm' ? 'neutral' : 'info'} /><AppText variant="caption" tone="textSecondary" style={{ textAlign: 'right', flex: 1 }}>{task.subject}</AppText></View>
      <AppText variant="label" style={{ fontSize: 16, lineHeight: 24 }}>{task.title}</AppText>
      <View style={uiStyles.between}><AppText variant="caption" tone="textSecondary">{task.overdue ? task.status + ' · ' : ''}{task.progress}%</AppText><AppText variant="caption" tone="textSecondary">{task.dueLabel}</AppText></View>
      <ProgressBar value={task.progress} />
    </Card>
  </Pressable>;
}
