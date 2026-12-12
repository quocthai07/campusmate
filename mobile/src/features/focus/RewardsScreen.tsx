import { router } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { getCacheNamespace } from '@/api/cache';
import { ApiError, errorMessage } from '@/api/client';
import { demoFocus } from '@/api/demo';
import { claimReward, deleteReward, loadFocus, saveReward, type FocusBundle, type Reward } from '@/api/focus';
import { AppIcon, type IconName } from '@/components/ui/app-icon';
import { AppModal as Modal, AppText, Button, Card, InlineError, ProgressBar, Screen, ScreenHeader, StateView, TextField, uiStyles } from '@/components/ui/app-ui';
import { Radius, Spacing } from '@/constants/theme';
import { useSession } from '@/features/auth/session';
import { useResource } from '@/hooks/use-resource';
import { useTheme } from '@/hooks/use-theme';
import { ConfirmSheet } from './confirm-sheet';

const rewardLabels: Record<Reward['status'], string> = { Locked: 'Chưa mở', Unlocked: 'Đã mở', Claimed: 'Đã tự thưởng' };
const rewardIcons: Record<Reward['status'], IconName> = { Locked: 'lock', Unlocked: 'gift', Claimed: 'check' };
const editPath = 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4';
const deletePath = 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3';
type Confirmation = { kind: 'claim' | 'delete'; reward: Reward };

export default function RewardsScreen() {
  const { mode, user } = useSession();
  return <RewardsContent key={`${mode}:${user?.id}`} />;
}

