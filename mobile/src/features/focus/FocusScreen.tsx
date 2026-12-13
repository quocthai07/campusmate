import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { getCacheNamespace, readCache, writeCache } from '@/api/cache';
import { ApiError, errorMessage } from '@/api/client';
import { demoFocus } from '@/api/demo';
import { loadFocus, recordFocusSession, saveFocusSettings, type FocusBundle, type FocusSessionInput, type FocusSettings, type RecordSessionResponse } from '@/api/focus';
import { AppIcon } from '@/components/ui/app-icon';
import { AppText, Badge, Button, Card, IconButton, InlineError, Screen, ScreenHeader, StateView, TextField, uiStyles } from '@/components/ui/app-ui';
import { Radius, Spacing } from '@/constants/theme';
import { useSession } from '@/features/auth/session';
import { useResource } from '@/hooks/use-resource';
import { useTheme } from '@/hooks/use-theme';
import { ConfirmSheet } from './confirm-sheet';
import { focusCaption, completedFocusPayload, focusClock, pauseFocusTimer, remainingFocusMs, resumeFocusTimer, startFocusTimer, type FocusTimer } from './session-state';

type TimerState = { timer: FocusTimer | null; pending: FocusSessionInput | null };
const emptyTimer: TimerState = { timer: null, pending: null };
const timerCacheKey = 'focus-active-session';

export default function FocusScreen() {
  const { mode, user } = useSession();
  return <FocusContent key={`${mode}:${user?.id}`} />;
}

