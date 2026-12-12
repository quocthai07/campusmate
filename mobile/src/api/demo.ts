// Explicit, read-only design fixtures. Never returned by a live API or saved.
import type { FocusBundle } from './focus';
import type { Subject, Schedule } from './subjects/catalog';
import type { ClassSession } from './subjects/timetable';
import tokens from '@/theme/tokens.json';
export const DEMO_DATE = '2026-12-10';
export const demoSubjects: Subject[] = [
  { id: 'mobile', name: 'Phát triển ứng dụng di động', color: tokens.subjects.mobile.color, code: 'IT402', credits: 3, lecturer: 'Nguyễn Minh Anh', scheduleCount: 1 },
  { id: 'database', name: 'Cơ sở dữ liệu', color: tokens.subjects.database.color, code: 'IT305', credits: 3, lecturer: 'Trần Quốc Huy', scheduleCount: 1 },
  { id: 'software', name: 'Công nghệ phần mềm', color: tokens.subjects.software.color, code: 'IT410', credits: 3, lecturer: null, scheduleCount: 0 },
  { id: 'english', name: 'Tiếng Anh chuyên ngành', color: tokens.subjects.english.color, code: 'EN302', credits: 2, lecturer: null, scheduleCount: 0 },
];
export const demoSessions: ClassSession[] = [
  { scheduleId: 's1', subjectId: 'mobile', subjectName: demoSubjects[0].name, subjectColor: demoSubjects[0].color, date: DEMO_DATE, startsAt: '09:00:00', endsAt: '11:30:00', room: 'D301' },
  { scheduleId: 's2', subjectId: 'database', subjectName: demoSubjects[1].name, subjectColor: demoSubjects[1].color, date: DEMO_DATE, startsAt: '13:30:00', endsAt: '15:30:00', room: 'C204' },
];
export const demoSchedules: Schedule[] = demoSessions.map(session => ({ id: session.scheduleId, subjectId: session.subjectId, weekday: 'Thursday', startsOn: '2026-09-01', endsOn: '2026-12-31', startsAt: session.startsAt, endsAt: session.endsAt, room: session.room, mode: 'inPerson' }));
export const demoSubjectProgress: Record<string, { percent: number; label: string }> = {
  mobile: { percent: 40, label: '2/5 bài tập hoàn thành' }, database: { percent: 33, label: '1/3 bài tập hoàn thành' }, english: { percent: 75, label: '3/4 bài tập hoàn thành' },
};
export type TaskPreview = { id: string; title: string; subject: string; status: 'Chưa làm' | 'Đang làm' | 'Hoàn thành'; progress: number; overdue: boolean; dueLabel: string; plannedDate: string; dueDate: string; dueTime: string; priority: 'Thấp' | 'Trung bình' | 'Cao' };
export const demoTasks: TaskPreview[] = [
  { id: 'sql', title: 'Nộp báo cáo SQL', subject: 'Cơ sở dữ liệu', status: 'Đang làm', progress: 50, overdue: true, dueLabel: '09/12 · 23:59', plannedDate: '2026-12-09', dueDate: '2026-12-09', dueTime: '23:59', priority: 'Cao' },
  { id: 'ui', title: 'Hoàn thiện giao diện CampusMate', subject: 'Ứng dụng di động', status: 'Đang làm', progress: 60, overdue: false, dueLabel: 'Hạn 12/12 · 23:59', plannedDate: DEMO_DATE, dueDate: '2026-12-12', dueTime: '23:59', priority: 'Cao' },
  { id: 'study', title: 'Ôn tập chương 4', subject: 'Cơ sở dữ liệu', status: 'Chưa làm', progress: 0, overdue: false, dueLabel: 'Hạn hôm nay · 18:00', plannedDate: DEMO_DATE, dueDate: DEMO_DATE, dueTime: '18:00', priority: 'Trung bình' },
];
export const demoFocus: FocusBundle = {
  settings: { focusMinutes: 25, pointsPerSession: 5 }, points: { totalPoints: 50, nextReward: { id: 'film', name: 'Một buổi xem phim', requiredPoints: 100, status: 'Locked', missingPoints: 50, claimedAt: null } },
  sessions: [], rewards: [
    { id: 'coffee', name: 'Một ly cà phê', requiredPoints: 50, status: 'Unlocked', missingPoints: 0, claimedAt: null },
    { id: 'film', name: 'Một buổi xem phim', requiredPoints: 100, status: 'Locked', missingPoints: 50, claimedAt: null },
  ],
};
