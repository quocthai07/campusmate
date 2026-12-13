import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ApiError, errorMessage } from '@/api/client';
import { getTask, saveTask, type Task, type TaskPriority } from '@/api/tasks';
import { AppText, Button, Card, InlineError, Screen, ScreenHeader, StateView, TextField, uiStyles } from '@/components/ui/app-ui';
import { Radius, Spacing } from '@/constants/theme';
import { useSession } from '@/features/auth/session';
import { refreshReminders } from '@/features/reminders/notifications';
import { useTheme } from '@/hooks/use-theme';
import { demoTaskList, useTaskSubjects } from './task-data';
import { formValues, parseTaskForm, priorityLabels, type TaskFormValues } from './task-rules';

const priorities: TaskPriority[] = ['Low', 'Medium', 'High'];

export default function TaskFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { mode } = useSession();
  const local = !id ? null : mode === 'demo' ? demoTaskList.find(task => task.id === id) ?? null : undefined;
  const [remote, setRemote] = useState<{ id?: string; task?: Task; error?: string }>({});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (local !== undefined || !id) return;
    const controller = new AbortController();
    getTask(id, controller.signal).then(task => setRemote({ id, task }), reason => { if (!controller.signal.aborted) setRemote({ id, error: errorMessage(reason) }); });
    return () => controller.abort();
  }, [id, local, attempt]);
  const task = local !== undefined ? local : remote.id === id ? remote.task : undefined;
  const error = local === undefined && remote.id === id ? remote.error : undefined;
  const title = id ? 'Sửa công việc' : 'Thêm công việc';
  if (task === undefined) return <Screen><ScreenHeader eyebrow="" title={title} onBack={() => router.back()} />
    <StateView status={error ? 'error' : 'loading'} title={error ? 'Chưa thể tải công việc' : 'Đang tải công việc'} message={error} onRetry={error ? () => { setRemote({}); setAttempt(value => value + 1); } : undefined} />
  </Screen>;
  return <TaskForm key={task?.id ?? 'new'} task={task ?? undefined} title={title} />;
}