function RewardsContent() {
  const c = useTheme();
  const { mode, user, isOnline } = useSession();
  const writable = mode === 'live' && isOnline;
  const load = useCallback((signal: AbortSignal) => mode === 'demo' ? Promise.resolve(demoFocus) : loadFocus(signal), [mode]);
  const resource = useResource<FocusBundle>(`focus:${mode}:${user?.id}`, load);
  const [editor, setEditor] = useState<{ reward?: Reward }>();
  const [confirmation, setConfirmation] = useState<Confirmation>();
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const bundle = resource.data;

  function confirm(value: Confirmation) { setError(undefined); setConfirmation(value); }

  async function confirmAction() {
    if (!confirmation || !writable || busyRef.current) return;
    const value = confirmation;
    const scope = getCacheNamespace();
    busyRef.current = true; setBusy(true); setError(undefined); setMessage(undefined);
    try {
      if (value.kind === 'claim') await claimReward(value.reward.id);
      else await deleteReward(value.reward.id);
      if (scope !== getCacheNamespace()) return;
      setConfirmation(undefined);
      setMessage(value.kind === 'claim' ? 'Đã xác nhận tự thưởng. Điểm tích lũy vẫn được giữ nguyên.' : 'Đã xóa mốc quà.');
      resource.reload();
    } catch (failure) { if (scope === getCacheNamespace()) setError(errorMessage(failure)); }
    finally { busyRef.current = false; setBusy(false); }
  }

  return <Screen onRefresh={resource.reload} refreshing={resource.loading && Boolean(bundle)} cachedAt={resource.error ? resource.cachedAt : undefined}>
    <ScreenHeader title="Mốc quà" subtitle="Một phần thưởng nhỏ cho những nỗ lực đều đặn." eyebrow="" onBack={() => router.back()}
      right={<Pressable accessibilityRole="button" accessibilityLabel="Thêm mốc quà" accessibilityState={{ disabled: !writable || !bundle || busy }} disabled={!writable || !bundle || busy} onPress={() => { setMessage(undefined); setEditor({}); }}
        style={({ pressed }) => [styles.addButton, { backgroundColor: !writable || !bundle || busy ? c.disabledSurface : pressed ? c.primaryPressed : c.primary }]}>
        <AppIcon name="plus" color={!writable || !bundle || busy ? c.onDisabled : c.onPrimary} />
      </Pressable>} />
    {!bundle ? <StateView status={resource.loading ? 'loading' : 'error'} title={resource.loading ? 'Đang tải mốc quà' : 'Chưa thể tải các mốc quà'} message={resource.error} onRetry={resource.loading ? undefined : resource.reload} /> : <>
      {resource.error && <><InlineError message={resource.error} /><Button title="Thử tải lại" variant="secondary" icon="refresh" onPress={resource.reload} /></>}
      {!isOnline && resource.cachedAt && <AppText variant="caption" tone="textSecondary">Dữ liệu cập nhật: {new Date(resource.cachedAt).toLocaleString('vi-VN', { timeZone: user?.timeZoneId ?? 'Asia/Ho_Chi_Minh' })}</AppText>}
      <Card style={{ backgroundColor: c.accentSurface }}>
        <View style={uiStyles.between}><View style={{ flex: 1, gap: Spacing.xs }}><AppText variant="caption" tone="accentText">ĐIỂM TÍCH LŨY</AppText><AppText variant="display" tone="accentText">{bundle.points.totalPoints} điểm</AppText></View><AppIcon name="gift" size={32} color={c.accentText} /></View>
        <AppText variant="bodySmall" tone="accentText">{bundle.points.nextReward ? `Còn ${bundle.points.nextReward.missingPoints} điểm tới “${bundle.points.nextReward.name}”. ` : ''}Tự thưởng không trừ điểm, bạn tiếp tục tích lũy.</AppText>
      </Card>
      {message && <Card style={{ backgroundColor: c.successSurface }}><AppText variant="bodySmall" tone="success" accessibilityLiveRegion="polite">{message}</AppText></Card>}
      {!confirmation && <InlineError message={error} />}
      {bundle.rewards.length === 0 ? <View style={styles.empty}>
        <View style={[styles.emptyIcon, { backgroundColor: c.primarySubtle }]}><AppIcon name="gift" size={36} color={c.primary} /></View>
        <AppText variant="title" accessibilityRole="header" style={styles.center}>Chưa có mốc quà</AppText>
        <AppText variant="bodySmall" tone="textSecondary" style={styles.center}>Đặt một phần thưởng để thêm động lực cho mỗi phiên tập trung.</AppText>
        <Button title="Thêm mốc quà đầu tiên" icon="plus" disabled={!writable} onPress={() => setEditor({})} />
      </View> : bundle.rewards.map(reward => <Card key={reward.id} style={reward.status === 'Unlocked' ? { borderColor: c.accent } : undefined}>
          <View style={uiStyles.between}>
            <StatusBadge status={reward.status} />
            <View style={styles.actions}>
              <CardAction path={editPath} label={`Sửa mốc quà ${reward.name}`} color={c.textSecondary} disabled={!writable || busy} onPress={() => { setError(undefined); setEditor({ reward }); }} />
              <CardAction path={deletePath} label={`Xóa mốc quà ${reward.name}`} color={c.error} disabled={!writable || busy} onPress={() => confirm({ kind: 'delete', reward })} />
            </View>
          </View>
          <View style={{ gap: Spacing.xs }}>
            <AppText variant="title">{reward.name}</AppText>
            <AppText variant="label" tone="primary">Mốc {reward.requiredPoints} điểm</AppText>
          </View>
          {reward.status === 'Locked' && <ProgressBar value={100 * (reward.requiredPoints - reward.missingPoints) / reward.requiredPoints} />}
          <AppText variant="bodySmall" tone="textSecondary">{reward.status === 'Locked' ? `Còn thiếu ${reward.missingPoints} điểm, khoảng ${Math.ceil(reward.missingPoints / bundle.settings.pointsPerSession)} phiên ${bundle.settings.focusMinutes} phút.` : reward.status === 'Unlocked' ? 'Bạn đã đạt mốc này. Hãy tự thưởng cho mình.' : reward.claimedAt ? `Đã tự thưởng ngày ${new Date(reward.claimedAt).toLocaleDateString('vi-VN', { timeZone: user?.timeZoneId ?? 'Asia/Ho_Chi_Minh' })}. Số điểm của mốc không đổi được nữa.` : 'Mốc quà đã được xác nhận.'}</AppText>
          {reward.status === 'Unlocked' && <Button title="Xác nhận đã tự thưởng" icon="check" disabled={!writable || busy} onPress={() => confirm({ kind: 'claim', reward })} />}
        </Card>)}
    </>}
    {editor && <RewardEditor reward={editor.reward} totalPoints={bundle?.points.totalPoints} writable={writable} close={() => setEditor(undefined)} saved={() => { setEditor(undefined); setMessage('Đã lưu mốc quà.'); resource.reload(); }} />}
    {confirmation && <ConfirmSheet title={confirmation.kind === 'claim' ? 'Xác nhận tự thưởng' : 'Xóa mốc quà?'} subtitle={`${confirmation.reward.name} · Mốc ${confirmation.reward.requiredPoints} điểm`}
      message={confirmation.kind === 'claim' ? 'Mốc này chỉ được ghi nhận một lần và tổng điểm không bị trừ.' : 'Mốc quà này sẽ bị xóa. Tổng điểm tập trung của bạn vẫn được giữ nguyên.'}
      icon={confirmation.kind === 'claim' ? 'gift' : undefined} confirmTitle={confirmation.kind === 'claim' ? 'Xác nhận đã tự thưởng' : 'Xóa mốc quà'} confirmIcon={confirmation.kind === 'claim' ? 'check' : undefined}
      variant={confirmation.kind === 'claim' ? 'primary' : 'danger'} busy={busy} disabled={!writable} error={error} onConfirm={() => void confirmAction()} onClose={() => setConfirmation(undefined)} />}
  </Screen>;
}

