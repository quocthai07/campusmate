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
import { AppModal as Modal, AppText, Button, Card, IconButton, InlineError, Screen, ScreenHeader, StateView, TextField, uiStyles } from '@/components/ui/app-ui';
import { Radius, Spacing } from '@/constants/theme';
import { useSession } from '@/features/auth/session';
import { useResource } from '@/hooks/use-resource';
import { useTheme } from '@/hooks/use-theme';
import { ConfirmSheet } from './confirm-sheet';
import { completedFocusPayload, focusClock, pauseFocusTimer, remainingFocusMs, resumeFocusTimer, startFocusTimer, type FocusTimer } from './session-state';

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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [abandonOpen, setAbandonOpen] = useState(false);
  const [startError, setStartError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const writable = mode === 'live' && isOnline;
  const bundle = resource.data;
  const reload = resource.reload;
  const receipt = confirmed?.bundle === bundle ? confirmed?.result : undefined;
  const lastResult = message ? confirmed?.result : undefined;
  const timer = state.timer;
  const minutes = timer?.minutes ?? bundle?.settings.focusMinutes ?? 25;
  const remaining = timer ? remainingFocusMs(timer, now) : state.pending ? 0 : minutes * 60_000;
  const finished = !timer && (Boolean(state.pending) || Boolean(lastResult));
  const shown = finished ? 0 : remaining;
  const points = receipt?.points ?? bundle?.points;
  const hint = mode === 'demo' ? 'Đây là dữ liệu mẫu nên đồng hồ không chạy. Đăng nhập để bắt đầu phiên thật.'
    : !isOnline && !timer && !state.pending ? 'Đang ngoại tuyến. Kết nối mạng để bắt đầu phiên mới.'
      : timer ? 'Phiên giữ thời lượng và mức điểm lúc bắt đầu. Đổi cài đặt không ảnh hưởng phiên này.'
        : lastResult ? 'Điểm và mốc quà cập nhật theo phản hồi của máy chủ.' : 'Chỉ nhận điểm khi hoàn tất phiên.';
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
    if (!writable || !bundle || !restored || timer || state.pending) return;
    try {
      const instant = Date.now();
      setState({ timer: startFocusTimer(randomUUID(), bundle.settings.focusMinutes, bundle.settings.pointsPerSession, instant), pending: null });
      setNow(instant); setMessage(undefined); setStartError(undefined); setRecordError(undefined); setAbandonOpen(false);
    } catch (error) { setStartError(errorMessage(error)); }
  }

  function togglePause() {
    const instant = Date.now();
    setState(current => current.timer ? { ...current, timer: current.timer.runningSince === null ? resumeFocusTimer(current.timer, instant) : pauseFocusTimer(current.timer, instant) } : current);
    setNow(instant);
  }

  return <Screen onRefresh={resource.reload} refreshing={resource.loading && Boolean(bundle)} cachedAt={resource.error ? resource.cachedAt : undefined}>
    <ScreenHeader title="Tập trung" subtitle="Một khoảng yên, một bước tiến."
      right={<IconButton name="settings" label="Cài đặt phiên tập trung" disabled={!bundle || !writable || recording} onPress={() => setSettingsOpen(true)} />} />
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
      <View style={styles.timer} accessibilityLabel={`Đồng hồ tập trung ${focusClock(shown)}`}>
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 248 248" {...(Platform.OS === 'web' ? { 'aria-hidden': true } : { accessible: false })}>
          <Circle cx={124} cy={124} r={118} stroke={c.primarySubtle} strokeWidth={8} fill="none" />
          {(timer || finished) && <Circle cx={124} cy={124} r={118} stroke={c.primary} strokeWidth={8} strokeLinecap="round" fill="none"
            strokeDasharray={`${Math.PI * 236}`} strokeDashoffset={timer ? Math.PI * 236 * remaining / (timer.minutes * 60_000) : 0} transform="rotate(-90 124 124)" />}
        </Svg>
        <AppIcon name="leaf" color={c.primary} size={26} />
        <AppText variant="timer" style={{ fontVariant: ['tabular-nums'] }}>{focusClock(shown)}</AppText>
        <AppText variant="bodySmall" tone="textSecondary" style={styles.timerCaption}>{finished ? 'Phiên đã hoàn tất' : timer ? timer.runningSince === null ? 'Đã tạm dừng' : 'Đang tập trung' : 'Sẵn sàng cho một phiên mới'}</AppText>
      </View>
      <View style={styles.settingChips}>
        <Card style={styles.settingChip}><AppIcon name="clock" size={20} color={c.primary} /><AppText variant="bodySmall">{minutes} phút</AppText></Card>
        <Card style={styles.settingChip}><AppIcon name="gift" size={20} color={c.primary} /><AppText variant="bodySmall">{timer?.points ?? bundle.settings.pointsPerSession} điểm / phiên</AppText></Card>
      </View>
      <InlineError message={startError} />
      {state.pending ? <Card>
        <AppText variant="title">Phiên chờ ghi nhận</AppText>
        <AppText variant="bodySmall" tone="textSecondary">{recording ? 'Đang ghi nhận phiên trên máy chủ…' : `${state.pending.minutes} phút · ${state.pending.points} điểm. Phiên được giữ trên máy và gửi lại khi có mạng, không bị cộng hai lần.`}</AppText>
        {!isOnline && <View style={uiStyles.row}><AppIcon name="cloudOff" size={20} color={c.warning} /><AppText variant="bodySmall" tone="warning" style={{ flex: 1 }}>Kết nối mạng để ghi nhận phiên này.</AppText></View>}
        <InlineError message={recordError} />
        <Button title={recording ? 'Đang ghi nhận…' : 'Thử ghi nhận lại'} icon="refresh" loading={recording} disabled={!writable} onPress={() => void submitCompleted()} />
      </Card> : timer ? <>
        <Button title={timer.runningSince === null ? 'Tiếp tục tập trung' : 'Tạm dừng'} icon={timer.runningSince === null ? 'play' : 'pause'} onPress={togglePause} disabled={mode !== 'live'} />
        <Button title="Bỏ phiên" variant="ghost" onPress={() => setAbandonOpen(true)} disabled={mode !== 'live'} />
      </> : <Button title={lastResult ? 'Bắt đầu phiên mới' : 'Bắt đầu tập trung'} icon="play" onPress={begin} disabled={!writable || !restored} />}
      <AppText variant="caption" tone="textSecondary" style={styles.center}>{hint}</AppText>
      {message && <Card style={{ backgroundColor: c.successSurface, borderColor: c.successSurface }} accessibilityLiveRegion="polite">
        <View style={uiStyles.row}><AppIcon name="check" color={c.success} /><AppText variant="label" tone="success" style={{ flex: 1 }}>{message}</AppText></View>
        {lastResult?.unlockedRewards.map(reward => <View key={reward.id} style={uiStyles.row}><AppIcon name="gift" size={20} color={c.success} /><AppText variant="bodySmall" tone="success" style={{ flex: 1 }}>Đã mở mốc quà: {reward.name}</AppText></View>)}
        {Boolean(lastResult?.unlockedRewards.length) && <Button title="Xem mốc quà" variant="secondary" icon="gift" onPress={() => router.push('/rewards')} />}
      </Card>}
      {featuredReward ? <Card><View style={uiStyles.between}><View style={[uiStyles.row, { flex: 1 }]}><View style={[styles.rewardTile, { backgroundColor: c.accentSurface }]}><AppIcon name="gift" color={c.accentText} /></View><View style={{ flex: 1, gap: Spacing.xs }}><AppText variant="label">{featuredReward.name}</AppText><AppText variant="caption" tone="primary">Mốc {featuredReward.requiredPoints} điểm · {featuredReward.status === 'Unlocked' ? 'Đã mở, chờ bạn tự thưởng' : `Còn ${featuredReward.missingPoints} điểm`}</AppText></View></View><IconButton name="chevron" label="Xem mốc quà" bordered={false} onPress={() => router.push('/rewards')} /></View></Card> : <Button title="Tạo mốc quà cho bạn" icon="gift" variant="secondary" onPress={() => router.push('/rewards')} />}
      <AppText variant="title" accessibilityRole="header">Phiên đã hoàn thành</AppText>
      {bundle.sessions.length === 0 ? <StateView status="empty" title="Chưa có phiên hoàn thành" message="Phiên tập trung được máy chủ ghi nhận sẽ xuất hiện tại đây." /> : bundle.sessions.map(session => <Card key={session.id}><View style={uiStyles.between}><AppText variant="label">{session.minutes} phút tập trung</AppText><AppText variant="label" tone="primary">+{session.points} điểm</AppText></View><AppText variant="caption" tone="textSecondary">{dateLabel(session.endedAt, user?.timeZoneId)}</AppText></Card>)}
    </>}
    {settingsOpen && bundle && <SettingsModal value={bundle.settings} writable={writable} close={() => setSettingsOpen(false)} saved={() => { setSettingsOpen(false); resource.reload(); }} />}
    {abandonOpen && timer && <ConfirmSheet title="Bỏ phiên tập trung?" subtitle={`Còn ${focusClock(remaining)} · ${timer.points} điểm`} message="Phiên chưa hoàn tất sẽ không được ghi nhận và không có điểm."
      confirmTitle="Bỏ phiên này" variant="danger" cancelTitle="Tiếp tục phiên" onConfirm={() => { setState(emptyTimer); setAbandonOpen(false); setMessage(undefined); }} onClose={() => setAbandonOpen(false)} />}
  </Screen>;
}

