import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';

import type {
  Schedule, ScheduleInput, Subject, SubjectCatalogClient, SubjectDeletionImpact, SubjectInput,
} from '@/api/subjects/catalog';

import { dayOfWeekForDate, displayDate, initialScheduleDates, normalizeScheduleDate, shiftDate } from './scheduleInput';
import { lastSchoolPeriod, schoolPeriodRange, schoolPeriodSelection } from './weekGridLayout';

type Page =
  | { kind: 'subjects' }
  | { kind: 'subjectForm'; subject?: Subject }
  | { kind: 'schedules'; subject: Subject }
  | { kind: 'scheduleForm'; subject: Subject; schedule?: Schedule; draft?: Schedule };

const weekdays = [
  ['Monday', 'Thứ Hai'], ['Tuesday', 'Thứ Ba'], ['Wednesday', 'Thứ Tư'],
  ['Thursday', 'Thứ Năm'], ['Friday', 'Thứ Sáu'], ['Saturday', 'Thứ Bảy'], ['Sunday', 'Chủ nhật'],
] as const;
const colors = ['#2156BE', '#087E72', '#8A4CB0', '#A34D1D', '#AA355C'];

export default function SubjectCatalogScreen({ client, onTimetableChanged, timeZone }: {
  client: SubjectCatalogClient; onTimetableChanged?: () => void; timeZone?: string;
}) {
  const [page, setPage] = useState<Page>({ kind: 'subjects' });

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {page.kind === 'subjects' && (
        <SubjectList client={client} changed={onTimetableChanged} open={subject => setPage({ kind: 'schedules', subject })}
          edit={subject => setPage({ kind: 'subjectForm', subject })} />
      )}
      {page.kind === 'subjectForm' && (
        <SubjectEditor subject={page.subject} client={client} cancel={() => setPage({ kind: 'subjects' })}
          saved={subject => {
            setPage({ kind: 'schedules', subject });
            onTimetableChanged?.();
          }} />
      )}
      {page.kind === 'schedules' && (
        <ScheduleList client={client} changed={onTimetableChanged} subject={page.subject} back={() => setPage({ kind: 'subjects' })}
          edit={schedule => setPage({ kind: 'scheduleForm', subject: page.subject, schedule })}
          duplicate={draft => setPage({ kind: 'scheduleForm', subject: page.subject, draft })}
          editSubject={() => setPage({ kind: 'subjectForm', subject: page.subject })} />
      )}
      {page.kind === 'scheduleForm' && (
        <ScheduleEditor client={client} subject={page.subject} schedule={page.schedule} draft={page.draft} changed={onTimetableChanged}
          timeZone={timeZone} close={() => setPage({ kind: 'schedules', subject: page.subject })} />
      )}
    </ScrollView>
  );
}

function useList<T>(load: (signal: AbortSignal) => Promise<T[]>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ attempt: number; items?: T[]; error?: string }>();
  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      items => { if (!controller.signal.aborted) setResult({ attempt, items }); },
      error => { if (!controller.signal.aborted) setResult({ attempt, error: errorText(error) }); },
    );
    return () => controller.abort();
  }, [attempt, load]));
  return { result: result?.attempt === attempt ? result : undefined, refresh: () => setAttempt(value => value + 1) };
}

function useAction() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(action: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  return { run, busy, error, setError };
}

function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Không thực hiện được. Vui lòng thử lại.';
}

