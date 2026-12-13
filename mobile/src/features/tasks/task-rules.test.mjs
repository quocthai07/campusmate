import assert from 'node:assert/strict';
import test from 'node:test';
import { formValues, dueLabel, groupTasks, parseTaskForm, priorityTasks, shownProgress, taskProblem } from './task-rules.ts';

const base = { description: null, priority: 'Medium', subjectId: null, plannedDate: null, dueDate: null, dueTime: null, progressPercent: 0, status: 'NotStarted', isOverdue: false, completedAt: null, createdAt: '2026-12-01T00:00:00Z' };
const task = (id, extra) => ({ ...base, id, title: id, ...extra });
const today = '2026-12-12';

test('groups follow the day rule and keep server overdue and status', () => {
  const groups = groupTasks([
    task('late', { dueDate: '2026-12-10', isOverdue: true, status: 'InProgress', progressPercent: 50 }),
    task('planned-today', { plannedDate: today, dueDate: '2026-12-20' }),
    task('due-today', { dueDate: today }),
    task('carried', { plannedDate: '2026-12-11', dueDate: '2026-12-30' }),
    task('soon', { plannedDate: '2026-12-19' }),
    task('later', { dueDate: '2026-12-25' }),
    task('free', {}),
    task('done', { dueDate: '2026-12-01', status: 'Completed', progressPercent: 40 }),
  ], today);
  assert.deepEqual(groups.map(group => [group.title, group.tasks.map(item => item.id)]), [
    ['Quá hạn', ['late']],
    ['Hôm nay', ['planned-today', 'due-today', 'carried']],
    ['7 ngày tới', ['soon']],
    ['Sau đó', ['later']],
    ['Chưa xếp ngày', ['free']],
    ['Đã hoàn thành', ['done']],
  ]);
  assert.equal(shownProgress(groups[5].tasks[0]), 100);
  assert.deepEqual(priorityTasks(groups.flatMap(group => group.tasks), today).map(item => item.id), ['late', 'planned-today', 'due-today']);
});

test('due label defaults to 23:59 and names today and tomorrow', () => {
  assert.equal(dueLabel({ dueDate: today, dueTime: '18:00:00' }, today), 'Hạn hôm nay · 18:00');
  assert.equal(dueLabel({ dueDate: '2026-12-13', dueTime: null }, today), 'Hạn ngày mai · 23:59');
  assert.equal(dueLabel({ dueDate: '2026-12-24', dueTime: null }, today), 'Hạn 24/12 · 23:59');
  assert.equal(dueLabel({ dueDate: null, dueTime: null }, today), 'Chưa có hạn chót');
});

test('form keeps dates independent, needs a due date for a time and warns on late plans', () => {
  const values = { title: '  Báo cáo  ', description: '', priority: 'High', subjectId: null, plannedDate: '20/12/2026', dueDate: '15/12/2026', dueTime: '9:30' };
  const ok = parseTaskForm(values);
  assert.deepEqual(ok.input, { title: 'Báo cáo', description: null, priority: 'High', subjectId: null, plannedDate: '2026-12-20', dueDate: '2026-12-15', dueTime: '09:30:00' });
  assert.match(ok.warning, /sau hạn chót/);
  assert.equal(parseTaskForm({ ...values, dueDate: '' }).errors.dueTime, 'Có giờ hạn chót thì cần chọn ngày hạn chót.');
  assert.equal(parseTaskForm({ ...values, title: ' ' }).errors.title, 'Vui lòng nhập tiêu đề công việc.');
  assert.ok(parseTaskForm({ ...values, plannedDate: '31/02/2026' }).errors.plannedDate);
  assert.ok(parseTaskForm({ ...values, dueTime: '24:00' }).errors.dueTime);
  assert.deepEqual(parseTaskForm({ ...values, plannedDate: '', dueDate: '', dueTime: '' }).input?.plannedDate, null);
});

test('server problems become Vietnamese messages', () => {
  assert.equal(taskProblem({ code: 'due_time_requires_due_date' }).message, 'Có giờ hạn chót thì cần chọn ngày hạn chót.');
  assert.deepEqual(taskProblem({ code: 'validation_failed', errors: { title: ['too_long'] } }).fields, { title: ['Tiêu đề tối đa 200 ký tự.'] });
  assert.equal(taskProblem({ code: 'validation_failed', errors: { progressPercent: ['invalid_value'] } }).message, 'Tiến độ phải từ 0 đến 100%, mỗi nấc 10%.');
  assert.equal(taskProblem(null).message, undefined);
});

test('task entry, picker and edits use the same calendar and preserve seconds', () => {
  const fields = { ...formValues(), title: 'Ôn tiếng Việt', plannedDate: '2026-12-14', dueDate: '15/12/2026', dueTime: '8:37:15' };
  const result = parseTaskForm(fields);
  assert.deepEqual(result.errors, {});
  assert.equal(result.input.plannedDate, '2026-12-14');
  assert.equal(result.input.dueDate, '2026-12-15');
  assert.equal(result.input.dueTime, '08:37:15');
  assert.equal(formValues(result.input).dueTime, '08:37:15');
  assert.ok(parseTaskForm({ ...fields, dueTime: '08:37:99' }).errors.dueTime);
});