function SettingsModal({ value, writable, close, saved }: { value: FocusSettings; writable: boolean; close: () => void; saved: () => void }) {
  const c = useTheme();
  const [minutes, setMinutes] = useState(String(value.focusMinutes));
  const [points, setPoints] = useState(String(value.pointsPerSession));
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  async function save() {
    if (!writable || busyRef.current) return;
    const errors: Record<string, string[]> = {};
    if (!/^\d+$/.test(minutes) || Number(minutes) < 5 || Number(minutes) > 120) errors.focusMinutes = ['Nhập thời lượng từ 5 đến 120 phút.'];
    if (!/^\d+$/.test(points) || Number(points) < 1 || Number(points) > 100) errors.pointsPerSession = ['Nhập số điểm từ 1 đến 100.'];
    setFields(errors); setError(undefined);
    if (Object.keys(errors).length) return;
    busyRef.current = true; setBusy(true);
    try { await saveFocusSettings({ focusMinutes: Number(minutes), pointsPerSession: Number(points) }); saved(); }
    catch (failure) { setError(errorMessage(failure)); if (failure instanceof ApiError) setFields(failure.fields); }
    finally { busyRef.current = false; setBusy(false); }
  }
  return <Modal visible animationType="slide" onRequestClose={() => { if (!busy) close(); }}><Screen notice={false}>
    <ScreenHeader title="Phiên tập trung" subtitle="Cài đặt cho các phiên bắt đầu sau khi lưu." eyebrow="" onBack={busy ? undefined : close} />
    <View style={styles.presets} accessibilityRole="radiogroup" accessibilityLabel="Chọn nhanh thời lượng">
      {[15, 25, 45, 60].map(preset => {
        const selected = minutes === String(preset);
        return <Pressable key={preset} accessibilityRole="radio" accessibilityLabel={`${preset} phút`} accessibilityState={{ checked: selected, disabled: !writable || busy }} disabled={!writable || busy} onPress={() => setMinutes(String(preset))}
          style={[styles.preset, { borderColor: selected ? c.primary : c.border, backgroundColor: selected ? c.primarySubtle : c.surface }]}>
          <AppText variant="label" tone={selected ? 'primary' : 'text'}>{preset} phút</AppText>
        </Pressable>;
      })}
    </View>
    <TextField label="Thời lượng tập trung" helper="Từ 5 đến 120 phút." value={minutes} onChangeText={setMinutes} keyboardType="number-pad" maxLength={3} editable={writable && !busy} error={fields.focusMinutes?.[0]} />
    <TextField label="Điểm mỗi phiên" helper="Từ 1 đến 100 điểm, nhận khi hoàn tất phiên." value={points} onChangeText={setPoints} keyboardType="number-pad" maxLength={3} editable={writable && !busy} error={fields.pointsPerSession?.[0]} />
    <AppText variant="bodySmall" tone="textSecondary">Phiên đang chạy giữ nguyên thời lượng và mức điểm lúc bắt đầu.</AppText>
    <InlineError message={error} /><Button title="Lưu cài đặt" icon="check" loading={busy} disabled={!writable} onPress={() => void save()} /><Button title="Hủy" variant="ghost" disabled={busy} onPress={close} />
  </Screen></Modal>;
}

function dateLabel(value: string, timeZone = 'Asia/Ho_Chi_Minh') {
  return new Date(value).toLocaleString('vi-VN', { timeZone, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const styles = StyleSheet.create({
  timer: { width: 248, maxWidth: '100%', aspectRatio: 1, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, marginVertical: Spacing.md },
  timerCaption: { textAlign: 'center', maxWidth: 196 },
  settingChips: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: Spacing.md },
  settingChip: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.md, borderRadius: Radius.input },
  center: { textAlign: 'center' },
  gain: { paddingHorizontal: Spacing.sm, borderRadius: Radius.pill },
  rewardTile: { width: 40, height: 40, borderRadius: Radius.input, alignItems: 'center', justifyContent: 'center' },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  preset: { minHeight: 48, paddingHorizontal: Spacing.lg, borderRadius: Radius.pill, borderWidth: 1, justifyContent: 'center' },
});