function SubjectList({ client, open, edit, changed }: {
  client: SubjectCatalogClient; open: (subject: Subject) => void; edit: (subject?: Subject) => void; changed?: () => void;
}) {
  const list = useList(client.listSubjects);
  const action = useAction();
  const [pendingDeletion, setPendingDeletion] = useState<{ subject: Subject; impact: SubjectDeletionImpact }>();

  function previewDeletion(subject: Subject) {
    void action.run(async () => {
      const impact = await client.getSubjectDeletionImpact(subject.id);
      setPendingDeletion({ subject, impact });
    });
  }

  function dismissDeletion() {
    setPendingDeletion(undefined);
  }

  function deleteSubject(id: string) {
    dismissDeletion();
    void action.run(async () => {
      await client.deleteSubject(id);
      list.refresh();
      changed?.();
    });
  }

  return (
    <>
      <Title>Môn học</Title>
      <Action title="Thêm môn học" primary onPress={() => edit()} />
      <ErrorMessage text={action.error} />
      <ListStatus result={list.result} empty="Chưa có môn học. Chọn Thêm môn học để bắt đầu." retry={list.refresh} />
      {list.result?.items?.map(subject => (
        <View key={subject.id} style={[styles.card, { borderLeftColor: subject.color }]}>
          <Text style={styles.cardTitle}>{subject.name}</Text>
          <Text style={styles.secondary}>
            {[subject.code, subject.credits === null ? null : subject.credits + ' tín chỉ', subject.lecturer,
              subject.scheduleCount + ' lịch học'].filter(Boolean).join('  ·  ')}
          </Text>
          <View style={styles.row}>
            <Action title="Lịch học" label={'Lịch học ' + subject.name} onPress={() => open(subject)} />
            <Action title="Sửa môn" label={'Sửa môn ' + subject.name} onPress={() => edit(subject)} />
            <Action title="Xóa môn" label={'Xóa môn ' + subject.name} danger disabled={action.busy} onPress={() => previewDeletion(subject)} />
          </View>
        </View>
      ))}
      {pendingDeletion && (
        <Modal transparent animationType="fade" onRequestClose={dismissDeletion}>
          <View style={styles.modalOverlay}>
            <ScrollView style={styles.modalCard} contentContainerStyle={styles.modalContent} accessibilityViewIsModal>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Xóa môn học?</Text>
              <Text style={styles.secondary}>Môn {pendingDeletion.subject.name} sẽ bị xóa cùng các mục sau.</Text>
              <View style={styles.field}>
                <Text style={styles.label}>{pendingDeletion.impact.scheduleCount} lịch lặp</Text>
                <Text style={styles.label}>{pendingDeletion.impact.taskCount} bài tập</Text>
                <Text style={styles.label}>{pendingDeletion.impact.noteCount} ghi chú</Text>
                <Text style={styles.label}>{pendingDeletion.impact.documentCount} tài liệu</Text>
              </View>
              <View style={styles.row}>
                <Action title="Hủy" onPress={dismissDeletion} />
                <Action title="Xóa môn" danger onPress={() => deleteSubject(pendingDeletion.subject.id)} />
              </View>
            </ScrollView>
          </View>
        </Modal>
      )}
    </>
  );
}

function ScheduleList({ client, subject, back, edit, duplicate, editSubject, changed }: {
  client: SubjectCatalogClient; subject: Subject; back: () => void;
  edit: (schedule?: Schedule) => void; duplicate: (schedule: Schedule) => void; editSubject: () => void; changed?: () => void;
}) {
  const load = useCallback((signal: AbortSignal) => client.listSchedules(subject.id, signal), [client, subject.id]);
  const list = useList(load);
  const action = useAction();

  function confirmDelete(schedule: Schedule) {
    Alert.alert('Xóa lịch học?',
      weekdayLabel(schedule.weekday) + ' · ' + compactTime(schedule.startsAt) + ' – ' + compactTime(schedule.endsAt)
      + '\n' + displayDate(schedule.startsOn) + ' đến ' + displayDate(schedule.endsOn)
      + '\nCác buổi của lịch này sẽ biến mất khỏi thời khóa biểu.', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa lịch', style: 'destructive', onPress: () => void action.run(async () => {
        await client.deleteSchedule(schedule.id);
        list.refresh();
        changed?.();
      }) },
    ]);
  }

  return (
    <>
      <Action title="Tất cả môn học" onPress={back} />
      <Title>{subject.name}</Title>
      <View style={styles.row}>
        <Action title="Thêm lịch lặp" primary onPress={() => edit()} />
        <Action title="Sửa môn" onPress={editSubject} />
      </View>
      <ErrorMessage text={action.error} />
      <ListStatus result={list.result} empty="Môn này chưa có lịch lặp." retry={list.refresh} />
      {list.result?.items?.map(schedule => {
        const day = weekdayLabel(schedule.weekday);
        const time = compactTime(schedule.startsAt) + ' – ' + compactTime(schedule.endsAt);
        return (
          <View key={schedule.id} style={[styles.card, { borderLeftColor: subject.color }]}>
            <Text style={styles.cardTitle}>{day} · {time}</Text>
            <Text style={styles.secondary}>{displayDate(schedule.startsOn)} đến {displayDate(schedule.endsOn)}</Text>
            <Text style={styles.secondary}>{isVleRoom(schedule.room) ? 'VLE · Ẩn mặc định' : (schedule.mode === 'online' ? 'Trực tuyến' : 'Trực tiếp') + (schedule.room ? ' · ' + schedule.room : '')}</Text>
            <View style={styles.row}>
              <Action title="Sửa lịch" label={'Sửa lịch ' + day + ' ' + time} onPress={() => edit(schedule)} />
              <Action title="Nhân bản" label={'Nhân bản lịch ' + day + ' ' + time} onPress={() => duplicate(schedule)} />
              <Action title="Xóa lịch" label={'Xóa lịch ' + day + ' ' + time} danger disabled={action.busy} onPress={() => confirmDelete(schedule)} />
            </View>
          </View>
        );
      })}
    </>
  );
}

