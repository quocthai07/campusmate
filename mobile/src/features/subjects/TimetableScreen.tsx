import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import type { ClassSession, LoadClassSessions } from '@/api/subjects/timetable';
import { DatePickerModal } from '@/components/ui/date-time-combo';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import TimetableWeekGrid from './TimetableWeekGrid';
import { dateAtUtc, defaultTimeZone, localClock, shiftDate } from './scheduleInput';
import type { WeekGridMode } from './weekGridLayout';

type Mode = 'day' | 'week';
type LoadResult =
  | { key: string; sessions: ClassSession[] }
  | { key: string; error: true };

const weekdayDate = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'UTC',
  weekday: 'long',
  day: '2-digit',
  month: '2-digit',
});

function shortDate(value: string) {
  return value.slice(8, 10) + '/' + value.slice(5, 7);
}

export default function TimetableScreen({ loadSessions, timeZone = defaultTimeZone, now: snapshot }: {
  loadSessions: LoadClassSessions; timeZone?: string; readOnly?: boolean; now?: Date;
}) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [date, setDate] = useState(() => localClock(timeZone, snapshot ?? new Date()).date);
  const [instant, setInstant] = useState(() => snapshot ?? new Date());
  const [weekGridMode, setWeekGridMode] = useState<WeekGridMode>('hours');
  const now = localClock(timeZone, instant);
  const [mode, setMode] = useState<Mode>('day');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [includeVle, setIncludeVle] = useState(false);
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<LoadResult>();
  const isWeek = mode === 'week';
  const daysInView = isWeek ? 7 : 1;
  const from = isWeek ? shiftDate(date, -((dateAtUtc(date).getUTCDay() + 6) % 7)) : date;
  const to = shiftDate(from, daysInView - 1);
  const requestKey = from + '/' + to + '/' + retry + '/' + includeVle;

  useEffect(() => {
    if (snapshot) return;
    const timer = setInterval(() => setInstant(new Date()), 15000);
    return () => clearInterval(timer);
  }, [snapshot]);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    loadSessions(from, to, controller.signal, includeVle).then(
      sessions => {
        if (!controller.signal.aborted) setResult({ key: requestKey, sessions });
      },
      () => {
        if (!controller.signal.aborted) setResult({ key: requestKey, error: true });
      },
    );
    return () => controller.abort();
  }, [from, to, requestKey, loadSessions, includeVle]));

  const visible = result?.key === requestKey ? result : undefined;
  const days = Array.from({ length: daysInView }, (_, index) => shiftDate(from, index));
  const weekStart = shiftDate(date, -((dateAtUtc(date).getUTCDay() + 6) % 7));
  const weekDays = Array.from({ length: 7 }, (_, index) => shiftDate(weekStart, index));

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={!visible && retry > 0} onRefresh={() => setRetry(value => value + 1)} tintColor={theme.primary} colors={[theme.primary]} />}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>CAMPUSMATE</Text>
        <Text accessibilityRole="header" style={styles.title}>Lịch học</Text>
        <Text style={styles.secondary}>{new Intl.DateTimeFormat('vi-VN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(dateAtUtc(date))}</Text>
      </View>
      <View style={styles.segment}>
        <Control label="Ngày" selected={!isWeek} expand onPress={() => setMode('day')} />
        <Control label="Tuần" selected={isWeek} expand onPress={() => setMode('week')} />
      </View>
      <View style={styles.row}>
        <Control label={isWeek ? 'Tuần trước' : 'Ngày trước'} onPress={() => setDate(shiftDate(date, -daysInView))} />
        <Control label="Chọn ngày" onPress={() => setPickerOpen(true)} />
        <Control label="Hôm nay" onPress={() => setDate(localClock(timeZone, snapshot ?? new Date()).date)} />
        <Control label={isWeek ? 'Tuần sau' : 'Ngày sau'} onPress={() => setDate(shiftDate(date, daysInView))} />
      </View>
      {pickerOpen && (
        <DatePickerModal
          visible
          title="Chọn ngày học"
          todayIso={now.date}
          valueIso={date}
          onSelectIso={setDate}
          onClose={() => setPickerOpen(false)}
        />
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateStrip} accessibilityLabel="Chọn ngày trong tuần">
        {weekDays.map((day, index) => (
          <Pressable key={day} accessibilityRole="button" accessibilityLabel={weekdayDate.format(dateAtUtc(day))}
            accessibilityState={{ selected: day === date }} onPress={() => setDate(day)}
            style={({ pressed }) => [styles.dateCell, day === date && styles.dateSelected, pressed && styles.pressed]}>
            <Text style={[styles.dateDay, day === date && styles.dateSelectedText]}>{index === 6 ? 'CN' : `T${index + 2}`}</Text>
            <Text style={[styles.dateNumber, day === date && styles.dateSelectedText]}>{day.slice(8, 10)}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={styles.vleFilter}>
        <Text style={styles.secondary}>Hiện lịch VLE linh động</Text>
        <Switch accessibilityLabel="Hiện lịch VLE linh động" value={includeVle} onValueChange={setIncludeVle}
          trackColor={{ false: theme.controlBorder, true: theme.primary }} thumbColor={theme.surface} />
      </View>
      {isWeek && (
        <View style={styles.weekControls}>
          <View style={styles.row}>
            <Control label="Theo giờ" selected={weekGridMode === 'hours'} onPress={() => setWeekGridMode('hours')} />
            <Control label="Theo tiết" selected={weekGridMode === 'periods'} onPress={() => setWeekGridMode('periods')} />
          </View>
          <Text style={styles.weekRange}>{shortDate(from)} – {shortDate(to)}</Text>
          <Text style={styles.secondary}>Vuốt ngang để xem cả tuần.</Text>
        </View>
      )}

      {!visible ? (
        <View style={styles.status}><ActivityIndicator color={theme.primary} accessibilityLabel="Đang tải thời khóa biểu" /><Text style={styles.secondary}>Đang tải lịch học…</Text></View>
      ) : 'error' in visible ? (
        <View style={styles.status}>
          <Text accessibilityLiveRegion="polite" style={styles.secondary}>Không tải được thời khóa biểu.</Text>
          <Control label="Thử lại" onPress={() => setRetry(value => value + 1)} />
        </View>
      ) : isWeek ? (
        <>
          {visible.sessions.length === 0 && <View style={styles.empty}><Text style={styles.dayTitle}>Tuần này chưa có buổi học</Text><Text style={styles.secondary}>Thêm lịch học trong mục Môn học để bắt đầu.</Text></View>}
          <TimetableWeekGrid days={days} sessions={visible.sessions} mode={weekGridMode} now={now} />
        </>
      ) : (
        days.map(day => (
          <View key={day} style={styles.day}>
            <Text accessibilityRole="header" style={styles.dayTitle}>{weekdayDate.format(dateAtUtc(day))}</Text>
            <DaySessions sessions={visible.sessions.filter(session => session.date === day)} now={now} />
          </View>
        ))
      )}
    </ScrollView>
  );
}

function DaySessions({ sessions, now }: { sessions: ClassSession[]; now: { date: string; minute: number } }) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  if (sessions.length === 0) {
    return <View style={styles.empty}><Text style={styles.dayTitle}>Ngày này chưa có buổi học</Text><Text style={styles.secondary}>Bạn có thể thêm lịch học trong mục Môn học.</Text></View>;
  }
  return sessions.map(session => {
    const minute = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
    const ongoing = session.date === now.date && minute(session.startsAt) <= now.minute && now.minute < minute(session.endsAt);
    return (
      <View key={session.scheduleId} style={styles.timelineRow}>
        <View style={styles.timeRail}><Text style={styles.timeStart}>{session.startsAt.slice(0, 5)}</Text><View style={styles.railLine} /><Text style={styles.timeEnd}>{session.endsAt.slice(0, 5)}</Text></View>
        <View style={[styles.session, { borderLeftColor: session.subjectColor }]}>
          <Text style={styles.subject}>{session.subjectName}</Text>
          <Text style={styles.secondary}>{session.room ? 'Phòng / Địa điểm · ' + session.room : 'Chưa có phòng học'}</Text>
          {ongoing && <View style={styles.ongoing}><Text style={styles.ongoingText}>Đang học</Text></View>}
        </View>
      </View>
    );
  });
}

function Control({ label, onPress, selected, expand }: { label: string; onPress: () => void; selected?: boolean; expand?: boolean }) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.control, expand && styles.expanded, selected && styles.selected, pressed && styles.pressed]}>
      <Text style={[styles.controlText, selected && styles.selectedText]}>{label}</Text>
    </Pressable>
  );
}

