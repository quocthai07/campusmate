import { Alert, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useMemo } from 'react';

import type { ClassSession } from '@/api/subjects/timetable';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import {
  buildWeekScale, currentLinePosition, formatMinutes, placeOverlappingSessions, yAt,
} from './weekGridLayout';
import type { GridRow, WeekGridMode } from './weekGridLayout';

const weekdays = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
const railWidth = 84;

export default function TimetableWeekGrid({ days, sessions, mode, now }: {
  days: string[];
  sessions: ClassSession[];
  mode: WeekGridMode;
  now: { date: string; minute: number };
}) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { width } = useWindowDimensions();
  const columnWidth = Math.max(104, Math.floor((width - Spacing.gutter * 2 - railWidth) / 7));
  const rows = buildWeekScale(mode, sessions, days.includes(now.date) ? now.minute : undefined);

  return (
    <View style={styles.panel}>
      <View style={styles.rail}>
        <View style={[styles.header, styles.railHeader]}>
          <Text style={styles.railTitle}>{mode === 'hours' ? 'Giờ' : 'Buổi / Tiết'}</Text>
        </View>
        {rows.map(row => <ScaleLabel key={row.start} row={row} />)}
      </View>

      <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator
        accessibilityLabel="Lưới thời khóa biểu tuần" style={styles.horizontal}>
        <View style={styles.columns}>
          {days.map((day, index) => {
            const isToday = day === now.date;
            const currentY = currentLinePosition(rows, day, now);
            const items = placeOverlappingSessions(sessions.filter(session => session.date === day));
            return (
              <View key={day} style={{ width: columnWidth }}>
                <View style={[styles.header, isToday && styles.todayHeader]}>
                  <Text style={[styles.dayName, isToday && styles.todayText]}>{weekdays[index]}</Text>
                  <Text style={[styles.dayDate, isToday && styles.todayText]}>{shortDate(day)}</Text>
                </View>
                <View style={styles.dayBody}>
                  {rows.map(row => (
                    <View key={row.start} style={[
                      styles.cell, { height: row.height }, isToday && styles.todayCell,
                      row.kind === 'break' && styles.breakCell,
                    ]} />
                  ))}
                  {items.map(({ session, start, end, lane, lanes }) => {
                    const top = yAt(rows, start);
                    const bottom = yAt(rows, end);
                    if (top === undefined || bottom === undefined) return null;
                    const laneWidth = columnWidth / lanes;
                    const height = Math.max(2, bottom - top - 2);
                    return (
                      <SessionCard key={session.scheduleId} session={session} height={height}
                        top={top + 1} left={lane * laneWidth + 2} width={laneWidth - 4} />
                    );
                  })}
                  {currentY !== undefined && (
                    <View pointerEvents="none" accessible accessibilityLabel={'Giờ hiện tại ' + formatMinutes(now.minute)}
                      style={[styles.nowLine, { top: currentY }]}>
                      <View style={styles.nowDot} />
                      <Text style={styles.nowTime}>{formatMinutes(now.minute)}</Text>
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

function ScaleLabel({ row }: { row: GridRow }) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  return (
    <View style={[
      styles.scaleLabel, { height: row.height },
      row.kind === 'break' && styles.breakCell,
      row.period !== undefined && (row.period <= 6 ? styles.morningRail : styles.afternoonRail),
    ]}>
      {row.label && <Text style={styles.scaleGroup}>{row.label}</Text>}
      {row.kind === 'hour' && <Text style={styles.scaleTime}>{formatMinutes(row.start)}</Text>}
      {row.kind === 'period' && <>
        <Text style={styles.period}>Tiết {row.period}</Text>
        <Text style={styles.periodTime}>{formatMinutes(row.start)}–{formatMinutes(row.end)}</Text>
      </>}
    </View>
  );
}

function SessionCard({ session, top, left, width, height }: {
  session: ClassSession; top: number; left: number; width: number; height: number;
}) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const color = /^#[a-f\d]{6}$/i.test(session.subjectColor) ? session.subjectColor : theme.primary;
  const time = session.startsAt.slice(0, 5) + '–' + session.endsAt.slice(0, 5);
  const details = session.room ? time + ' · ' + session.room : time;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={session.subjectName + ', ' + details}
      onPress={() => Alert.alert(session.subjectName, shortDate(session.date) + ' · ' + details)}
      style={({ pressed }) => [styles.event, { top, left, width, height, borderLeftColor: color, backgroundColor: mixWithSurface(color, theme.surface) }, pressed && styles.pressed]}>
      {height >= 14 && <Text numberOfLines={height >= 45 ? 2 : 1} style={styles.eventName}>{session.subjectName}</Text>}
      {height >= 54 && <Text numberOfLines={1} style={styles.eventTime}>{time}</Text>}
      {height >= 75 && session.room && <Text numberOfLines={1} style={styles.eventTime}>{session.room}</Text>}
    </Pressable>
  );
}

function mixWithSurface(color: string, surface: string) {
  const channels = [1, 3, 5].map(offset => Math.round(parseInt(surface.slice(offset, offset + 2), 16) * .85 + parseInt(color.slice(offset, offset + 2), 16) * .15));
  return 'rgb(' + channels.join(',') + ')';
}

function shortDate(date: string) {
  return date.slice(8, 10) + '/' + date.slice(5, 7);
}

const createStyles = (c: typeof Colors.light) => StyleSheet.create({
  panel: { flexDirection: 'row', overflow: 'hidden', borderRadius: Radius.card, backgroundColor: c.surface, borderColor: c.border, borderWidth: 1 },
  rail: { width: railWidth, backgroundColor: c.surfaceSecondary, zIndex: 2 },
  horizontal: { flex: 1 },
  columns: { flexDirection: 'row' },
  header: { minHeight: 56, justifyContent: 'center', alignItems: 'center', backgroundColor: c.surfaceSecondary,
    borderBottomWidth: 1, borderRightWidth: StyleSheet.hairlineWidth, borderColor: c.border },
  railHeader: { paddingHorizontal: Spacing.xs },
  railTitle: { fontFamily: Fonts.semibold, fontSize: 12, fontWeight: '600', color: c.text, textAlign: 'center' },
  dayName: { fontFamily: Fonts.semibold, fontSize: 14, lineHeight: 20, fontWeight: '600', color: c.text },
  dayDate: { fontFamily: Fonts.sans, fontSize: 12, lineHeight: 18, color: c.textSecondary },
  todayText: { color: c.onPrimary },
  todayHeader: { backgroundColor: c.primary },
  dayBody: { position: 'relative', overflow: 'hidden' },
  cell: { borderBottomWidth: StyleSheet.hairlineWidth, borderRightWidth: StyleSheet.hairlineWidth, borderColor: c.border },
  todayCell: { backgroundColor: c.primarySubtle },
  breakCell: { backgroundColor: c.surfaceSecondary },
  scaleLabel: { borderBottomWidth: StyleSheet.hairlineWidth, borderRightWidth: 1, borderColor: c.border,
    justifyContent: 'center', paddingHorizontal: Spacing.xs },
  morningRail: { backgroundColor: c.warningSurface },
  afternoonRail: { backgroundColor: c.primarySubtle },
  scaleGroup: { fontFamily: Fonts.semibold, color: c.textSecondary, fontWeight: '600', fontSize: 12 },
  scaleTime: { fontFamily: Fonts.semibold, color: c.text, fontSize: 12, fontVariant: ['tabular-nums'], fontWeight: '600' },
  period: { fontFamily: Fonts.semibold, fontSize: 12, fontWeight: '600', color: c.text },
  periodTime: { fontFamily: Fonts.sans, fontSize: 12, color: c.textSecondary, fontVariant: ['tabular-nums'] },
  event: { position: 'absolute', borderLeftWidth: 3, borderRadius: Radius.input, overflow: 'hidden', paddingHorizontal: Spacing.xs, justifyContent: 'center' },
  eventName: { fontFamily: Fonts.semibold, fontSize: 12, lineHeight: 16, fontWeight: '600', color: c.text },
  eventTime: { fontFamily: Fonts.sans, fontSize: 12, lineHeight: 16, color: c.textSecondary },
  pressed: { opacity: .72 },
  nowLine: { position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: c.error, zIndex: 3 },
  nowDot: { position: 'absolute', left: 0, top: -3, width: 8, height: 8, borderRadius: Radius.pill, backgroundColor: c.error },
  nowTime: { fontFamily: Fonts.semibold, position: 'absolute', fontSize: 12, fontWeight: '600', right: 0, top: -16, paddingHorizontal: Spacing.xs, borderRadius: Spacing.xs,
    color: c.onPrimary, backgroundColor: c.error },
});
