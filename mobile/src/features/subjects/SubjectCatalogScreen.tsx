import { useFocusEffect } from 'expo-router';
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';

import type {
  Schedule, ScheduleInput, Subject, SubjectCatalogClient, SubjectDeletionImpact, SubjectInput,
} from '@/api/subjects/catalog';
import { Colors, Fonts, Radius, Spacing, SubjectColors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AppModal as Modal, ImeTextInput } from '@/components/ui/app-ui';
import { DateComboField, OptionComboField, TimeComboField } from '@/components/ui/date-time-combo';
import { SCHEDULE_TIME_PRESETS, buildScheduleDatePresets, normalizeClock, todayIsoInZone } from '@/components/ui/date-time-combo-helpers';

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
const ReadOnlyContext = createContext(false);
type AppColors = typeof Colors.light;

export default function SubjectCatalogScreen({ client, onTimetableChanged, timeZone, readOnly = false, openMaterials }: {
  client: SubjectCatalogClient; onTimetableChanged?: () => void; timeZone?: string; readOnly?: boolean; openMaterials?: (subject: Subject) => void;
}) {
  const styles = useStyles();
  const [page, setPage] = useState<Page>({ kind: 'subjects' });

  return (
    <ReadOnlyContext.Provider value={readOnly}>
    <ScrollView style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {page.kind === 'subjects' && (
        <SubjectList client={client} changed={onTimetableChanged} open={subject => setPage({ kind: 'schedules', subject })}
          openMaterials={openMaterials}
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
          openMaterials={openMaterials}
          edit={schedule => setPage({ kind: 'scheduleForm', subject: page.subject, schedule })}
          duplicate={draft => setPage({ kind: 'scheduleForm', subject: page.subject, draft })}
          editSubject={() => setPage({ kind: 'subjectForm', subject: page.subject })} />
      )}
      {page.kind === 'scheduleForm' && (
        <ScheduleEditor client={client} subject={page.subject} schedule={page.schedule} draft={page.draft} changed={onTimetableChanged}
          timeZone={timeZone} close={() => setPage({ kind: 'schedules', subject: page.subject })} />
      )}
    </ScrollView>
    </ReadOnlyContext.Provider>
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

function SubjectList({ client, open, openMaterials, edit, changed }: {
  client: SubjectCatalogClient; open: (subject: Subject) => void; openMaterials?: (subject: Subject) => void; edit: (subject?: Subject) => void; changed?: () => void;
}) {
  const styles = useStyles();
  const theme = useTheme();
  const readOnly = useContext(ReadOnlyContext);
  const list = useList(client.listSubjects);
  const action = useAction();
  const [pendingDeletion, setPendingDeletion] = useState<{ subject: Subject; impact: SubjectDeletionImpact }>();

  function previewDeletion(subject: Subject) {
    if (readOnly) return;
    void action.run(async () => {
      const impact = await client.getSubjectDeletionImpact(subject.id);
      setPendingDeletion({ subject, impact });
    });
  }

  function dismissDeletion() {
    setPendingDeletion(undefined);
  }

  function deleteSubject(id: string) {
    if (readOnly) return;
    dismissDeletion();
    void action.run(async () => {
      await client.deleteSubject(id);
      list.refresh();
      changed?.();
    });
  }

  return (
    <>
      <View style={styles.headingRow}>
        <Title>Môn học</Title>
        <Action title="Thêm môn" label="Thêm môn học" primary mutation onPress={() => edit()} />
      </View>
      <View style={styles.listIntro}>
        <Text style={styles.secondary}>{list.result?.items ? `${list.result.items.length} môn học đang đồng hành cùng bạn.` : 'Một nơi cho các môn học của bạn.'}</Text>
        <Action title="Làm mới" onPress={list.refresh} />
      </View>
      <ErrorMessage text={action.error} />
      <ListStatus result={list.result} empty="Chưa có môn học. Chọn Thêm môn học để bắt đầu." retry={list.refresh} />
      {list.result?.items?.map(subject => (
        <View key={subject.id} style={[styles.card, { borderLeftColor: subject.color }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={'Xem môn ' + subject.name}
            onPress={() => open(subject)} style={({ pressed }) => [styles.subjectSummary, pressed && styles.pressed]}>
            <View style={[styles.subjectMark, { backgroundColor: colorSurface(subject.color, theme.surface) }]}>
              <Text style={[styles.subjectInitial, { color: theme.primary }]}>{subject.name.slice(0, 1).toLocaleUpperCase('vi-VN')}</Text>
            </View>
            <View style={styles.subjectCopy}>
              <Text style={styles.cardTitle}>{subject.name}</Text>
              <Text style={styles.secondary}>{[subject.code, subject.credits === null ? null : subject.credits + ' tín chỉ'].filter(Boolean).join(' · ') || 'Môn học của bạn'}</Text>
            </View>
          </Pressable>
          <Text style={styles.secondary}>
            {[subject.lecturer, subject.scheduleCount + ' lịch học'].filter(Boolean).join(' · ')}
          </Text>
          <Text style={styles.progressUnavailable}>Chưa có dữ liệu tiến độ</Text>
          <View style={styles.row}>
            <Action title="Lịch học" label={'Lịch học ' + subject.name} onPress={() => open(subject)} />
            {openMaterials && <Action title="Tài liệu & Ghi chú" label={'Tài liệu và ghi chú ' + subject.name} onPress={() => openMaterials(subject)} />}
            <Action title="Sửa môn" label={'Sửa môn ' + subject.name} mutation onPress={() => edit(subject)} />
            <Action title="Xóa môn" label={'Xóa môn ' + subject.name} mutation danger disabled={action.busy} onPress={() => previewDeletion(subject)} />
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
                <Action title="Xóa môn" danger mutation onPress={() => deleteSubject(pendingDeletion.subject.id)} />
              </View>
            </ScrollView>
          </View>
        </Modal>
      )}
    </>
  );
}

function ScheduleList({ client, subject, back, openMaterials, edit, duplicate, editSubject, changed }: {
  client: SubjectCatalogClient; subject: Subject; back: () => void; openMaterials?: (subject: Subject) => void;
  edit: (schedule?: Schedule) => void; duplicate: (schedule: Schedule) => void; editSubject: () => void; changed?: () => void;
}) {
  const styles = useStyles();
  const readOnly = useContext(ReadOnlyContext);
  const load = useCallback((signal: AbortSignal) => client.listSchedules(subject.id, signal), [client, subject.id]);
  const list = useList(load);
  const action = useAction();

  function confirmDelete(schedule: Schedule) {
    if (readOnly) return;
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
        <Action title="Thêm lịch lặp" primary mutation onPress={() => edit()} />
        {openMaterials && <Action title="Tài liệu & Ghi chú" onPress={() => openMaterials(subject)} />}
        <Action title="Sửa môn" mutation onPress={editSubject} />
        <Action title="Làm mới" onPress={list.refresh} />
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
              <Action title="Sửa lịch" label={'Sửa lịch ' + day + ' ' + time} mutation onPress={() => edit(schedule)} />
              <Action title="Nhân bản" label={'Nhân bản lịch ' + day + ' ' + time} mutation onPress={() => duplicate(schedule)} />
              <Action title="Xóa lịch" label={'Xóa lịch ' + day + ' ' + time} mutation danger disabled={action.busy} onPress={() => confirmDelete(schedule)} />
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
  const styles = useStyles();
  const readOnly = useContext(ReadOnlyContext);
  const [name, setName] = useState(subject?.name ?? '');
  const [color, setColor] = useState(subject?.color ?? SubjectColors[0]);
  const [code, setCode] = useState(subject?.code ?? '');
  const [credits, setCredits] = useState(subject?.credits?.toString() ?? '');
  const [lecturer, setLecturer] = useState(subject?.lecturer ?? '');
  const action = useAction();

  function save() {
    if (readOnly) return;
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
      <Field label="Tên môn *" value={name} change={setName} maxLength={100} />
      <Field label="Mã môn" value={code} change={setCode} maxLength={20} />
      <Field label="Số tín chỉ" value={credits} change={setCredits} numeric />
      <Field label="Giảng viên" value={lecturer} change={setLecturer} maxLength={100} />
      <Field label="Màu môn" value={color} change={setColor} placeholder="#RRGGBB" maxLength={7} />
      <View style={styles.row}>
        {SubjectColors.map(value => (
          <Pressable key={value} accessibilityRole="button" accessibilityLabel={'Chọn màu ' + value}
            disabled={readOnly} accessibilityState={{ selected: value === color, disabled: readOnly }} onPress={() => setColor(value)}
            style={[styles.swatch, { backgroundColor: value }, color === value && styles.swatchSelected]} />
        ))}
      </View>
      <ErrorMessage text={action.error} />
      <View style={styles.row}>
        <Action title={action.busy ? 'Đang lưu…' : 'Lưu môn'} primary mutation disabled={action.busy} onPress={save} />
        <Action title="Hủy" disabled={action.busy} onPress={cancel} />
      </View>
    </>
  );
}

function ScheduleEditor({ client, subject, schedule, draft, close, changed, timeZone }: {
  client: SubjectCatalogClient; subject: Subject; schedule?: Schedule; draft?: Schedule;
  close: () => void; changed?: () => void; timeZone?: string;
}) {
  const styles = useStyles();
  const readOnly = useContext(ReadOnlyContext);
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
  const todayIso = todayIsoInZone(new Date(), timeZone);
  const startDatePresets = useMemo(() => buildScheduleDatePresets(todayIso), [todayIso]);
  const endDatePresets = useMemo(() => buildScheduleDatePresets(todayIso, startsOn), [todayIso, startsOn]);
  const periodOptions = useMemo(
    () =>
      Array.from({ length: lastSchoolPeriod }, (_, index) => {
        const value = String(index + 1);
        const range = schoolPeriodRange(value, value);
        return {
          value,
          label: `Tiết ${value}`,
          detail: range ? `${range.startsAt} – ${range.endsAt}` : undefined,
        };
      }),
    [],
  );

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
    if (readOnly) return;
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
          <View style={styles.pairedField}>
            <DateComboField
              label={once ? 'Ngày học' : 'Từ ngày'}
              value={input.startsOn}
              onChangeText={value => field('startsOn', value)}
              timeZone={timeZone}
              presets={startDatePresets}
              disabled={readOnly}
              error={attempted ? issues.startsOn : undefined}
            />
          </View>
          {!once && (
            <View style={styles.pairedField}>
              <DateComboField
                label="Đến ngày"
                value={input.endsOn}
                onChangeText={value => field('endsOn', value)}
                timeZone={timeZone}
                presets={endDatePresets}
                disabled={readOnly}
                error={attempted ? issues.endsOn : undefined}
              />
            </View>
          )}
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
            <View style={styles.pairedField}>
              <OptionComboField
                label="Tiết bắt đầu"
                value={periods.from}
                onChangeText={from => setPeriods(current => ({ ...current, from }))}
                options={periodOptions}
                placeholder={'1–' + lastSchoolPeriod}
                maxLength={2}
                numeric
                disabled={readOnly}
              />
            </View>
            <View style={styles.pairedField}>
              <OptionComboField
                label="Tiết kết thúc"
                value={periods.to}
                onChangeText={to => setPeriods(current => ({ ...current, to }))}
                options={periodOptions}
                placeholder={'1–' + lastSchoolPeriod}
                maxLength={2}
                numeric
                disabled={readOnly}
              />
            </View>
          </View>
          {periodHours && <Text accessibilityLiveRegion="polite" style={styles.secondary}>{periodHours.startsAt} – {periodHours.endsAt}</Text>}
          {attempted && badPeriods && <ErrorMessage text={'Nhập tiết từ 1 đến ' + lastSchoolPeriod + '; tiết cuối phải bằng hoặc sau tiết đầu.'} />}
        </> : <View style={styles.row}>
          <View style={styles.pairedField}>
            <TimeComboField
              label="Giờ bắt đầu"
              value={input.startsAt}
              onChangeText={value => field('startsAt', value)}
              presets={SCHEDULE_TIME_PRESETS}
              disabled={readOnly}
              error={attempted ? issues.startsAt : undefined}
            />
          </View>
          <View style={styles.pairedField}>
            <TimeComboField
              label="Giờ kết thúc"
              value={input.endsAt}
              onChangeText={value => field('endsAt', value)}
              presets={SCHEDULE_TIME_PRESETS}
              disabled={readOnly}
              error={attempted ? issues.endsAt : undefined}
            />
          </View>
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
        <Action title={action.busy ? 'Đang lưu…' : 'Lưu lịch'} primary mutation disabled={action.busy} onPress={save} />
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
  return normalizeClock(value) ?? value;
}

function validateScheduleForm(startsOn: string | undefined, endsOn: string | undefined,
  startsAt: string | undefined, endsAt: string | undefined) {
  const issues: Partial<Record<'startsOn' | 'endsOn' | 'startsAt' | 'endsAt', string>> = {};

  if (!startsOn) issues.startsOn = 'Nhập ngày hợp lệ theo DD/MM/YYYY.';
  if (!endsOn) issues.endsOn = 'Nhập ngày hợp lệ theo DD/MM/YYYY.';
  else if (startsOn && endsOn < startsOn) issues.endsOn = 'Phải bằng hoặc sau ngày bắt đầu.';

  if (!startsAt || !normalizeClock(startsAt)) issues.startsAt = 'Nhập giờ hợp lệ theo HH:mm.';
  if (!endsAt || !normalizeClock(endsAt)) issues.endsAt = 'Nhập giờ hợp lệ theo HH:mm.';
  else if (startsAt && !issues.startsAt && apiTime(endsAt) <= apiTime(startsAt)) issues.endsAt = 'Phải sau giờ bắt đầu.';
  return issues;
}

function ListStatus({ result, empty, retry }: {
  result?: { items?: unknown[]; error?: string }; empty: string; retry: () => void;
}) {
  const styles = useStyles();
  const theme = useTheme();
  if (!result) return <View style={styles.statusCard}><ActivityIndicator color={theme.primary} accessibilityLabel="Đang tải" /><Text style={styles.secondary}>Đang tải dữ liệu…</Text></View>;
  if (result.error) return <View style={styles.statusCard}><ErrorMessage text={result.error} /><Action title="Thử lại" primary onPress={retry} /></View>;
  return result.items?.length === 0 ? <View style={styles.statusCard}><Text style={styles.secondary}>{empty}</Text></View> : null;
}

function Title({ children }: { children: string }) {
  const styles = useStyles();
  return <View style={styles.titleBlock}><Text style={styles.eyebrow}>CAMPUSMATE</Text><Text accessibilityRole="header" style={styles.title}>{children}</Text></View>;
}

function ErrorMessage({ text }: { text: string }) {
  const styles = useStyles();
  return text ? <Text accessibilityLiveRegion="polite" style={styles.error}>{text}</Text> : null;
}

function Field({ label, value, change, numeric, placeholder, maxLength, paired, error }: {
  label: string; value: string; change: (value: string) => void; numeric?: boolean; placeholder?: string; maxLength?: number; paired?: boolean; error?: string;
}) {
  const styles = useStyles();
  const theme = useTheme();
  const readOnly = useContext(ReadOnlyContext);
  return (
    <View style={[styles.field, paired && styles.pairedField]}>
      <Text style={styles.label}>{label}</Text>
      <ImeTextInput accessibilityLabel={label} value={value} onChangeText={change} placeholder={placeholder}
        editable={!readOnly} placeholderTextColor={theme.textMuted} selectionColor={theme.primary}
        maxLength={maxLength} keyboardType={numeric ? 'number-pad' : 'default'}
        style={[styles.input, error && styles.invalidInput]} />
      {error ? <ErrorMessage text={error} /> : null}
    </View>
  );
}

function Action({ title, label, onPress, primary, selected, disabled, danger, mutation }: {
  title: string; label?: string; onPress: () => void; primary?: boolean; selected?: boolean; disabled?: boolean; danger?: boolean; mutation?: boolean;
}) {
  const styles = useStyles();
  const readOnly = useContext(ReadOnlyContext);
  const blocked = disabled || (mutation && readOnly);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label ?? title} disabled={blocked}
      accessibilityState={{ disabled: Boolean(blocked), selected }} onPress={onPress}
      style={({ pressed }) => [styles.button, primary && styles.primary, selected && styles.selected,
        danger && styles.danger, blocked && styles.disabled, pressed && styles.pressed]}>
      <Text style={[styles.buttonText, primary && styles.primaryText, selected && styles.selectedText,
        danger && styles.error, blocked && styles.disabledText]}>{title}</Text>
    </Pressable>
  );
}

function useStyles() {
  const theme = useTheme();
  return useMemo(() => createStyles(theme), [theme]);
}

function colorSurface(color: string, background: string) {
  if (!/^#[a-f\d]{6}$/i.test(color) || !/^#[a-f\d]{6}$/i.test(background)) return background;
  const channels = [1, 3, 5].map(offset => Math.round(parseInt(color.slice(offset, offset + 2), 16) * .12 + parseInt(background.slice(offset, offset + 2), 16) * .88));
  return `rgb(${channels.join(',')})`;
}

function modalScrim() {
  const channels = [1, 3, 5].map(offset => parseInt(Colors.dark.background.slice(offset, offset + 2), 16));
  return `rgba(${channels.join(',')},.72)`;
}

const createStyles = (c: AppColors) => StyleSheet.create({
  page: { flex: 1, backgroundColor: c.background },
  content: { padding: Spacing.gutter, paddingBottom: Spacing.five, gap: Spacing.lg },
  titleBlock: { gap: Spacing.sm, flexShrink: 1 },
  eyebrow: { fontFamily: Fonts.bold, fontSize: 12, lineHeight: 16, letterSpacing: 1.4, fontWeight: '700', color: c.primary },
  title: { fontFamily: Fonts.bold, fontSize: 32, lineHeight: 40, fontWeight: '700', color: c.text },
  headingRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: Spacing.sm },
  listIntro: { gap: Spacing.sm, alignItems: 'flex-start' },
  card: { gap: Spacing.md, padding: Spacing.lg, borderWidth: 1, borderColor: c.border, borderLeftWidth: 4, borderRadius: Radius.card, backgroundColor: c.surface },
  subjectSummary: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: 60 },
  subjectMark: { width: 48, height: 48, borderRadius: Radius.input, justifyContent: 'center', alignItems: 'center' },
  subjectInitial: { fontFamily: Fonts.bold, fontSize: 22, fontWeight: '700' },
  subjectCopy: { flex: 1, gap: Spacing.xs },
  cardTitle: { fontFamily: Fonts.semibold, fontSize: 16, lineHeight: 24, fontWeight: '600', color: c.text },
  secondary: { fontFamily: Fonts.sans, fontSize: 14, lineHeight: 20, color: c.textSecondary },
  progressUnavailable: { fontFamily: Fonts.sans, fontSize: 12, lineHeight: 18, color: c.textMuted },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.gutter, backgroundColor: modalScrim() },
  modalCard: { flexGrow: 0, width: '100%', maxWidth: 420, maxHeight: '90%', borderRadius: Radius.sheet, backgroundColor: c.surface },
  modalContent: { padding: Spacing.xl, gap: Spacing.lg },
  scheduleContext: { borderWidth: 1, borderColor: c.border, borderLeftWidth: 4, backgroundColor: c.surface, padding: Spacing.lg, gap: Spacing.xs, borderRadius: Radius.card },
  formSection: { borderWidth: 1, borderColor: c.border, padding: Spacing.lg, gap: Spacing.lg, backgroundColor: c.surface, borderRadius: Radius.card },
  sectionTitle: { fontFamily: Fonts.semibold, color: c.text, fontSize: 18, lineHeight: 26, fontWeight: '600' },
  field: { gap: Spacing.sm },
  pairedField: { flex: 1, minWidth: 125 },
  invalidInput: { borderColor: c.error },
  label: { fontFamily: Fonts.semibold, color: c.text, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  input: { fontFamily: Fonts.sans, minHeight: 52, fontSize: 16, borderWidth: 1, borderColor: c.controlBorder, backgroundColor: c.surface, color: c.text, paddingHorizontal: Spacing.md, paddingVertical: Spacing.md, borderRadius: Radius.input },
  button: { minHeight: 48, minWidth: 48, justifyContent: 'center', alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm, borderRadius: Radius.button, borderWidth: 1, borderColor: c.border, backgroundColor: c.surfaceSecondary },
  buttonText: { fontFamily: Fonts.semibold, color: c.primary, fontSize: 14, lineHeight: 20, fontWeight: '600', textAlign: 'center' },
  primary: { backgroundColor: c.primary, borderColor: c.primary },
  primaryText: { color: c.onPrimary },
  selected: { backgroundColor: c.primarySubtle, borderColor: c.primary },
  selectedText: { color: c.primary },
  danger: { backgroundColor: c.errorSurface, borderColor: c.errorSurface },
  error: { fontFamily: Fonts.semibold, color: c.error, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  disabled: { backgroundColor: c.disabledSurface, borderColor: c.disabledSurface },
  disabledText: { color: c.onDisabled },
  pressed: { opacity: .72 },
  statusCard: { padding: Spacing.xl, borderRadius: Radius.card, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, gap: Spacing.lg, alignItems: 'flex-start' },
  swatch: { width: 48, height: 48, borderRadius: Radius.pill, borderWidth: 3, borderColor: c.surface },
  swatchSelected: { borderColor: c.text },
});
