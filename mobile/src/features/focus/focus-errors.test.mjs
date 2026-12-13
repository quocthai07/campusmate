import assert from 'node:assert/strict';
import test from 'node:test';
import { focusProblem } from './focus-errors.ts';

test('field codes become Focus-specific Vietnamese messages per field', () => {
  const problem = focusProblem({ code: 'validation_failed', errors: { focusMinutes: ['out_of_range'], endedAt: ['too_short'], name: ['required'] } });
  assert.deepEqual(problem.fields, {
    focusMinutes: ['Nhập thời lượng từ 5 đến 120 phút.'],
    endedAt: ['Phiên chưa chạy hết thời lượng nên không được tính điểm.'],
    name: ['Vui lòng nhập tên phần thưởng.'],
  });
  assert.match(problem.message, /^Nhập thời lượng từ 5 đến 120 phút\./);
});

test('business codes win over field text and never show the password message', () => {
  assert.equal(focusProblem({ code: 'not_enough_points' }).message, 'Chưa đủ điểm để tự thưởng mốc này.');
  assert.equal(focusProblem({ code: 'reward_already_claimed' }).message, 'Mốc đã tự thưởng nên không đổi được số điểm cần đạt.');
  assert.doesNotMatch(focusProblem({ errors: { endedAt: ['too_short'] } }).message, /Mật khẩu/);
});

test('readable messages from older servers and unknown problems pass through unchanged', () => {
  const text = 'Chưa đủ điểm để tự thưởng, còn thiếu 24 điểm.';
  assert.deepEqual(focusProblem({ errors: { requiredPoints: [text] } }).fields, { requiredPoints: [text] });
  assert.equal(focusProblem(null).message, undefined);
  assert.equal(focusProblem({ code: 'something_else' }).message, undefined);
});
