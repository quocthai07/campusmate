import assert from 'node:assert/strict';
import test from 'node:test';
import { dayOfWeekForDate, initialScheduleDates, localClock, normalizeScheduleDate } from './scheduleInput.ts';
import { schoolPeriodRange } from './weekGridLayout.ts';

test('a new schedule uses the same account date as the timetable across midnight', () => {
  const instant = new Date('2026-12-09T17:30:00Z');
  assert.deepEqual(initialScheduleDates(instant), {
    weekday: 'Thursday', startsOn: '10/12/2026', endsOn: '07/01/2027',
  });
  assert.deepEqual(initialScheduleDates(instant, 'America/Los_Angeles'), {
    weekday: 'Wednesday', startsOn: '09/12/2026', endsOn: '06/01/2027',
  });
  assert.deepEqual(localClock('America/Los_Angeles', instant), {
    date: '2026-12-09', minute: 570,
  });
});

test('accepts dates copied from the Vietnamese timetable, with strict calendar checks', () => {
  assert.equal(normalizeScheduleDate(' 7/9/2026 '), '2026-09-07');
  assert.equal(normalizeScheduleDate('2026-09-07'), '2026-09-07');
  assert.equal(normalizeScheduleDate('29/02/2028'), '2028-02-29');
  assert.equal(normalizeScheduleDate('29/02/2026'), undefined);
  assert.equal(normalizeScheduleDate('2026-02-30'), undefined);
  assert.equal(dayOfWeekForDate('2026-11-24'), 'Tuesday');
});

test('matching period endpoints uses the end of the last period and preserves breaks', () => {
  assert.deepEqual(schoolPeriodRange('2', '5'), { startsAt: '07:20', endsAt: '10:50' });
  assert.deepEqual(schoolPeriodRange('13', '15'), { startsAt: '17:50', endsAt: '20:40' });
  assert.deepEqual(schoolPeriodRange('13', '13'), { startsAt: '17:50', endsAt: '18:40' });
  assert.equal(schoolPeriodRange('5', '2'), undefined);
  assert.equal(schoolPeriodRange('1', '16'), undefined);
  assert.equal(schoolPeriodRange('', '5'), undefined);
});
