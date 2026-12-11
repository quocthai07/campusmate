export type WeekGridMode = 'hours' | 'periods';

type TimeRange = { startsAt: string; endsAt: string };

export type GridRow = {
  start: number;
  end: number;
  top: number;
  height: number;
  kind: 'hour' | 'period' | 'break' | 'outside';
  period?: number;
  label?: string;
};

// CampusMate's reference timetable. The final period continues the 50-minute pattern.
const schoolPeriods = [
  [390, 440], [440, 490], [490, 540], [550, 600], [600, 650], [650, 700],
  [750, 800], [800, 850], [850, 900], [910, 960], [960, 1010], [1010, 1060],
  [1070, 1120], [1120, 1170], [1190, 1240],
] as const;

export function timeToMinutes(time: string) {
  const [hours, minutes, seconds = 0] = time.split(':').map(Number);
  return hours * 60 + minutes + seconds / 60;
}

export function formatMinutes(minute: number) {
  return [Math.floor(minute / 60), Math.floor(minute % 60)].map(value => String(value).padStart(2, '0')).join(':');
}

export const lastSchoolPeriod = schoolPeriods.length;

export function schoolPeriodRange(from: string, to: string) {
  if (!/^\d{1,2}$/.test(from) || !/^\d{1,2}$/.test(to) || Number(to) < Number(from)) return undefined;
  const start = schoolPeriods[Number(from) - 1];
  const end = schoolPeriods[Number(to) - 1];
  return start && end ? { startsAt: formatMinutes(start[0]), endsAt: formatMinutes(end[1]) } : undefined;
}

export function schoolPeriodSelection(startsAt: string, endsAt: string) {
  const start = timeToMinutes(startsAt);
  const end = timeToMinutes(endsAt);
  const from = schoolPeriods.findIndex(period => period[0] === start) + 1;
  const to = schoolPeriods.findIndex(period => period[1] === end) + 1;
  return { from: from ? String(from) : '', to: to ? String(to) : '' };
}


export function buildWeekScale(mode: WeekGridMode, sessions: TimeRange[], now?: number): GridRow[] {
  const first = mode === 'hours' ? 360 : schoolPeriods[0][0];
  const last = mode === 'hours' ? 1080 : schoolPeriods[schoolPeriods.length - 1][1];
  let min = Math.min(first, now ?? first);
  let max = Math.max(last, now === undefined ? last : now + 1);

  for (const { startsAt, endsAt } of sessions) {
    min = Math.min(min, timeToMinutes(startsAt));
    max = Math.max(max, timeToMinutes(endsAt));
  }

  let top = 0;
  const rows: GridRow[] = [];
  function add(start: number, end: number, height: number, kind: GridRow['kind'], period?: number, label?: string) {
    rows.push({ start, end, top, height, kind, period, label });
    top += height;
  }

  if (mode === 'hours') {
    for (let start = Math.floor(min / 60) * 60; start < max; start += 60) {
      add(start, start + 60, 52, 'hour');
    }
  } else {
    if (min < first) add(min, first, outsideHeight(first - min), 'outside', undefined, 'Ngoài tiết');
    schoolPeriods.forEach(([start, end], index) => {
      const previousEnd = index > 0 ? schoolPeriods[index - 1][1] : start;
      if (previousEnd < start) {
        const lunch = index === 6;
        add(previousEnd, start, lunch || index === 12 ? 28 : 14, 'break', undefined, lunch ? 'Nghỉ trưa' : index === 12 ? 'Nghỉ chiều' : undefined);
      }
      add(start, end, 50, 'period', index + 1, index === 0 ? 'Sáng' : index === 6 ? 'Chiều' : index === 12 ? 'Tối' : undefined);
    });
    if (max > last) add(last, max, outsideHeight(max - last), 'outside', undefined, 'Ngoài tiết');
  }

  return rows;
}

function outsideHeight(minutes: number) {
  return Math.max(42, Math.min(120, minutes * 0.8));
}

export function yAt(rows: GridRow[], minute: number) {
  const row = rows.find(({ start, end }) => start <= minute && minute <= end);
  if (!row) return undefined;
  return row.top + row.height * (minute - row.start) / (row.end - row.start);
}

export function currentLinePosition(rows: GridRow[], day: string, now: { date: string; minute: number }) {
  return day === now.date ? yAt(rows, now.minute) : undefined;
}

export function placeOverlappingSessions<T extends TimeRange>(sessions: T[]) {
  const entries = sessions.map(session => ({
    session, start: timeToMinutes(session.startsAt), end: timeToMinutes(session.endsAt),
  })).sort((a, b) => a.start - b.start || a.end - b.end);

  const placed: ((typeof entries)[number] & { lane: number; lanes: number })[] = [];
  let groupStart = 0;
  let groupEnd = -1;
  let laneEnds: number[] = [];

  function finishGroup() {
    for (let index = groupStart; index < placed.length; index++) {
      placed[index].lanes = laneEnds.length;
    }
  }

  for (const entry of entries) {
    if (entry.start >= groupEnd) {
      finishGroup();
      groupStart = placed.length;
      groupEnd = entry.end;
      laneEnds = [];
    }
    const availableLane = laneEnds.findIndex(end => end <= entry.start);
    const lane = availableLane === -1 ? laneEnds.length : availableLane;
    laneEnds[lane] = entry.end;
    groupEnd = Math.max(groupEnd, entry.end);
    placed.push({ ...entry, lane, lanes: 1 });
  }
  finishGroup();
  return placed;
}
