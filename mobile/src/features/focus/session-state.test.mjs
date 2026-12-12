import assert from 'node:assert/strict';
import test from 'node:test';
import { completedFocusPayload, focusClock, pauseFocusTimer, remainingFocusMs, resumeFocusTimer, startFocusTimer } from './session-state.ts';

test('returning from the background uses elapsed wall time and never records an unfinished session', () => {
  const startedAt = Date.parse('2026-12-11T02:00:00Z');
  const timer = startFocusTimer('stable-id', 25, 5, startedAt);
  assert.equal(remainingFocusMs(timer, startedAt + 24 * 60_000), 60_000);
  assert.equal(completedFocusPayload(timer, startedAt + 24 * 60_000), undefined);
  assert.deepEqual(completedFocusPayload(timer, startedAt + 26 * 60_000), {
    id: 'stable-id', minutes: 25, points: 5, startedAt: '2026-12-11T02:00:00.000Z', endedAt: '2026-12-11T02:26:00.000Z',
  });
});

test('paused time does not earn focus time; the original session id and point snapshot survive resume', () => {
  const timer = startFocusTimer('same-id', 5, 7, 0);
  const paused = pauseFocusTimer(timer, 60_000);
  assert.equal(remainingFocusMs(paused, 3_600_000), 240_000);
  assert.equal(completedFocusPayload(paused, 3_600_000), undefined);
  const resumed = resumeFocusTimer(paused, 3_600_000);
  assert.equal(completedFocusPayload(resumed, 3_839_999), undefined);
  const payload = completedFocusPayload(resumed, 3_840_000);
  assert.equal(payload.id, 'same-id');
  assert.equal(payload.points, 7);
  assert.equal(payload.minutes, 5);
  assert.deepEqual(JSON.parse(JSON.stringify(payload)), payload);
});

test('the timer clamps at zero and does not add time when the clock moves backwards', () => {
  const timer = startFocusTimer('id', 5, 5, 10_000);
  assert.equal(remainingFocusMs(timer, 0), 300_000);
  assert.equal(focusClock(remainingFocusMs(timer, 99_999_999)), '00:00');
  assert.equal(focusClock(60_001), '01:01');
  assert.equal(focusClock(25 * 60_000), '25:00');
});