function SubjectEditor({ subject, client, cancel, saved }: {
  subject?: Subject; client: SubjectCatalogClient; cancel: () => void; saved: (subject: Subject) => void;
}) {
  const [name, setName] = useState(subject?.name ?? '');
  const [color, setColor] = useState(subject?.color ?? colors[0]);
  const [code, setCode] = useState(subject?.code ?? '');
  const [credits, setCredits] = useState(subject?.credits?.toString() ?? '');
  const [lecturer, setLecturer] = useState(subject?.lecturer ?? '');
  const action = useAction();

  function save() {
    if (!name.trim()) { action.setError('Nhập tên môn học.'); return; }
    if (credits.trim() && (!/^\d+$/.test(credits.trim()) || Number(credits) <= 0 || Number(credits) > 2147483647)) {
      action.setError('Số tín chỉ phải là số nguyên lớn hơn 0.'); return;
    }
    const input: SubjectInput = {
      name, color, code: code.trim() || null, credits: credits.trim() ? Number(credits) : null,
      lecturer: lecturer.trim() || null,
    };
    void action.run(async () => saved(await client.saveSubject(input, subject?.id)));
  }

  return (
    <>
      <Title>{subject ? 'Sửa môn học' : 'Thêm môn học'}</Title>
      <Field label="Tên môn" value={name} change={setName} maxLength={100} />
      <Field label="Mã môn" value={code} change={setCode} maxLength={20} />
      <Field label="Số tín chỉ" value={credits} change={setCredits} numeric />
      <Field label="Giảng viên" value={lecturer} change={setLecturer} maxLength={100} />
      <Field label="Màu môn" value={color} change={setColor} placeholder="#RRGGBB" maxLength={7} />
      <View style={styles.row}>
        {colors.map(value => (
          <Pressable key={value} accessibilityRole="button" accessibilityLabel={'Chọn màu ' + value}
            accessibilityState={{ selected: value === color }} onPress={() => setColor(value)}
            style={[styles.swatch, { backgroundColor: value }, color === value && styles.swatchSelected]} />
        ))}
      </View>
      <ErrorMessage text={action.error} />
      <View style={styles.row}>
        <Action title={action.busy ? 'Đang lưu…' : 'Lưu môn'} primary disabled={action.busy} onPress={save} />
        <Action title="Hủy" disabled={action.busy} onPress={cancel} />
      </View>
    </>
  );
}

