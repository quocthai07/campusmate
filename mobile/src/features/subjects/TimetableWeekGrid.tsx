import { Alert, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import type { ClassSession } from '@/api/subjects/timetable';

import {
  buildWeekScale, currentLinePosition, formatMinutes, placeOverlappingSessions, yAt,
} from './weekGridLayout';
import type { GridRow, WeekGridMode } from './weekGridLayout';

const weekdays = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
const railWidth = 72;

export default function TimetableWeekGrid({ days, sessions, mode, now }: {
  days: string[];
  sessions: ClassSession[];
  mode: WeekGridMode;
  now: { date: string; minute: number };
}) {
  const { width } = useWindowDimensions();
  const columnWidth = Math.max(92, Math.floor((width - 36 - railWidth) / 7));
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
  const color = /^#[a-f\d]{6}$/i.test(session.subjectColor) ? session.subjectColor : '#5271A5';
  const time = session.startsAt.slice(0, 5) + '–' + session.endsAt.slice(0, 5);
  const details = session.room ? time + ' · ' + session.room : time;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={session.subjectName + ', ' + details}
      onPress={() => Alert.alert(session.subjectName, shortDate(session.date) + ' · ' + details)}
      style={[styles.event, { top, left, width, height, borderLeftColor: color, backgroundColor: mixWithWhite(color) }]}>
      {height >= 14 && <Text numberOfLines={height >= 45 ? 2 : 1} style={styles.eventName}>{session.subjectName}</Text>}
      {height >= 54 && <Text numberOfLines={1} style={styles.eventTime}>{time}</Text>}
      {height >= 75 && session.room && <Text numberOfLines={1} style={styles.eventTime}>{session.room}</Text>}
    </Pressable>
  );
}

function mixWithWhite(color: string) {
  const channels = [1, 3, 5].map(offset => Math.round(255 - (255 - parseInt(color.slice(offset, offset + 2), 16)) * 0.2));
  return 'rgb(' + channels.join(',') + ')';
}

function shortDate(date: string) {
  return date.slice(8, 10) + '/' + date.slice(5, 7);
}

const styles = StyleSheet.create({
  panel: { flexDirection: 'row', overflow: 'hidden', borderRadius: 12, backgroundColor: '#FFFFFF', borderColor: '#D3DFF2', borderWidth: 1 },
  rail: { width: railWidth, backgroundColor: '#F7F9FD', zIndex: 2 },
  horizontal: { flex: 1 },
  columns: { flexDirection: 'row' },
  header: { height: 47, justifyContent: 'center', alignItems: 'center', backgroundColor: '#E7EEF9',
    borderBottomWidth: 1, borderRightWidth: StyleSheet.hairlineWidth, borderColor: '#CBD8ED' },
  railHeader: { paddingHorizontal: 4 },
  railTitle: { fontSize: 12, fontWeight: '700', color: '#223D68', textAlign: 'center' },
  dayName: { fontSize: 13, fontWeight: '700', color: '#13264B' },
  dayDate: { fontSize: 11, color: '#425D87' },
  todayText: { color: '#FFFFFF' },
  todayHeader: { backgroundColor: '#2156BE' },
  dayBody: { position: 'relative', overflow: 'hidden' },
  cell: { borderBottomWidth: StyleSheet.hairlineWidth, borderRightWidth: StyleSheet.hairlineWidth, borderColor: '#D6E1F2' },
  todayCell: { backgroundColor: '#F2F6FF' },
  breakCell: { backgroundColor: '#E7ECF4' },
  scaleLabel: { borderBottomWidth: StyleSheet.hairlineWidth, borderRightWidth: 1, borderColor: '#D6E1F2',
    justifyContent: 'center', paddingHorizontal: 4 },
  morningRail: { backgroundColor: '#FFF3DA' },
  afternoonRail: { backgroundColor: '#E8F1FF' },
  scaleGroup: { color: '#344F78', fontWeight: '700', fontSize: 10 },
  scaleTime: { color: '#263E66', fontSize: 12, fontVariant: ['tabular-nums'], fontWeight: '600' },
  period: { fontSize: 11, fontWeight: '700', color: '#21395D' },
  periodTime: { fontSize: 9, color: '#344F78', fontVariant: ['tabular-nums'] },
  event: { position: 'absolute', borderLeftWidth: 3, borderRadius: 5, overflow: 'hidden', paddingHorizontal: 3, justifyContent: 'center' },
  eventName: { fontSize: 12, lineHeight: 15, fontWeight: '700', color: '#17294A' },
  eventTime: { fontSize: 9, color: '#31466A' },
  nowLine: { position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: '#C33635', zIndex: 3 },
  nowDot: { position: 'absolute', left: 0, top: -3, width: 8, height: 8, borderRadius: 4, backgroundColor: '#C33635' },
  nowTime: { position: 'absolute', fontSize: 10, fontWeight: '700', right: 0, top: -11, paddingHorizontal: 3, borderRadius: 3,
    color: '#FFFFFF', backgroundColor: '#A72A29' },
});
