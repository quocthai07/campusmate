import assert from 'node:assert/strict';
import test from 'node:test';
import { buildWeekScale, currentLinePosition, placeOverlappingSessions, timeToMinutes, yAt } from './weekGridLayout.ts';

test('hourly scale maps time by duration and includes early and late classes', () => {
  const rows = buildWeekScale('hours', [{ startsAt: '05:40:00', endsAt: '19:10:00' }]);
  assert.equal(rows[0].start, 300);
  assert.equal(rows.at(-1).end, 1200);
  assert.equal(yAt(rows, 390) - yAt(rows, 360), (yAt(rows, 420) - yAt(rows, 360)) / 2);
});

test('period scale follows the reference, including the long lunch break and period 12', () => {
  const rows = buildWeekScale('periods', []);
  const periods = rows.filter(row => row.kind === 'period');
  assert.deepEqual(periods.map(row => [row.start, row.end]), [
    [390, 440], [440, 490], [490, 540], [550, 600], [600, 650], [650, 700],
    [750, 800], [800, 850], [850, 900], [910, 960], [960, 1010], [1010, 1060],
    [1070, 1120], [1120, 1170], [1190, 1240],
  ]);
  assert.equal(rows.find(row => row.start === 700).kind, 'break');
  assert(yAt(rows, 725) > yAt(rows, 700));
  assert(yAt(rows, 725) < yAt(rows, 750));
});

test('nonstandard times remain visible in period mode', () => {
  const rows = buildWeekScale('periods', [{ startsAt: '06:00:00', endsAt: '21:25:00' }]);
  assert.equal(rows[0].kind, 'outside');
  assert.equal(rows[0].start, 360);
  assert.equal(rows.at(-1).end, 1285);
  assert(yAt(rows, 455) > yAt(rows, 440));
  assert(yAt(rows, 1285) > yAt(rows, 1240));
});

test('current line is positioned on the current date only', () => {
  const rows = buildWeekScale('periods', [], 1087);
  const now = { date: '2026-12-09', minute: 1087 };
  assert.equal(currentLinePosition(rows, '2026-12-08', now), undefined);
  assert.equal(currentLinePosition(rows, '2026-12-09', now), yAt(rows, 1087));
  assert.equal(currentLinePosition(rows, '2026-12-09', { ...now, minute: -1 }), undefined);
});

test('overlapping classes get separate lanes but adjacent classes do not', () => {
  const slots = [
    { id: 'adjacent', startsAt: '10:00:00', endsAt: '11:00:00' },
    { id: 'first', startsAt: '08:00:00', endsAt: '09:30:00' },
    { id: 'second', startsAt: '09:00:00', endsAt: '10:00:00' },
  ];
  assert.deepEqual(placeOverlappingSessions(slots).map(({ session, lane, lanes }) => [session.id, lane, lanes]), [
    ['first', 0, 2], ['second', 1, 2], ['adjacent', 0, 1],
  ]);
  assert.equal(timeToMinutes('09:10:30'), 550.5);
});