function ScheduleEditor({ client, subject, schedule, draft, close, changed, timeZone }: {
  client: SubjectCatalogClient; subject: Subject; schedule?: Schedule; draft?: Schedule;
  close: () => void; changed?: () => void; timeZone?: string;
}) {
  const template = schedule ?? draft;
  const [input, setInput] = useState<ScheduleInput>(() => {
    if (template) {
      const { weekday, startsOn, endsOn, startsAt, endsAt, room, mode } = template;
      return {
        weekday, startsOn: displayDate(startsOn), endsOn: displayDate(endsOn),
        startsAt: compactTime(startsAt), endsAt: compactTime(endsAt), room, mode,
      };
    }
    return {
      ...initialScheduleDates(new Date(), timeZone),
      startsAt: '08:00', endsAt: '09:30', room: null, mode: 'inPerson',
    };
  });
  const [once, setOnce] = useState(Boolean(template && template.startsOn === template.endsOn));
  const [entryMode, setEntryMode] = useState<'time' | 'period'>('time');
  const [periods, setPeriods] = useState(() => schoolPeriodSelection(input.startsAt, input.endsAt));
  const [attempted, setAttempted] = useState(false);
  const action = useAction();
  const startsOn = normalizeScheduleDate(input.startsOn);
  const endsOn = once ? startsOn : normalizeScheduleDate(input.endsOn);
  const periodHours = schoolPeriodRange(periods.from, periods.to);
  const hours = entryMode === 'period' ? periodHours : input;
  const weekday = once && startsOn ? dayOfWeekForDate(startsOn) : input.weekday;
  const vle = isVleRoom(input.room);
  const issues = validateScheduleForm(startsOn, endsOn, hours?.startsAt, hours?.endsAt);
  const badPeriods = entryMode === 'period' && !periodHours;

  function field<K extends keyof ScheduleInput>(key: K, value: ScheduleInput[K]) {
    action.setError('');
    setInput(current => ({ ...current, [key]: value }));
  }

  function chooseEntryMode(value: 'time' | 'period') {
    if (value === entryMode) return;
    if (value === 'period') setPeriods(schoolPeriodSelection(input.startsAt, input.endsAt));
    if (value === 'time' && periodHours) setInput(current => ({ ...current, ...periodHours }));
    setEntryMode(value);
  }

  function chooseMode(value: ScheduleInput['mode'] | 'vle') {
    action.setError('');
    setInput(current => ({
      ...current,
      mode: value === 'vle' ? 'online' : value,
      room: value === 'vle' ? 'VLE' : isVleRoom(current.room) ? null : current.room,
    }));
  }

  function save() {
    setAttempted(true);
    if (!startsOn || !endsOn || !hours || Object.keys(issues).length) return;

    const data: ScheduleInput = {
      weekday, startsOn, endsOn, room: input.room?.trim() || null, mode: input.mode,
      startsAt: apiTime(hours.startsAt), endsAt: apiTime(hours.endsAt),
    };
    void action.run(async () => { await client.saveSchedule(subject.id, data, schedule?.id); close(); changed?.(); });
  }

  return (
    <>
      <Title>{schedule ? 'Sửa lịch lặp' : draft ? 'Nhân bản lịch' : 'Thêm lịch lặp'}</Title>
      <View style={[styles.scheduleContext, { borderLeftColor: subject.color }]}>
        <Text style={styles.cardTitle}>{subject.name}</Text>
        <Text style={styles.secondary}>
          {once ? 'Học một buổi' + (startsOn ? ' · ' + weekdayLabel(weekday) : '') :
            'Lặp mỗi ' + weekdayLabel(weekday).toLocaleLowerCase('vi-VN')}
        </Text>
      </View>

      <View style={styles.formSection}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Thứ và ngày áp dụng</Text>
        <View style={styles.row}>
          <Action title="Lặp hằng tuần" selected={!once} onPress={() => setOnce(false)} />
          <Action title="Một buổi" selected={once} onPress={() => setOnce(true)} />
        </View>
        {!once && <View style={styles.row}>
          {weekdays.map(([value, label], index) => (
            <Action key={value} title={index === 6 ? 'CN' : 'T' + (index + 2)}
              label={label} selected={input.weekday === value} onPress={() => field('weekday', value)} />
          ))}
        </View>}
        <View style={styles.row}>
          <Field label={once ? 'Ngày học' : 'Từ ngày'} value={input.startsOn} change={value => field('startsOn', value)}
            placeholder="DD/MM/YYYY" maxLength={10} paired error={attempted ? issues.startsOn : undefined} />
          {!once && <Field label="Đến ngày" value={input.endsOn} change={value => field('endsOn', value)}
            placeholder="DD/MM/YYYY" maxLength={10} paired error={attempted ? issues.endsOn : undefined} />}
        </View>
        {!once && <View style={styles.row}>
          <Action title="4 tuần từ ngày bắt đầu" disabled={!startsOn || startsOn > '9999-12-03'}
            onPress={() => { if (startsOn) field('endsOn', displayDate(shiftDate(startsOn, 28))); }} />
        </View>}
      </View>

      <View style={styles.formSection}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Giờ và nơi học</Text>
        <View style={styles.row}>
          <Action title="Theo giờ" selected={entryMode === 'time'} onPress={() => chooseEntryMode('time')} />
          <Action title="Theo tiết" selected={entryMode === 'period'} onPress={() => chooseEntryMode('period')} />
        </View>
        {entryMode === 'period' ? <>
          <View style={styles.row}>
            <Field label="Tiết bắt đầu" value={periods.from} change={from => setPeriods(current => ({ ...current, from }))}
              placeholder={'1–' + lastSchoolPeriod} maxLength={2} paired numeric />
            <Field label="Tiết kết thúc" value={periods.to} change={to => setPeriods(current => ({ ...current, to }))}
              placeholder={'1–' + lastSchoolPeriod} maxLength={2} paired numeric />
          </View>
          {periodHours && <Text accessibilityLiveRegion="polite" style={styles.secondary}>{periodHours.startsAt} – {periodHours.endsAt}</Text>}
          {attempted && badPeriods && <ErrorMessage text={'Nhập tiết từ 1 đến ' + lastSchoolPeriod + '; tiết cuối phải bằng hoặc sau tiết đầu.'} />}
        </> : <View style={styles.row}>
          <Field label="Giờ bắt đầu" value={input.startsAt} change={value => field('startsAt', value)}
            placeholder="HH:mm" maxLength={8} paired error={attempted ? issues.startsAt : undefined} />
          <Field label="Giờ kết thúc" value={input.endsAt} change={value => field('endsAt', value)}
            placeholder="HH:mm" maxLength={8} paired error={attempted ? issues.endsAt : undefined} />
        </View>}
        <Text style={styles.label}>Hình thức học</Text>
        <View style={styles.row}>
          <Action title="Trực tiếp" selected={!vle && input.mode === 'inPerson'} onPress={() => chooseMode('inPerson')} />
          <Action title="Trực tuyến" selected={!vle && input.mode === 'online'} onPress={() => chooseMode('online')} />
          <Action title="VLE linh động" selected={vle} onPress={() => chooseMode('vle')} />
        </View>
        {vle ? <Text style={styles.secondary}>VLE được lưu trong môn học và ẩn mặc định trên thời khóa biểu.</Text> :
          <Field label="Phòng hoặc địa điểm" value={input.room ?? ''} change={value => field('room', value)}
            placeholder={input.mode === 'online' ? 'Ví dụ: Google Meet' : 'Ví dụ: I.202 · ADV'}
            maxLength={50} />}
      </View>

      <ErrorMessage text={action.error} />
      <View style={styles.row}>
        <Action title={action.busy ? 'Đang lưu…' : 'Lưu lịch'} primary disabled={action.busy} onPress={save} />
        <Action title="Hủy" disabled={action.busy} onPress={close} />
      </View>
    </>
  );
}

