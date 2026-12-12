import { router } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, View } from 'react-native';
import { apiRequest } from '@/api/client';
import { DEMO_DATE, demoSessions } from '@/api/demo';
import { listTasks } from '@/api/tasks';
import { createClassSessionLoader } from '@/api/subjects/timetable';
import { AppIcon } from '@/components/ui/app-icon';
import { AppText, Button, Card, IconButton, InlineError, Screen, StateView, uiStyles } from '@/components/ui/app-ui';
import { Radius, Spacing } from '@/constants/theme';
import { useSession } from '@/features/auth/session';
import { useResource } from '@/hooks/use-resource';
import { useTheme } from '@/hooks/use-theme';
import { useThemeMode } from '@/theme/provider';
import TaskCard from './TaskCard';
import { accountDate, accountTime, dateLabel } from './display-date';
import { demoTaskList, useTaskSubjects } from './task-data';
import { priorityTasks } from './task-rules';
const liveLoader = createClassSessionLoader((path, signal) => apiRequest(path, { signal }));
export default function TodayScreen() {
  const c = useTheme();
  const themeMode = useThemeMode();
  const heroTone = themeMode === 'dark' ? 'text' : 'onPrimary';
  const heroBackground = themeMode === 'dark' ? c.primarySubtle : c.primary;
  const { user, mode, isOnline } = useSession();
  const today = mode === 'demo' ? DEMO_DATE : accountDate(user?.timeZoneId);
  const time = mode === 'demo' ? '09:41' : accountTime(user?.timeZoneId);
  const load = useCallback((signal: AbortSignal) => mode === 'demo' ? Promise.resolve(demoSessions) : liveLoader(today, today, signal), [mode, today]);
  const classes = useResource('today-sessions:' + today, load);
  const loadTasks = useCallback((signal: AbortSignal) => mode === 'demo' ? Promise.resolve(demoTaskList) : listTasks({}, signal), [mode]);
  const tasks = useResource('tasks:all:all', loadTasks);
  const { byId } = useTaskSubjects();
  const urgent = tasks.data && priorityTasks(tasks.data, today);
  const current = classes.data?.find(session => session.endsAt.slice(0, 5) > time);
  const next = classes.data?.find(session => session !== current && session.startsAt.slice(0, 5) > time);
  const firstName = user?.fullName.trim().split(/\s+/).at(-1) ?? 'bạn';
  return <Screen onRefresh={() => { classes.reload(); tasks.reload(); }} refreshing={(classes.loading && Boolean(classes.data)) || (tasks.loading && Boolean(tasks.data))} cachedAt={classes.error ? classes.cachedAt : tasks.error ? tasks.cachedAt : undefined}>
    <View style={uiStyles.between}>
      <View style={uiStyles.row}><View style={{ padding: 8, borderRadius: 10, backgroundColor: c.primary }}><AppIcon name="book" color={c.onPrimary} size={20} /></View><AppText variant="title">CampusMate</AppText></View>
      <IconButton name="settings" label="Cài đặt và tài khoản" onPress={() => router.push('/settings')} />
    </View>
    <View style={uiStyles.between}>
      <View style={{ flex: 1, gap: Spacing.xs }}><AppText variant="display" accessibilityRole="header">Chào {firstName}!</AppText><AppText variant="bodySmall" tone="textSecondary">{dateLabel(today)}</AppText></View>
      <Button title="Thêm việc" icon="plus" disabled={!isOnline && mode !== 'demo'} onPress={() => router.push('/tasks/new')} />
    </View>
    {classes.loading && !classes.data ? <StateView status="loading" title="Đang tải lịch hôm nay" /> : current ? <Pressable accessibilityRole="button" accessibilityLabel={'Xem lịch ' + current.subjectName} onPress={() => router.push('/timetable')}>
      <View style={{ padding: Spacing.gutter, borderRadius: Radius.card, backgroundColor: heroBackground, gap: Spacing.lg }}>
        <AppText variant="caption" tone={heroTone} style={{ letterSpacing: 1 }}>{current.startsAt.slice(0, 5) <= time ? 'ĐANG DIỄN RA' : 'SẮP BẮT ĐẦU'}</AppText>
        <AppText variant="heading" tone={heroTone}>{current.subjectName}</AppText>
        <View style={[uiStyles.row, { flexWrap: 'wrap' }]}><AppIcon name="clock" size={20} color={c[heroTone]} /><AppText variant="bodySmall" tone={heroTone}>{current.startsAt.slice(0, 5)}–{current.endsAt.slice(0, 5)}</AppText><AppIcon name="pin" color={c[heroTone]} size={20} /><AppText variant="bodySmall" tone={heroTone}>{current.room ?? 'Chưa có phòng'}</AppText></View>
        <View style={uiStyles.between}><AppText variant="caption" tone={heroTone}>Chạm để xem thời khóa biểu</AppText><AppIcon name="chevron" color={c[heroTone]} size={20} /></View>
      </View>
    </Pressable> : classes.error && !classes.data ? <StateView status="error" message={classes.error} onRetry={classes.reload} /> : <Card><AppText variant="title">Một khoảng trống cho bạn</AppText><AppText variant="bodySmall" tone="textSecondary">Hôm nay không còn buổi học nào. Bạn có thể xem lịch những ngày tiếp theo.</AppText><Button title="Xem lịch học" variant="secondary" onPress={() => router.push('/timetable')} /></Card>}
    {classes.data && classes.error && <InlineError message={'Đang xem lịch đã tải. ' + classes.error} />}
    <View style={uiStyles.between}><AppText variant="title">Việc cần ưu tiên</AppText><Button title="Xem tất cả" variant="ghost" onPress={() => router.push('/tasks')} /></View>
    {!urgent ? <StateView status={tasks.loading ? 'loading' : 'error'} title={tasks.loading ? 'Đang tải công việc' : 'Chưa thể tải công việc'} message={tasks.error} onRetry={tasks.loading ? undefined : tasks.reload} />
      : urgent.length ? <View style={{ gap: Spacing.md }}>{tasks.error && <InlineError message={'Đang xem công việc đã tải. ' + tasks.error} />}{urgent.map(task => <TaskCard key={task.id} task={task} subject={task.subjectId ? byId.get(task.subjectId) : undefined} today={today} />)}</View>
        : <Card><AppText variant="title">Không có việc gấp</AppText><AppText variant="bodySmall" tone="textSecondary">Hôm nay chưa có việc nào cần làm hoặc quá hạn.</AppText></Card>}
    {next && <View style={{ gap: Spacing.lg }}><AppText variant="title">Buổi tiếp theo</AppText><Card style={uiStyles.row}>
      <View style={{ padding: 12, borderRadius: 14, backgroundColor: c.infoSurface }}><AppIcon name="calendar" color={c.info} /></View><View style={{ flex: 1, gap: 4 }}><AppText variant="label">{next.subjectName}</AppText><AppText variant="bodySmall" tone="textSecondary">{next.startsAt.slice(0, 5)}–{next.endsAt.slice(0, 5)} · {next.room ?? 'Chưa có phòng'}</AppText></View>
    </Card></View>}
  </Screen>;
}
