import { parseFlexibleDateToIso } from '../../components/ui/date-time-combo-helpers.ts';
const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export const defaultTimeZone = 'Asia/Ho_Chi_Minh';

export function localClock(timeZone: string, instant: Date) {
  const format = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const parts = format.formatToParts(instant);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value;
  return {
    date: [read('year'), read('month'), read('day')].join('-'),
    minute: Number(read('hour')) * 60 + Number(read('minute')),
  };
}

export function dateAtUtc(value: string) {
  return new Date(value + 'T00:00:00Z');
}

export function shiftDate(value: string, days: number) {
  const date = dateAtUtc(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function displayDate(value: string) {
  return value.split('-').reverse().join('/');
}

export function initialScheduleDates(instant: Date, timeZone = defaultTimeZone) {
  const date = localClock(timeZone, instant).date;
  return {
    weekday: dayOfWeekForDate(date),
    startsOn: displayDate(date),
    endsOn: displayDate(shiftDate(date, 28)),
  };
}

export function normalizeScheduleDate(value: string) {
  return parseFlexibleDateToIso(value) ?? undefined;
}

export function dayOfWeekForDate(iso: string) {
  return days[dateAtUtc(iso).getUTCDay()];
}
