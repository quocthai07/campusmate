import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PICKER_MINUTES,
  normalizeClock,
  deadlinePassed,
  buildCalendarMonth,
  buildScheduleDatePresets,
  buildTaskTemplates,
  isoToDisplayDate,
  parseFlexibleDateToIso,
  parseTimeParts,
  weekendIso,
} from './date-time-combo-helpers.ts';

test('parseFlexibleDateToIso accepts DD/MM/YYYY and YYYY-MM-DD and rejects invalid calendar dates', () => {
  assert.equal(parseFlexibleDateToIso('14/12/2026'), '2026-12-14');
  assert.equal(parseFlexibleDateToIso('5/1/2026'), '2026-01-05');
  assert.equal(parseFlexibleDateToIso('2026-12-14'), '2026-12-14');
  assert.equal(parseFlexibleDateToIso('31/02/2026'), null);
  assert.equal(parseFlexibleDateToIso(''), null);
  assert.equal(isoToDisplayDate('2026-12-14'), '14/12/2026');
});

test('buildCalendarMonth creates 42 Monday-first cells containing all days of month', () => {
  // December 2026: Dec 1 is Tuesday -> Monday Nov 30 is cell 0
  const cells = buildCalendarMonth(2026, 11);
  assert.equal(cells.length, 42);
  assert.equal(cells[0].iso, '2026-11-30');
  assert.equal(cells[0].inMonth, false);
  assert.equal(cells[1].iso, '2026-12-01');
  assert.equal(cells[1].inMonth, true);
  assert.equal(cells.filter(cell => cell.inMonth).length, 31);
});

test('parseTimeParts validates HH:mm and HH:mm:ss', () => {
  assert.deepEqual(parseTimeParts('8:05'), { hour: '08', minute: '05' });
  assert.deepEqual(parseTimeParts('23:59:00'), { hour: '23', minute: '59' });
  assert.equal(parseTimeParts('24:00'), null);
  assert.equal(parseTimeParts('12:60'), null);
});

test('task templates and schedule presets produce valid DD/MM/YYYY values', () => {
  // 2026-12-14 is Monday -> Sunday is 2026-12-20
  assert.equal(weekendIso('2026-12-14'), '2026-12-20');
  const templates = buildTaskTemplates('2026-12-14');
  assert.equal(templates.length, 4);
  assert.equal(templates[0].dueDate, '14/12/2026');
  assert.equal(templates[0].dueTime, '21:00');
  assert.equal(templates[2].dueDate, '20/12/2026');

  const schedulePresets = buildScheduleDatePresets('2026-12-14', '2026-12-14');
  assert.equal(schedulePresets.find(item => item.label === '+4 tuần')?.iso, '2027-01-11');
});

test('all minutes are selectable and invalid seconds are rejected', () => {
  assert.deepEqual(PICKER_MINUTES, Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')));
  assert.equal(parseTimeParts('08:05:99'), null);
  assert.equal(normalizeClock('8:37'), '08:37:00');
  assert.equal(normalizeClock('8:37:56'), '08:37:56');
  assert.equal(normalizeClock('8:37:60'), undefined);
});

test('deadline warning uses local date and time including Sunday and midnight', () => {
  const zone = 'Asia/Ho_Chi_Minh';
  const sunday = new Date('2026-12-20T14:01:00Z');
  const templates = buildTaskTemplates('2026-12-20');
  assert.deepEqual(templates.map(t => deadlinePassed(t.dueDate, t.dueTime, sunday, zone)), [true, false, true, false]);
  assert.equal(deadlinePassed('20/12/2026', '21:01', sunday, zone), false);
  assert.equal(deadlinePassed('2026-12-20', '', new Date('2026-12-20T17:00:00Z'), zone), true);
  assert.equal(deadlinePassed('20/12/2026', '23:81', sunday, zone), false);
});
