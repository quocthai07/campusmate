import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { DEMO_DATE, type TaskPreview } from '@/api/demo';
import type { Task } from '@/api/tasks';
import { AppText, Badge, Card, ProgressBar, uiStyles } from '@/components/ui/app-ui';
import { Radius } from '@/constants/theme';
import { fromPreview, previewSubject, type TaskSubject } from './task-data';
import { dueLabel, shownProgress, statusLabels } from './task-rules';

export default function TaskCard(props: { task: Task; subject?: TaskSubject; today: string } | { task: TaskPreview }) {
  const { task, subject, today } = 'today' in props ? props : { task: fromPreview(props.task), subject: previewSubject(props.task), today: DEMO_DATE };
  const overdue = task.isOverdue && task.status !== 'Completed';
  const progress = shownProgress(task);
  return <Pressable accessibilityRole="button" accessibilityLabel={'Xem công việc ' + task.title} onPress={() => router.push({ pathname: '/tasks/[id]', params: { id: task.id } })} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
    <Card>
      <View style={uiStyles.between}>
        <Badge label={overdue ? 'Quá hạn' : statusLabels[task.status]} tone={overdue ? 'error' : task.status === 'Completed' ? 'success' : task.status === 'NotStarted' ? 'neutral' : 'info'} />
        {subject && <View style={[uiStyles.row, styles.subject]}><View style={[styles.dot, { backgroundColor: subject.color }]} /><AppText variant="caption" tone="textSecondary" numberOfLines={1} style={styles.subjectName}>{subject.name}</AppText></View>}
      </View>
      <AppText variant="label" style={styles.title}>{task.title}</AppText>
      <View style={uiStyles.between}>
        <AppText variant="caption" tone="textSecondary">{overdue ? statusLabels[task.status] + ' · ' : ''}{progress}%</AppText>
        <AppText variant="caption" tone={overdue ? 'error' : 'textSecondary'}>{dueLabel(task, today)}</AppText>
      </View>
      <ProgressBar value={progress} />
    </Card>
  </Pressable>;
}

const styles = StyleSheet.create({
  subject: { flex: 1, justifyContent: 'flex-end', gap: 6 },
  subjectName: { flexShrink: 1, textAlign: 'right' },
  dot: { width: 8, height: 8, borderRadius: Radius.pill },
  title: { fontSize: 16, lineHeight: 24 },
});