function isVleRoom(room: string | null) {
  return room?.trim().toUpperCase() === 'VLE';
}

function weekdayLabel(weekday: string) {
  return weekdays.find(([value]) => value === weekday)?.[1] ?? weekday;
}

function compactTime(value: string) {
  return value.endsWith(':00') ? value.slice(0, 5) : value;
}

function apiTime(value: string) {
  return value.length === 5 ? value + ':00' : value;
}

function validateScheduleForm(startsOn: string | undefined, endsOn: string | undefined,
  startsAt: string | undefined, endsAt: string | undefined) {
  const issues: Partial<Record<'startsOn' | 'endsOn' | 'startsAt' | 'endsAt', string>> = {};
  const time = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;

  if (!startsOn) issues.startsOn = 'Nhập ngày hợp lệ theo DD/MM/YYYY.';
  if (!endsOn) issues.endsOn = 'Nhập ngày hợp lệ theo DD/MM/YYYY.';
  else if (startsOn && endsOn < startsOn) issues.endsOn = 'Phải bằng hoặc sau ngày bắt đầu.';

  if (!startsAt || !time.test(startsAt)) issues.startsAt = 'Nhập giờ hợp lệ theo HH:mm.';
  if (!endsAt || !time.test(endsAt)) issues.endsAt = 'Nhập giờ hợp lệ theo HH:mm.';
  else if (startsAt && !issues.startsAt && apiTime(endsAt) <= apiTime(startsAt)) issues.endsAt = 'Phải sau giờ bắt đầu.';
  return issues;
}

