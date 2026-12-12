import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { errorMessage } from '@/api/client';
import { AppText, Button, Card, InlineError, Screen, ScreenHeader } from '@/components/ui/app-ui';
import { requestExactReminderPermission } from '@/features/reminders/notifications';
import { useThemePreference, type ThemePreference } from '@/theme/provider';
import { useSession } from './session';
export default function SettingsScreen() {
  const { user, mode, signOut } = useSession();
  const { preference, setPreference } = useThemePreference();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const preferences: [ThemePreference, string][] = [['system', 'Theo hệ thống'], ['light', 'Sáng'], ['dark', 'Tối']];
  async function logout() {
    setBusy(true);
    try { await signOut(); router.replace('/sign-in'); }
    catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }
  return <Screen><ScreenHeader title="Cài đặt" onBack={() => router.back()} eyebrow="" />
    <Card><AppText variant="title">{user?.fullName}</AppText><AppText variant="bodySmall" tone="textSecondary">{user?.email}</AppText></Card>
    <Card><AppText variant="title">Giao diện</AppText><AppText variant="bodySmall" tone="textSecondary">Chọn cách CampusMate hiển thị trên thiết bị này.</AppText><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{preferences.map(([value, label]) => <Button key={value} title={label} variant={value === preference ? 'primary' : 'secondary'} onPress={() => setPreference(value)} style={{ flexGrow: 1 }} />)}</View></Card>
    <Card><AppText variant="title">Nhắc nhở</AppText><AppText variant="bodySmall" tone="textSecondary">Lịch học: trước 30 phút. Hạn chót: trước 1 ngày và 2 giờ.</AppText>
      {Platform.OS === 'web' ? <AppText variant="caption" tone="textSecondary">Thông báo trên máy có sẵn trong ứng dụng điện thoại.</AppText> : <>
        <Button title="Mở cài đặt thiết bị" variant="secondary" onPress={() => { void Linking.openSettings().catch(failure => setError(errorMessage(failure))); }} />
        {Platform.OS === 'android' && Platform.Version >= 31 && mode === 'live' && <Button title="Quyền nhắc đúng giờ" variant="secondary" onPress={() => { void requestExactReminderPermission().catch(failure => setError(errorMessage(failure))); }} />}
      </>}
    </Card>
    <InlineError message={error} /><Button title={mode === 'demo' ? 'Thoát chế độ xem mẫu' : 'Đăng xuất'} icon="logout" variant="danger" loading={busy} onPress={() => void logout()} />
    <AppText variant="caption" tone="textSecondary">CampusMate · Blue Study</AppText>
  </Screen>;
}
