export const DEFAULT_TIME_ZONE = 'Asia/Ho_Chi_Minh';

export type CalendarCell = {
  iso: string;
  day: number;
  inMonth: boolean;
};

export type DatePreset = {
  label: string;
  iso: string;
};

export type TaskDateTimeTemplate = {
  key: string;
  label: string;
  detail: string;
  plannedDate: string;
  dueDate: string;
  dueTime: string;
};

export const CALENDAR_WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
export const PICKER_HOURS = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0'));
export const PICKER_MINUTES = Array.from({ length: 60 }, (_, minute) => String(minute).padStart(2, '0'));

export const TASK_TIME_PRESETS = ['08:00', '12:00', '17:00', '18:00', '21:00', '22:00', '23:59'] as const;
export const SCHEDULE_TIME_PRESETS = [
  '06:30', '07:20', '08:10', '09:00', '09:10', '10:00', '11:40',
  '12:30', '14:10', '15:00', '15:10', '16:50', '17:40', '18:40', '20:40',
] as const;

export function todayIsoInZone(instant = new Date(), timeZone = DEFAULT_TIME_ZONE): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instant);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value ?? '';
  return `${read('year')}-${read('month')}-${read('day')}`;
}

export function isoToDisplayDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return iso;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function parseFlexibleDateToIso(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  const dmy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  const iso = dmy
    ? `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`
    : text;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso.startsWith('0000')) return null;
  const parsed = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === iso ? iso : null;
}

export function shiftIsoDate(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function weekendIso(todayIso: string): string {
  const date = new Date(`${todayIso}T00:00:00Z`);
  const day = date.getUTCDay(); // 0 = Sunday, 6 = Saturday
  const daysToSunday = day === 0 ? 0 : 7 - day;
  return shiftIsoDate(todayIso, daysToSunday);
}

export function buildCalendarMonth(year: number, monthIndex: number): CalendarCell[] {
  // monthIndex: 0 (Jan) .. 11 (Dec)
  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  const mondayOffset = (firstDay.getUTCDay() + 6) % 7; // Monday = 0, Sunday = 6
  const startDate = new Date(Date.UTC(year, monthIndex, 1 - mondayOffset));
  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const cellDate = new Date(startDate.getTime());
    cellDate.setUTCDate(startDate.getUTCDate() + i);
    const iso = cellDate.toISOString().slice(0, 10);
    cells.push({
      iso,
      day: cellDate.getUTCDate(),
      inMonth: cellDate.getUTCFullYear() === year && cellDate.getUTCMonth() === monthIndex,
    });
  }
  return cells;
}

export function parseTimeParts(value: string): { hour: string; minute: string } | null {
  const match = /^(\d{1,2}):(\d{2})(?::[0-5]\d)?$/.exec(value.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return {
    hour: String(h).padStart(2, '0'),
    minute: String(m).padStart(2, '0'),
  };
}

export function normalizeClock(value: string): string | undefined {
  const parts = parseTimeParts(value);
  if (!parts) return undefined;
  const seconds = value.trim().split(':')[2] ?? '00';
  return [parts.hour, parts.minute, seconds].join(':');
}

export function deadlinePassed(date: string, time: string, instant: Date, timeZone: string): boolean {
  const dueDate = parseFlexibleDateToIso(date);
  const dueTime = normalizeClock(time.trim() || '23:59');
  if (!dueDate || !dueTime) return false;
  const today = todayIsoInZone(instant, timeZone);
  if (today !== dueDate) return dueDate < today;
  const now = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZone,
  }).format(instant);
  return dueTime < now;
}

export function buildTaskDatePresets(todayIso: string): DatePreset[] {
  return [
    { label: 'Hôm nay', iso: todayIso },
    { label: 'Ngày mai', iso: shiftIsoDate(todayIso, 1) },
    { label: '+3 ngày', iso: shiftIsoDate(todayIso, 3) },
    { label: 'Cuối tuần', iso: weekendIso(todayIso) },
    { label: 'Tuần sau', iso: shiftIsoDate(todayIso, 7) },
  ];
}

export function buildScheduleDatePresets(todayIso: string, anchorStartIso?: string | null): DatePreset[] {
  const base = anchorStartIso ?? todayIso;
  return [
    { label: 'Hôm nay', iso: todayIso },
    { label: 'Ngày mai', iso: shiftIsoDate(todayIso, 1) },
    { label: '+4 tuần', iso: shiftIsoDate(base, 28) },
    { label: '+8 tuần', iso: shiftIsoDate(base, 56) },
    { label: '+15 tuần', iso: shiftIsoDate(base, 105) },
  ];
}

export function buildTaskTemplates(todayIso: string): TaskDateTimeTemplate[] {
  const tomorrow = shiftIsoDate(todayIso, 1);
  const sunday = weekendIso(todayIso);
  const nextWeek = shiftIsoDate(todayIso, 7);
  return [
    {
      key: 'today-tonight',
      label: 'Hôm nay · 21:00',
      detail: `Làm hôm nay, hạn ${isoToDisplayDate(todayIso)} 21:00`,
      plannedDate: isoToDisplayDate(todayIso),
      dueDate: isoToDisplayDate(todayIso),
      dueTime: '21:00',
    },
    {
      key: 'tomorrow-eod',
      label: 'Ngày mai · 23:59',
      detail: `Làm hôm nay, hạn ${isoToDisplayDate(tomorrow)}`,
      plannedDate: isoToDisplayDate(todayIso),
      dueDate: isoToDisplayDate(tomorrow),
      dueTime: '',
    },
    {
      key: 'weekend-evening',
      label: 'Cuối tuần · 18:00',
      detail: `Hạn ${isoToDisplayDate(sunday)} 18:00`,
      plannedDate: isoToDisplayDate(sunday),
      dueDate: isoToDisplayDate(sunday),
      dueTime: '18:00',
    },
    {
      key: 'next-week',
      label: 'Tuần sau · 17:00',
      detail: `Hạn ${isoToDisplayDate(nextWeek)} 17:00`,
      plannedDate: isoToDisplayDate(shiftIsoDate(todayIso, 5)),
      dueDate: isoToDisplayDate(nextWeek),
      dueTime: '17:00',
    },
  ];
}