function ListStatus({ result, empty, retry }: {
  result?: { items?: unknown[]; error?: string }; empty: string; retry: () => void;
}) {
  if (!result) return <ActivityIndicator accessibilityLabel="Đang tải" />;
  if (result.error) return <><ErrorMessage text={result.error} /><Action title="Thử lại" onPress={retry} /></>;
  return result.items?.length === 0 ? <Text style={styles.secondary}>{empty}</Text> : null;
}

function Title({ children }: { children: string }) {
  return <Text accessibilityRole="header" style={styles.title}>{children}</Text>;
}

function ErrorMessage({ text }: { text: string }) {
  return text ? <Text accessibilityLiveRegion="polite" style={styles.error}>{text}</Text> : null;
}

function Field({ label, value, change, numeric, placeholder, maxLength, paired, error }: {
  label: string; value: string; change: (value: string) => void; numeric?: boolean; placeholder?: string; maxLength?: number; paired?: boolean; error?: string;
}) {
  return (
    <View style={[styles.field, paired && styles.pairedField]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput accessibilityLabel={label} value={value} onChangeText={change} placeholder={placeholder}
        placeholderTextColor="#596A84" maxLength={maxLength} keyboardType={numeric ? 'number-pad' : 'default'}
        style={[styles.input, error && styles.invalidInput]} />
      {error ? <ErrorMessage text={error} /> : null}
    </View>
  );
}

function Action({ title, label, onPress, primary, selected, disabled, danger }: {
  title: string; label?: string; onPress: () => void; primary?: boolean; selected?: boolean; disabled?: boolean; danger?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label ?? title} disabled={disabled}
      accessibilityState={{ disabled, selected }} onPress={onPress}
      style={[styles.button, (primary || selected) && styles.primary, danger && styles.danger, disabled && styles.disabled]}>
      <Text style={[styles.buttonText, (primary || selected) && styles.primaryText, danger && styles.error]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F3F6FC' },
  content: { padding: 18, paddingBottom: 32, gap: 12 },
  title: { fontSize: 28, fontWeight: '700', color: '#13264B' },
  card: { gap: 8, padding: 12, borderLeftWidth: 4, borderRadius: 10, backgroundColor: '#FFFFFF' },
  cardTitle: { fontSize: 17, fontWeight: '700', color: '#13264B' },
  secondary: { fontSize: 14, color: '#405478' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#13264B80' },
  modalCard: { flexGrow: 0, width: '100%', maxWidth: 420, maxHeight: '90%', borderRadius: 12, backgroundColor: '#FFFFFF' },
  modalContent: { padding: 18, gap: 12 },
  scheduleContext: { borderLeftWidth: 4, backgroundColor: '#FFFFFF', padding: 12, gap: 4, borderRadius: 10 },
  formSection: { padding: 12, gap: 12, backgroundColor: '#FFFFFF', borderRadius: 10 },
  sectionTitle: { color: '#13264B', fontSize: 17, fontWeight: '700' },
  field: { gap: 5 },
  pairedField: { flex: 1, minWidth: 125 },
  invalidInput: { borderColor: '#982823' },
  label: { color: '#13264B', fontWeight: '600' },
  input: { minHeight: 46, borderWidth: 1, borderColor: '#A8B8D1', backgroundColor: '#FFFFFF', color: '#13264B', paddingHorizontal: 12, borderRadius: 8 },
  button: { minHeight: 46, justifyContent: 'center', alignSelf: 'flex-start', paddingHorizontal: 12, borderRadius: 9, backgroundColor: '#E0E8F7' },
  buttonText: { color: '#18386E', fontWeight: '600' },
  primary: { backgroundColor: '#2156BE' },
  primaryText: { color: '#FFFFFF' },
  danger: { backgroundColor: '#FCE7E7' },
  error: { color: '#982823', fontWeight: '600' },
  disabled: { opacity: 0.6 },
  swatch: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: '#F3F6FC' },
  swatchSelected: { borderColor: '#13264B' },
});