function TaskForm({ task, title }: { task?: Task; title: string }) {
  const { mode, isOnline } = useSession();
  const c = useTheme();
  const { subjects, loading: subjectsLoading, error: subjectsError, reload: reloadSubjects } = useTaskSubjects();
  const [values, setValues] = useState<TaskFormValues>(() => formValues(task));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const writable = mode === 'live' && isOnline;
  const warning = parseTaskForm(values).warning;
  const set = (key: keyof TaskFormValues) => (value: string | null) => { setValues(old => ({ ...old, [key]: value })); setErrors(old => ({ ...old, [key]: '', ...(key === 'dueDate' ? { dueTime: '' } : {}) })); };

  async function submit() {
    const parsed = parseTaskForm(values);
    setErrors(parsed.errors); setError(undefined);
    if (!parsed.input) return;
    setSaving(true);
    try {
      const saved = await saveTask(parsed.input, task?.id);
      void refreshReminders();
      if (task) router.back(); else router.replace({ pathname: '/tasks/[id]', params: { id: saved.id } });
    } catch (reason) {
      if (reason instanceof ApiError) setErrors(Object.fromEntries(Object.entries(reason.fields).map(([key, messages]) => [key, messages.join(' ')])));
      setError(errorMessage(reason));
    } finally { setSaving(false); }
  }

  const chip = (key: string, label: string, selected: boolean, onPress: () => void, color?: string) => <Pressable key={key} accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ checked: selected }} onPress={onPress}
    style={({ pressed }) => [styles.chip, { borderColor: selected ? c.primary : c.controlBorder, backgroundColor: selected ? c.primarySubtle : c.surface, opacity: pressed ? 0.75 : 1 }]}>
    {color && <View style={[styles.dot, { backgroundColor: color }]} />}
    <AppText variant="caption" tone={selected ? 'primary' : 'textSecondary'} numberOfLines={1} style={styles.shrink}>{label}</AppText>
  </Pressable>;

  return <Screen>
    <ScreenHeader eyebrow="" title={title} onBack={() => router.back()} />
    {!task && <AppText variant="heading">Bắt đầu từ một việc nhỏ.</AppText>}
    <TextField label="Tiêu đề *" value={values.title} onChangeText={set('title')} multiline maxLength={200} placeholder="Bạn muốn hoàn thành điều gì?" error={errors.title} helper="Tối đa 200 ký tự." />
    <TextField label="Mô tả (không bắt buộc)" value={values.description} onChangeText={set('description')} multiline maxLength={2000} placeholder="Ghi chú thêm cho công việc" error={errors.description} />
    <View style={styles.group}>
      <AppText variant="label">Môn học (không bắt buộc)</AppText>
      <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel="Môn học">
        {chip('none', 'Không gắn môn', values.subjectId === null, () => set('subjectId')(null))}
        {subjects.map(subject => chip(subject.id, subject.name, values.subjectId === subject.id, () => set('subjectId')(subject.id), subject.color))}
      </View>
      {subjectsLoading && !subjects.length && <AppText variant="caption" tone="textSecondary">Đang tải môn học…</AppText>}
      {subjectsError && !subjects.length && <View style={uiStyles.between}><AppText variant="caption" tone="error" style={styles.shrink}>Chưa tải được môn học.</AppText><Button title="Thử lại" variant="ghost" onPress={reloadSubjects} /></View>}
      {errors.subjectId ? <AppText variant="caption" tone="error">{errors.subjectId}</AppText> : null}
    </View>
    <View style={[uiStyles.row, styles.top]}>
      <View style={styles.half}><TextField label="Ngày dự định" helper="Ngày bạn muốn làm" value={values.plannedDate} onChangeText={set('plannedDate')} placeholder="DD/MM/YYYY" maxLength={10} error={errors.plannedDate} /></View>
      <View style={styles.half}><TextField label="Hạn chót" helper="Ngày cần hoàn tất" value={values.dueDate} onChangeText={set('dueDate')} placeholder="DD/MM/YYYY" maxLength={10} error={errors.dueDate} /></View>
    </View>
    <TextField label="Giờ hạn chót (tuỳ chọn)" value={values.dueTime} onChangeText={set('dueTime')} placeholder="HH:mm" helper="Để trống giờ thì hạn chót là 23:59 của ngày đã chọn." maxLength={5} error={errors.dueTime} />
    {warning && <Card style={{ backgroundColor: c.warningSurface }}><AppText variant="bodySmall" tone="warning">{warning}</AppText></Card>}
    <View style={styles.group}>
      <AppText variant="label">Mức ưu tiên</AppText>
      <View style={uiStyles.row} accessibilityRole="radiogroup" accessibilityLabel="Mức ưu tiên">
        {priorities.map(value => <Button key={value} title={priorityLabels[value]} variant={values.priority === value ? 'primary' : 'secondary'} onPress={() => setValues(old => ({ ...old, priority: value }))} style={styles.priority} />)}
      </View>
    </View>
    {mode === 'demo' ? <Card><AppText variant="bodySmall" tone="textSecondary">Đây là dữ liệu mẫu. Thay đổi trên biểu mẫu không được lưu.</AppText></Card>
      : !isOnline && <Card><AppText variant="bodySmall" tone="textSecondary">Bạn đang ngoại tuyến. Nội dung vẫn được giữ, hãy lưu khi có mạng.</AppText></Card>}
    <InlineError message={error} />
    <Button title={task ? 'Lưu thay đổi' : 'Lưu công việc'} icon="check" loading={saving} disabled={!writable} onPress={() => void submit()} style={writable ? { backgroundColor: c.primaryPressed, borderColor: c.primaryPressed } : undefined} />
  </Screen>;
}

const styles = StyleSheet.create({
  group: { gap: Spacing.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  chip: { minHeight: 44, maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: Spacing.md },
  dot: { width: 8, height: 8, borderRadius: Radius.pill },
  shrink: { flexShrink: 1 },
  top: { alignItems: 'flex-start', flexWrap: 'wrap' },
  half: { flex: 1, minWidth: 140 },
  priority: { flex: 1, paddingHorizontal: 6 },
});
