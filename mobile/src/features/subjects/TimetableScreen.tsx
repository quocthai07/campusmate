import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import type { ClassSession, LoadClassSessions } from '@/api/subjects/timetable';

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

export default function TimetableScreen({ loadSessions, timeZone = defaultTimeZone }: {
  loadSessions: LoadClassSessions; timeZone?: string;
}) {
  const [date, setDate] = useState(() => localClock(timeZone, new Date()).date);
  const [instant, setInstant] = useState(() => new Date());
  const [weekGridMode, setWeekGridMode] = useState<WeekGridMode>('hours');
  const now = localClock(timeZone, instant);
  const [mode, setMode] = useState<Mode>('day');
  const [includeVle, setIncludeVle] = useState(false);
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<LoadResult>();
  const isWeek = mode === 'week';
  const daysInView = isWeek ? 7 : 1;
  const from = isWeek ? shiftDate(date, -((dateAtUtc(date).getUTCDay() + 6) % 7)) : date;
  const to = shiftDate(from, daysInView - 1);
  const requestKey = from + '/' + to + '/' + retry + '/' + includeVle;

  useEffect(() => {
    const timer = setInterval(() => setInstant(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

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

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>Thời khóa biểu</Text>
      <View style={styles.row}>
        <Control label="Ngày" selected={!isWeek} onPress={() => setMode('day')} />
        <Control label="Tuần" selected={isWeek} onPress={() => setMode('week')} />
      </View>
      <View style={styles.row}>
        <Control label={isWeek ? 'Tuần trước' : 'Ngày trước'} onPress={() => setDate(shiftDate(date, -daysInView))} />
        <Control label="Hôm nay" onPress={() => setDate(localClock(timeZone, new Date()).date)} />
        <Control label={isWeek ? 'Tuần sau' : 'Ngày sau'} onPress={() => setDate(shiftDate(date, daysInView))} />
      </View>
      <View style={styles.vleFilter}>
        <Text style={styles.secondary}>Hiện lịch VLE linh động</Text>
        <Switch accessibilityLabel="Hiện lịch VLE linh động" value={includeVle} onValueChange={setIncludeVle}
          trackColor={{ false: '#A8B8D1', true: '#2156BE' }} />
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
        <ActivityIndicator accessibilityLabel="Đang tải thời khóa biểu" style={styles.status} />
      ) : 'error' in visible ? (
        <View style={styles.status}>
          <Text accessibilityLiveRegion="polite" style={styles.secondary}>Không tải được thời khóa biểu.</Text>
          <Control label="Thử lại" onPress={() => setRetry(value => value + 1)} />
        </View>
      ) : isWeek ? (
        <>
          {visible.sessions.length === 0 && <Text style={styles.secondary}>Tuần này không có buổi học.</Text>}
          <TimetableWeekGrid days={days} sessions={visible.sessions} mode={weekGridMode} now={now} />
        </>
      ) : (
        days.map(day => (
          <View key={day} style={styles.day}>
            <Text accessibilityRole="header" style={styles.dayTitle}>{weekdayDate.format(dateAtUtc(day))}</Text>
            <DaySessions sessions={visible.sessions.filter(session => session.date === day)} />
          </View>
        ))
      )}
    </ScrollView>
  );
}

function DaySessions({ sessions }: { sessions: ClassSession[] }) {
  if (sessions.length === 0) {
    return <Text style={styles.secondary}>Không có buổi học.</Text>;
  }
  return sessions.map(session => (
    <View key={session.scheduleId} style={[styles.session, { borderLeftColor: session.subjectColor }]}>
      <Text style={styles.subject}>{session.subjectName}</Text>
      <Text style={styles.secondary}>
        {session.startsAt.slice(0, 5)} – {session.endsAt.slice(0, 5)}
        {session.room ? '  ·  ' + session.room : ''}
      </Text>
    </View>
  ));
}

function Control({ label, onPress, selected }: { label: string; onPress: () => void; selected?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      style={[styles.control, selected && styles.selected]}>
      <Text style={[styles.controlText, selected && styles.selectedText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F3F6FC' },
  content: { padding: 18, gap: 12 },
  title: { fontSize: 28, fontWeight: '700', color: '#13264B' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  control: { minHeight: 46, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 10, backgroundColor: '#E0E8F7' },
  selected: { backgroundColor: '#2156BE' },
  controlText: { color: '#18386E', fontWeight: '600' },
  selectedText: { color: '#FFFFFF' },
  vleFilter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  weekControls: { gap: 6 },
  weekRange: { fontSize: 15, fontWeight: '700', color: '#13264B' },
  status: { gap: 10, paddingTop: 12, alignItems: 'flex-start' },
  day: { gap: 8, paddingTop: 8 },
  dayTitle: { fontSize: 16, fontWeight: '700', color: '#13264B' },
  session: { backgroundColor: '#FFFFFF', borderLeftWidth: 4, borderRadius: 10, padding: 12, gap: 4 },
  subject: { fontSize: 16, fontWeight: '600', color: '#13264B' },
  secondary: { fontSize: 14, color: '#405478' },
});