function FocusContent() {
  const c = useTheme();
  const { mode, user, isOnline } = useSession();
  const load = useCallback((signal: AbortSignal) => mode === 'demo' ? Promise.resolve(demoFocus) : loadFocus(signal), [mode]);
  const resource = useResource<FocusBundle>(`focus:${mode}:${user?.id}`, load);
  const [state, setState] = useState<TimerState>(emptyTimer);
  const [restored, setRestored] = useState(mode !== 'live');
  const [now, setNow] = useState(Date.now);
  const [recording, setRecording] = useState(false);
  const recordingRef = useRef(false);
  const [recordError, setRecordError] = useState<string>();
  const [confirmed, setConfirmed] = useState<{ result: RecordSessionResponse; bundle?: FocusBundle }>();
  const [abandonOpen, setAbandonOpen] = useState(false);
  const [startError, setStartError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const [settingsNotice, setSettingsNotice] = useState<string>();
  const [savingSettings, setSavingSettings] = useState(false);
  const [savedSettings, setSavedSettings] = useState<{ bundle: FocusBundle; value: FocusSettings }>();
  const writable = mode === 'live' && isOnline;
  const bundle = resource.data;
  // Use the PUT response while the previous bundle remains on screen.
  const settings = savedSettings && savedSettings.bundle === bundle ? savedSettings.value : bundle?.settings;
  const reload = resource.reload;
  const receipt = confirmed?.bundle === bundle ? confirmed?.result : undefined;
  const lastResult = message ? confirmed?.result : undefined;
  const timer = state.timer;
  const isRunning = Boolean(timer && timer.runningSince !== null);
  const minutes = timer?.minutes ?? settings?.focusMinutes ?? 25;
  const remaining = timer ? remainingFocusMs(timer, now) : state.pending ? 0 : minutes * 60_000;
  const finished = !timer && (Boolean(state.pending) || Boolean(lastResult));
  const shown = finished ? 0 : remaining;
  const points = receipt?.points ?? bundle?.points;
  const circleDisabled =
    Boolean(state.pending) ||
    (!timer && (!writable || !restored || savingSettings)) ||
    (Boolean(timer) && mode !== 'live');
  const hint = mode === 'demo' ? 'Đây là dữ liệu mẫu nên đồng hồ không chạy. Đăng nhập để bắt đầu phiên thật.'
    : !isOnline && !timer && !state.pending ? 'Đang ngoại tuyến. Kết nối mạng để bắt đầu phiên mới.'
      : timer ? 'Phiên giữ thời lượng và mức điểm lúc bắt đầu. Đổi tùy chỉnh không ảnh hưởng phiên này.'
        : lastResult ? 'Điểm và mốc quà cập nhật theo phản hồi của máy chủ.' : 'Chạm vòng tròn đồng hồ để chạy hoặc tạm dừng. Chỉ nhận điểm khi hoàn tất phiên.';
  const featuredReward = bundle?.rewards.find(reward => reward.status === 'Unlocked') ?? points?.nextReward;

  useEffect(() => {
    let cancelled = false;
    const scope = getCacheNamespace();
    if (mode !== 'live') return;
    void readCache<TimerState>(timerCacheKey, scope).then(cache => {
      if (cancelled || scope !== getCacheNamespace()) return;
      setState(cache?.data ?? emptyTimer); setNow(Date.now()); setRestored(true);
    });
    return () => { cancelled = true; };
  }, [mode, user?.id]);

  useEffect(() => {
    if (restored && mode === 'live') void writeCache(timerCacheKey, state);
  }, [state, restored, mode]);

  useEffect(() => {
    const tick = () => {
      const instant = Date.now();
      setNow(instant);
      setState(current => {
        const payload = current.timer ? completedFocusPayload(current.timer, instant) : undefined;
        return payload ? { timer: null, pending: payload } : current;
      });
    };
    const interval = setInterval(tick, 1000);
    const subscription = AppState.addEventListener('change', value => { if (value === 'active') tick(); });
    return () => { clearInterval(interval); subscription.remove(); };
  }, []);

  const submitCompleted = useCallback(async () => {
    if (!state.pending || !writable || recordingRef.current) return;
    const payload = state.pending;
    const scope = getCacheNamespace();
    recordingRef.current = true; setRecording(true); setRecordError(undefined);
    try {
      const response = await recordFocusSession(payload);
      if (scope !== getCacheNamespace()) return;
      setConfirmed({ result: response, bundle });
      setState(current => current.pending?.id === payload.id ? emptyTimer : current);
      setMessage(`Đã ghi nhận phiên ${response.session.minutes} phút · +${response.session.points} điểm`);
      reload();
    } catch (error) {
      if (scope === getCacheNamespace()) setRecordError(errorMessage(error));
    } finally {
      recordingRef.current = false; setRecording(false);
    }
  }, [state.pending, writable, reload, bundle]);

  useEffect(() => {
    if (!state.pending || !writable || recordError) return;
    const timeout = setTimeout(() => { void submitCompleted(); }, 0);
    return () => clearTimeout(timeout);
  }, [state.pending, writable, recordError, submitCompleted]);

  function begin() {
    if (!writable || !settings || savingSettings || !restored || timer || state.pending) return;
    try {
      const instant = Date.now();
      setState({ timer: startFocusTimer(randomUUID(), settings.focusMinutes, settings.pointsPerSession, instant), pending: null });
      setNow(instant); setMessage(undefined); setStartError(undefined); setRecordError(undefined); setAbandonOpen(false);
    } catch (error) { setStartError(errorMessage(error)); }
  }

  function togglePause() {
    const instant = Date.now();
    setState(current => current.timer ? { ...current, timer: current.timer.runningSince === null ? resumeFocusTimer(current.timer, instant) : pauseFocusTimer(current.timer, instant) } : current);
    setNow(instant);
  }

  function handleCirclePress() {
    if (circleDisabled) return;
    if (!timer) begin();
    else togglePause();
  }

  const circleCaption = focusCaption({
    pending: Boolean(state.pending), recording, running: isRunning, paused: Boolean(timer) && !isRunning,
    saving: savingSettings, writable, restored, finished,
  });
  const circleA11yLabel = `Đồng hồ tập trung ${focusClock(shown)}. ${circleCaption}`;

  return <Screen onRefresh={resource.reload} refreshing={resource.loading && Boolean(bundle)} cachedAt={resource.error ? resource.cachedAt : undefined}>
    <ScreenHeader title="Tập trung" subtitle="Một khoảng yên, một bước tiến." />
    {!bundle ? <StateView status={resource.loading ? 'loading' : 'error'} title={resource.loading ? 'Đang tải góc tập trung' : 'Chưa thể tải dữ liệu tập trung'} message={resource.error} onRetry={resource.loading ? undefined : resource.reload} /> : <>
      {resource.error && <><InlineError message={resource.error} /><Button title="Thử tải lại" variant="secondary" icon="refresh" onPress={resource.reload} /></>}
      {!isOnline && resource.cachedAt && <AppText variant="caption" tone="textSecondary">Dữ liệu cập nhật: {dateLabel(resource.cachedAt, user?.timeZoneId)}</AppText>}
      <Card style={{ backgroundColor: c.accentSurface, borderColor: c.border }}>
        <View style={uiStyles.between}><View style={{ flex: 1, gap: Spacing.xs }}>
          <AppText variant="caption" tone="accentText">ĐIỂM TÍCH LŨY</AppText>
          <View style={[uiStyles.row, { alignItems: 'baseline' }]}><AppText variant="display" tone="accentText">{points?.totalPoints ?? '—'}</AppText><AppText variant="bodySmall" tone="accentText">điểm</AppText>{lastResult && <View style={[styles.gain, { backgroundColor: c.successSurface }]}><AppText variant="caption" tone="success">+{lastResult.session.points}</AppText></View>}</View>
        </View><IconButton name="gift" label="Xem các mốc quà" onPress={() => router.push('/rewards')} bordered={false} /></View>
        <AppText variant="caption" tone="accentText">{points?.nextReward ? `Còn ${points.nextReward.missingPoints} điểm tới “${points.nextReward.name}”` : points?.totalPoints ? 'Tạo mốc quà để có mục tiêu tiếp theo' : 'Hoàn tất một phiên để bắt đầu tích điểm'}</AppText>
      </Card>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={circleA11yLabel}
        accessibilityState={{ disabled: circleDisabled }}
        disabled={circleDisabled}
        onPress={handleCirclePress}
        style={({ pressed }) => [
          styles.timer,
          circleDisabled && styles.timerDisabled,
          pressed && !circleDisabled && styles.timerPressed,
        ]}>
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 248 248" {...(Platform.OS === 'web' ? { 'aria-hidden': true } : { accessible: false })}>
          <Circle cx={124} cy={124} r={118} stroke={c.primarySubtle} strokeWidth={8} fill={c.surface} />
          {(timer || finished) && <Circle cx={124} cy={124} r={118} stroke={c.primary} strokeWidth={8} strokeLinecap="round" fill="none"
            strokeDasharray={`${Math.PI * 236}`} strokeDashoffset={timer ? Math.PI * 236 * remaining / (timer.minutes * 60_000) : 0} transform="rotate(-90 124 124)" />}
        </Svg>
        <View style={[styles.circleIconBadge, { backgroundColor: isRunning ? c.primary : c.primarySubtle }]}>
          <AppIcon name={finished ? 'check' : isRunning ? 'pause' : 'play'} color={isRunning ? c.onPrimary : c.primary} size={22} />
        </View>
        <AppText variant="timer" style={{ fontVariant: ['tabular-nums'] }}>{focusClock(shown)}</AppText>
        <AppText variant="bodySmall" tone="textSecondary" style={styles.timerCaption}>{circleCaption}</AppText>
      </Pressable>

      <InlineError message={startError} />
      {state.pending ? <Card>
        <AppText variant="title">Phiên chờ ghi nhận</AppText>
        <AppText variant="bodySmall" tone="textSecondary">{recording ? 'Đang ghi nhận phiên trên máy chủ…' : `${state.pending.minutes} phút · ${state.pending.points} điểm. Phiên được giữ trên máy và gửi lại khi có mạng, không bị cộng hai lần.`}</AppText>
        {!isOnline && <View style={uiStyles.row}><AppIcon name="cloudOff" size={20} color={c.warning} /><AppText variant="bodySmall" tone="warning" style={{ flex: 1 }}>Kết nối mạng để ghi nhận phiên này.</AppText></View>}
        <InlineError message={recordError} />
        <Button title={recording ? 'Đang ghi nhận…' : 'Thử ghi nhận lại'} icon="refresh" loading={recording} disabled={!writable} onPress={() => void submitCompleted()} />
      </Card> : timer ? (
        <Button title="Bỏ phiên" variant="ghost" onPress={() => setAbandonOpen(true)} disabled={mode !== 'live'} />
      ) : null}

      {!state.pending && <AppText variant="caption" tone="textSecondary" style={styles.center}>{hint}</AppText>}

      {message && <Card style={{ backgroundColor: c.successSurface, borderColor: c.successSurface }} accessibilityLiveRegion="polite">
        <View style={uiStyles.row}><AppIcon name="check" color={c.success} /><AppText variant="label" tone="success" style={{ flex: 1 }}>{message}</AppText></View>
        {lastResult?.unlockedRewards.map(reward => <View key={reward.id} style={uiStyles.row}><AppIcon name="gift" size={20} color={c.success} /><AppText variant="bodySmall" tone="success" style={{ flex: 1 }}>Đã mở mốc quà: {reward.name}</AppText></View>)}
        {Boolean(lastResult?.unlockedRewards.length) && <Button title="Xem mốc quà" variant="secondary" icon="gift" onPress={() => router.push('/rewards')} />}
      </Card>}

      {settings && <FocusSettingsCard
        key={`${settings.focusMinutes}:${settings.pointsPerSession}`}
        value={settings}
        busy={savingSettings}
        setBusy={setSavingSettings}
        writable={writable && !recording}
        notice={settingsNotice}
        onEdit={() => setSettingsNotice(undefined)}
        saved={value => {
          setSavedSettings({ bundle, value });
          setSettingsNotice('Đã lưu tùy chỉnh cho các phiên tập trung tiếp theo.');
          resource.reload();
        }}
      />}

      {featuredReward ? <Card><View style={uiStyles.between}><View style={[uiStyles.row, { flex: 1 }]}><View style={[styles.rewardTile, { backgroundColor: c.accentSurface }]}><AppIcon name="gift" color={c.accentText} /></View><View style={{ flex: 1, gap: Spacing.xs }}><AppText variant="label">{featuredReward.name}</AppText><AppText variant="caption" tone="primary">Mốc {featuredReward.requiredPoints} điểm · {featuredReward.status === 'Unlocked' ? 'Đã mở, chờ bạn tự thưởng' : `Còn ${featuredReward.missingPoints} điểm`}</AppText></View></View><IconButton name="chevron" label="Xem mốc quà" bordered={false} onPress={() => router.push('/rewards')} /></View></Card> : <Button title="Tạo mốc quà cho bạn" icon="gift" variant="secondary" onPress={() => router.push('/rewards')} />}
      <AppText variant="title" accessibilityRole="header">Phiên đã hoàn thành</AppText>
      {bundle.sessions.length === 0 ? <StateView status="empty" title="Chưa có phiên hoàn thành" message="Phiên tập trung được máy chủ ghi nhận sẽ xuất hiện tại đây." /> : bundle.sessions.map(session => <Card key={session.id}><View style={uiStyles.between}><AppText variant="label">{session.minutes} phút tập trung</AppText><AppText variant="label" tone="primary">+{session.points} điểm</AppText></View><AppText variant="caption" tone="textSecondary">{dateLabel(session.endedAt, user?.timeZoneId)}</AppText></Card>)}
    </>}
    {abandonOpen && timer && <ConfirmSheet title="Bỏ phiên tập trung?" subtitle={`Còn ${focusClock(remaining)} · ${timer.points} điểm`} message="Phiên chưa hoàn tất sẽ không được ghi nhận và không có điểm."
      confirmTitle="Bỏ phiên này" variant="danger" cancelTitle="Tiếp tục phiên" onConfirm={() => { setState(emptyTimer); setAbandonOpen(false); setMessage(undefined); }} onClose={() => setAbandonOpen(false)} />}
  </Screen>;
}

function FocusSettingsCard({
  value,
  busy,
  setBusy,
  writable,
  notice,
  onEdit,
  saved,
}: {
  value: FocusSettings;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  writable: boolean;
  notice?: string;
  onEdit: () => void;
  saved: (settings: FocusSettings) => void;
}) {
  const c = useTheme();
  const [minutes, setMinutes] = useState(String(value.focusMinutes));
  const [points, setPoints] = useState(String(value.pointsPerSession));
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string>();
  const busyRef = useRef(false);
  const dirty = minutes !== String(value.focusMinutes) || points !== String(value.pointsPerSession);

  async function save() {
    if (!writable || busyRef.current) return;
    const errors: Record<string, string[]> = {};
    if (!/^\d+$/.test(minutes) || Number(minutes) < 5 || Number(minutes) > 120) errors.focusMinutes = ['Nhập thời lượng từ 5 đến 120 phút.'];
    if (!/^\d+$/.test(points) || Number(points) < 1 || Number(points) > 100) errors.pointsPerSession = ['Nhập số điểm từ 1 đến 100.'];
    setFields(errors); setError(undefined); onEdit();
    if (Object.keys(errors).length) return;
    busyRef.current = true; setBusy(true);
    try {
      const result = await saveFocusSettings({ focusMinutes: Number(minutes), pointsPerSession: Number(points) });
      saved(result);
    } catch (failure) {
      setError(errorMessage(failure));
      if (failure instanceof ApiError) setFields(failure.fields);
    } finally {
      busyRef.current = false; setBusy(false);
    }
  }

  return (
    <Card>
      <View style={uiStyles.between}>
        <AppText variant="title" accessibilityRole="header">Tùy chỉnh phiên</AppText>
        <Badge label={`${value.focusMinutes}p · ${value.pointsPerSession}đ`} tone="info" />
      </View>
      <View style={styles.presets} accessibilityRole="radiogroup" accessibilityLabel="Chọn nhanh thời lượng">
        {[15, 25, 45, 60].map(preset => {
          const selected = minutes === String(preset);
          return (
            <Pressable
              key={preset}
              accessibilityRole="radio"
              accessibilityLabel={`${preset} phút`}
              accessibilityState={{ checked: selected, disabled: !writable || busy }}
              disabled={!writable || busy}
              onPress={() => { setMinutes(String(preset)); onEdit(); }}
              style={[styles.preset, { borderColor: selected ? c.primary : c.border, backgroundColor: selected ? c.primarySubtle : c.surfaceSecondary }]}>
              <AppText variant="label" tone={selected ? 'primary' : 'text'}>{preset} phút</AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.settingsFields}>
        <View style={styles.settingsHalf}>
          <TextField
            label="Thời lượng (phút)"
            helper="5 – 120 phút"
            value={minutes}
            onChangeText={next => { setMinutes(next); onEdit(); }}
            keyboardType="number-pad"
            maxLength={3}
            editable={writable && !busy}
            error={fields.focusMinutes?.[0]}
          />
        </View>
        <View style={styles.settingsHalf}>
          <TextField
            label="Điểm / phiên"
            helper="1 – 100 điểm"
            value={points}
            onChangeText={next => { setPoints(next); onEdit(); }}
            keyboardType="number-pad"
            maxLength={3}
            editable={writable && !busy}
            error={fields.pointsPerSession?.[0]}
          />
        </View>
      </View>
      {notice && <AppText variant="caption" tone="success" accessibilityLiveRegion="polite">{notice}</AppText>}
      <InlineError message={error} />
      <Button
        title="Lưu tùy chỉnh"
        icon="check"
        variant={dirty ? 'primary' : 'secondary'}
        loading={busy}
        disabled={!writable || !dirty}
        onPress={() => void save()}
      />
    </Card>
  );
}

function dateLabel(value: string, timeZone = 'Asia/Ho_Chi_Minh') {
  return new Date(value).toLocaleString('vi-VN', { timeZone, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const styles = StyleSheet.create({
  timer: { width: 248, maxWidth: '100%', aspectRatio: 1, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, marginVertical: Spacing.md, borderRadius: Radius.pill },
  timerDisabled: { opacity: 0.72 },
  timerPressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  circleIconBadge: { width: 44, height: 44, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  timerCaption: { textAlign: 'center', maxWidth: 196 },
  center: { textAlign: 'center' },
  gain: { paddingHorizontal: Spacing.sm, borderRadius: Radius.pill },
  rewardTile: { width: 40, height: 40, borderRadius: Radius.input, alignItems: 'center', justifyContent: 'center' },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  preset: { minHeight: 44, paddingHorizontal: Spacing.md, borderRadius: Radius.pill, borderWidth: 1, justifyContent: 'center' },
  settingsFields: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  settingsHalf: { flex: 1, minWidth: 130 },
});
