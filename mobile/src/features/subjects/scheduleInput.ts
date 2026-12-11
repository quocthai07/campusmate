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
  const text = value.trim();
  const dayFirst = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  const iso = dayFirst
    ? dayFirst[3] + '-' + dayFirst[2].padStart(2, '0') + '-' + dayFirst[1].padStart(2, '0')
    : text;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso.startsWith('0000')) return undefined;
  const date = dateAtUtc(iso);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : undefined;
}

export function dayOfWeekForDate(iso: string) {
  return days[dateAtUtc(iso).getUTCDay()];
}