function StatusBadge({ status }: { status: Reward['status'] }) {
  const c = useTheme();
  const bg = status === 'Claimed' ? c.successSurface : status === 'Unlocked' ? c.accentSurface : c.surfaceSecondary;
  const fg = status === 'Claimed' ? c.success : status === 'Unlocked' ? c.accentText : c.textSecondary;
  return <View style={[styles.badge, { backgroundColor: bg }]}><AppIcon name={rewardIcons[status]} size={16} color={fg} /><AppText variant="caption" style={{ color: fg }}>{rewardLabels[status]}</AppText></View>;
}

function CardAction({ path, label, color, disabled, onPress }: { path: string; label: string; color: string; disabled: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.action, { opacity: disabled ? 0.4 : pressed ? 0.65 : 1 }]}>
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...(Platform.OS === 'web' ? { 'aria-hidden': true } : { accessible: false })}><Path d={path} /></Svg>
  </Pressable>;
}

function RewardEditor({ reward, totalPoints, writable, close, saved }: { reward?: Reward; totalPoints?: number; writable: boolean; close: () => void; saved: () => void }) {
  const c = useTheme();
  const [name, setName] = useState(reward?.name ?? '');
  const [points, setPoints] = useState(reward ? String(reward.requiredPoints) : '50');
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  async function save() {
    if (!writable || busyRef.current) return;
    const errors: Record<string, string[]> = {};
    if (!name.trim()) errors.name = ['Vui lòng nhập tên phần thưởng.'];
    else if (name.trim().length > 200) errors.name = ['Tên phần thưởng tối đa 200 ký tự.'];
    if (!/^\d+$/.test(points) || Number(points) <= 0 || Number(points) > 2_147_483_647) errors.requiredPoints = ['Số điểm cần đạt phải là số nguyên lớn hơn 0.'];
    setFields(errors); setError(undefined);
    if (Object.keys(errors).length) return;
    busyRef.current = true; setBusy(true);
    try { await saveReward({ name: name.trim(), requiredPoints: Number(points) }, reward?.id); saved(); }
    catch (failure) { setError(errorMessage(failure)); if (failure instanceof ApiError) setFields(failure.fields); }
    finally { busyRef.current = false; setBusy(false); }
  }
  return <Modal visible animationType="slide" onRequestClose={() => { if (!busy) close(); }}><Screen notice={false}>
    <ScreenHeader title={reward ? 'Sửa mốc quà' : 'Thêm mốc quà'} subtitle="Đặt phần thưởng bạn muốn nhận khi đủ điểm." eyebrow="" onBack={busy ? undefined : close} />
    <TextField label="Tên phần thưởng *" value={name} onChangeText={setName} placeholder="Ví dụ: Một ly cà phê" maxLength={200} editable={writable && !busy} error={fields.name?.[0]} helper="Tối đa 200 ký tự." />
    <TextField label="Số điểm cần đạt *" value={points} onChangeText={setPoints} keyboardType="number-pad" maxLength={10} editable={writable && !busy && reward?.status !== 'Claimed'} error={fields.requiredPoints?.[0]} helper={reward?.status === 'Claimed' ? 'Mốc đã tự thưởng nên không đổi được số điểm cần đạt.' : totalPoints === undefined ? 'Lớn hơn 0.' : `Lớn hơn 0. Bạn đang có ${totalPoints} điểm.`} />
    {reward?.status !== 'Claimed' && <Card style={{ backgroundColor: c.infoSurface, borderColor: c.infoSurface }}><View style={uiStyles.row}><AppIcon name="lock" size={20} color={c.info} /><AppText variant="bodySmall" style={{ flex: 1, color: c.info }}>Sau khi tự thưởng, mốc chỉ còn sửa được tên, không đổi được số điểm.</AppText></View></Card>}
    <InlineError message={error} /><Button title="Lưu mốc quà" icon="check" loading={busy} disabled={!writable} onPress={() => void save()} /><Button title="Hủy" variant="ghost" disabled={busy} onPress={close} />
  </Screen></Modal>;
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: Spacing.xs },
  empty: { alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing['2xl'], paddingHorizontal: Spacing.lg },
  emptyIcon: { width: 80, height: 80, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  action: { width: 48, height: 48, borderRadius: Radius.button, alignItems: 'center', justifyContent: 'center' },
  addButton: { width: 48, height: 48, borderRadius: Radius.button, alignItems: 'center', justifyContent: 'center' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, minHeight: 28, paddingHorizontal: Spacing.md, borderRadius: Radius.pill },
});
