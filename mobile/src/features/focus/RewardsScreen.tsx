import { router } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';

import { getCacheNamespace } from '@/api/cache';
import { ApiError, errorMessage } from '@/api/client';
import { demoFocus } from '@/api/demo';
import { claimReward, deleteReward, loadFocus, saveReward, type FocusBundle, type Reward } from '@/api/focus';
import { AppIcon } from '@/components/ui/app-icon';
import { AppModal as Modal, AppText, Badge, Button, Card, IconButton, InlineError, Screen, ScreenHeader, StateView, TextField, uiStyles } from '@/components/ui/app-ui';
import { Spacing } from '@/constants/theme';
import { useSession } from '@/features/auth/session';
import { useResource } from '@/hooks/use-resource';
import { useTheme } from '@/hooks/use-theme';

const rewardLabels: Record<Reward['status'], string> = { Locked: 'Chưa đạt', Unlocked: 'Đã mở', Claimed: 'Đã tự thưởng' };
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
      right={<IconButton name="plus" label="Thêm mốc quà" disabled={!writable || !bundle || busy} onPress={() => { setMessage(undefined); setEditor({}); }} />} />
    {!bundle ? <StateView status={resource.loading ? 'loading' : 'error'} title={resource.loading ? 'Đang tải mốc quà' : 'Chưa thể tải các mốc quà'} message={resource.error} onRetry={resource.loading ? undefined : resource.reload} /> : <>
      {resource.error && <><InlineError message={resource.error} /><Button title="Thử tải lại" variant="secondary" icon="refresh" onPress={resource.reload} /></>}
      {!isOnline && resource.cachedAt && <AppText variant="caption" tone="textSecondary">Dữ liệu cập nhật: {new Date(resource.cachedAt).toLocaleString('vi-VN', { timeZone: user?.timeZoneId ?? 'Asia/Ho_Chi_Minh' })}</AppText>}
      <Card style={{ backgroundColor: c.accentSurface }}>
        <View style={uiStyles.between}><View style={{ gap: Spacing.xs }}><AppText variant="caption" tone="accentText">ĐIỂM TÍCH LŨY</AppText><AppText variant="display" tone="accentText">{bundle.points.totalPoints} điểm</AppText></View><AppIcon name="gift" size={32} color={c.accentText} /></View>
        <AppText variant="bodySmall" tone="accentText">Tự thưởng không trừ điểm. Bạn tiếp tục tích lũy tới mốc kế tiếp.</AppText>
        {bundle.points.nextReward && <AppText variant="bodySmall" tone="accentText">Còn {bundle.points.nextReward.missingPoints} điểm tới “{bundle.points.nextReward.name}”.</AppText>}
      </Card>
      {message && <Card style={{ backgroundColor: c.successSurface }}><AppText variant="bodySmall" tone="success" accessibilityLiveRegion="polite">{message}</AppText></Card>}
      {!confirmation && <InlineError message={error} />}
      {bundle.rewards.length === 0 ? <StateView status="empty" title="Chưa có mốc quà" message="Đặt một phần thưởng để thêm động lực cho mỗi phiên tập trung."
        action={<Button title="Thêm mốc quà đầu tiên" icon="plus" disabled={!writable} onPress={() => setEditor({})} />} /> : bundle.rewards.map(reward => <Card key={reward.id}>
          <View style={uiStyles.between}><Badge label={rewardLabels[reward.status]} tone={reward.status === 'Claimed' ? 'success' : reward.status === 'Unlocked' ? 'warning' : 'neutral'} /><AppIcon name="gift" color={reward.status === 'Locked' ? c.textSecondary : c.primary} /></View>
          <AppText variant="title">{reward.name}</AppText>
          <AppText variant="heading" tone="primary">Mốc {reward.requiredPoints} điểm</AppText>
          <AppText variant="bodySmall" tone="textSecondary">{reward.status === 'Locked' ? `Còn thiếu ${reward.missingPoints} điểm.` : reward.status === 'Unlocked' ? 'Bạn đã đạt mốc này. Hãy tự thưởng cho mình.' : reward.claimedAt ? `Đã tự thưởng ngày ${new Date(reward.claimedAt).toLocaleDateString('vi-VN', { timeZone: user?.timeZoneId ?? 'Asia/Ho_Chi_Minh' })}.` : 'Mốc quà đã được xác nhận.'}</AppText>
          {reward.status === 'Unlocked' && <Button title="Xác nhận đã tự thưởng" icon="check" disabled={!writable || busy} onPress={() => confirm({ kind: 'claim', reward })} />}
          {reward.status === 'Claimed' && <Button title="Đã tự thưởng" icon="check" disabled onPress={() => undefined} />}
          <View style={[uiStyles.row, { flexWrap: 'wrap' }]}>
            <Button title="Sửa mốc quà" variant="secondary" disabled={!writable || busy} onPress={() => { setError(undefined); setEditor({ reward }); }} />
            <Button title="Xóa" variant="danger" disabled={!writable || busy} onPress={() => confirm({ kind: 'delete', reward })} />
          </View>
        </Card>)}
    </>}
    {editor && <RewardEditor reward={editor.reward} writable={writable} close={() => setEditor(undefined)} saved={() => { setEditor(undefined); setMessage('Đã lưu mốc quà.'); resource.reload(); }} />}
    {confirmation && <Modal visible animationType="slide" onRequestClose={() => { if (!busy) setConfirmation(undefined); }}><Screen notice={false}>
      <ScreenHeader title={confirmation.kind === 'claim' ? 'Xác nhận tự thưởng' : 'Xóa mốc quà?'} eyebrow="" onBack={busy ? undefined : () => setConfirmation(undefined)} />
      <Card><AppText variant="title">{confirmation.reward.name}</AppText><AppText variant="bodySmall" tone="textSecondary">{confirmation.kind === 'claim' ? 'Bạn xác nhận đã tự thưởng cho mình. Mốc này chỉ được ghi nhận một lần và tổng điểm không bị trừ.' : 'Mốc quà này sẽ bị xóa. Tổng điểm tập trung của bạn vẫn được giữ nguyên.'}</AppText></Card>
      <InlineError message={error} />
      <Button title={confirmation.kind === 'claim' ? 'Xác nhận đã tự thưởng' : 'Xóa mốc quà'} variant={confirmation.kind === 'claim' ? 'primary' : 'danger'} loading={busy} disabled={!writable} onPress={() => void confirmAction()} />
      <Button title="Hủy" variant="ghost" disabled={busy} onPress={() => setConfirmation(undefined)} />
    </Screen></Modal>}
  </Screen>;
}