const createStyles = (c: typeof Colors.light) => StyleSheet.create({
  page: { flex: 1, backgroundColor: c.background },
  content: { padding: Spacing.gutter, paddingBottom: Spacing.five, gap: Spacing.lg },
  header: { gap: Spacing.sm, marginBottom: Spacing.sm },
  eyebrow: { fontFamily: Fonts.bold, fontSize: 12, lineHeight: 16, fontWeight: '700', color: c.primary, letterSpacing: 1.4 },
  title: { fontFamily: Fonts.bold, fontSize: 32, lineHeight: 40, fontWeight: '700', color: c.text },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  segment: { flexDirection: 'row', gap: Spacing.xs, padding: Spacing.xs, backgroundColor: c.surfaceSecondary, borderRadius: Radius.button },
  expanded: { flex: 1 },
  control: { minHeight: 48, minWidth: 48, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm, justifyContent: 'center', alignItems: 'center', borderRadius: Radius.input, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  selected: { backgroundColor: c.primary, borderColor: c.primary },
  controlText: { fontFamily: Fonts.semibold, color: c.textSecondary, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  selectedText: { color: c.onPrimary },
  pressed: { opacity: .72 },
  dateStrip: { gap: Spacing.sm, paddingVertical: Spacing.xs },
  dateCell: { width: 48, minHeight: 76, justifyContent: 'center', alignItems: 'center', gap: Spacing.md, borderRadius: Radius.button, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  dateSelected: { backgroundColor: c.primary, borderColor: c.primary },
  dateDay: { fontFamily: Fonts.sans, fontSize: 12, lineHeight: 16, color: c.textSecondary },
  dateNumber: { fontFamily: Fonts.semibold, fontSize: 18, lineHeight: 24, fontWeight: '600', color: c.text },
  dateSelectedText: { color: c.onPrimary },
  vleFilter: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center', justifyContent: 'space-between', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: Radius.input, padding: Spacing.md },
  weekControls: { gap: Spacing.sm },
  weekRange: { fontFamily: Fonts.semibold, fontSize: 16, lineHeight: 24, fontWeight: '600', color: c.text },
  status: { gap: Spacing.lg, padding: Spacing.xl, alignItems: 'flex-start', borderRadius: Radius.card, backgroundColor: c.surface },
  day: { gap: Spacing.lg, paddingTop: Spacing.sm },
  dayTitle: { fontFamily: Fonts.semibold, fontSize: 20, lineHeight: 28, fontWeight: '600', color: c.text },
  timelineRow: { flexDirection: 'row', gap: Spacing.md },
  timeRail: { width: 52, alignItems: 'center', gap: Spacing.sm },
  timeStart: { fontFamily: Fonts.semibold, fontSize: 14, lineHeight: 20, fontWeight: '600', color: c.text, fontVariant: ['tabular-nums'] },
  timeEnd: { fontFamily: Fonts.sans, fontSize: 12, lineHeight: 16, color: c.textSecondary, fontVariant: ['tabular-nums'] },
  railLine: { width: 1, backgroundColor: c.border, flex: 1, minHeight: 32 },
  session: { flex: 1, minHeight: 112, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderLeftWidth: 4, borderRadius: Radius.card, padding: Spacing.lg, gap: Spacing.sm },
  subject: { fontFamily: Fonts.semibold, fontSize: 18, lineHeight: 26, fontWeight: '600', color: c.text },
  secondary: { fontFamily: Fonts.sans, fontSize: 14, lineHeight: 20, color: c.textSecondary, flexShrink: 1 },
  ongoing: { alignSelf: 'flex-start', borderRadius: Radius.input, paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs, backgroundColor: c.primarySubtle },
  ongoingText: { fontFamily: Fonts.semibold, fontSize: 12, lineHeight: 18, fontWeight: '600', color: c.primary },
  empty: { gap: Spacing.sm, padding: Spacing.xl, borderWidth: 1, borderColor: c.border, borderRadius: Radius.card, backgroundColor: c.surface },
});