function RewardEditor({ reward, writable, close, saved }: { reward?: Reward; writable: boolean; close: () => void; saved: () => void }) {
  const [name, setName] = useState(reward?.name ?? '');
  const [points, setPoints] = useState(reward ? String(reward.requiredPoints) : '50');
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  async function save() {
    if (!writable || busyRef.current) return;
    const errors: Record<string, string[]> = {};
    if (!name.trim() || name.trim().length > 200) errors.name = ['Nhập tên phần thưởng, tối đa 200 ký tự.'];
    if (!/^\d+$/.test(points) || Number(points) <= 0 || Number(points) > 2_147_483_647) errors.requiredPoints = ['Nhập số điểm nguyên lớn hơn 0, tối đa 2.147.483.647.'];
    setFields(errors); setError(undefined);
    if (Object.keys(errors).length) return;
    busyRef.current = true; setBusy(true);
    try { await saveReward({ name: name.trim(), requiredPoints: Number(points) }, reward?.id); saved(); }
    catch (failure) { setError(errorMessage(failure)); if (failure instanceof ApiError) setFields(failure.fields); }
    finally { busyRef.current = false; setBusy(false); }
  }
  return <Modal visible animationType="slide" onRequestClose={() => { if (!busy) close(); }}><Screen notice={false}>
    <ScreenHeader title={reward ? 'Sửa mốc quà' : 'Thêm mốc quà'} subtitle="Chọn điều khiến bạn muốn tiến thêm một chút." eyebrow="" onBack={busy ? undefined : close} />
    <TextField label="Tên phần thưởng *" value={name} onChangeText={setName} placeholder="Ví dụ: Một ly cà phê" maxLength={200} editable={writable && !busy} error={fields.name?.[0]} />
    <TextField label="Số điểm cần đạt *" value={points} onChangeText={setPoints} keyboardType="number-pad" maxLength={10} editable={writable && !busy && reward?.status !== 'Claimed'} error={fields.requiredPoints?.[0]} helper={reward?.status === 'Claimed' ? 'Mốc đã tự thưởng nên không đổi được số điểm cần đạt.' : 'Điểm được giữ nguyên khi bạn xác nhận tự thưởng.'} />
    <InlineError message={error} /><Button title="Lưu mốc quà" icon="check" loading={busy} disabled={!writable} onPress={() => void save()} /><Button title="Hủy" variant="ghost" disabled={busy} onPress={close} />
  </Screen></Modal>;
}
