import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { ApiError, errorMessage } from '@/api/client';
import { AppText, Button, Card, IconButton, InlineError, Screen, StateView, TextField, uiStyles } from '@/components/ui/app-ui';
import { AppIcon } from '@/components/ui/app-icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { demoAllowed, useSession } from './session';

export default function AuthScreen({ registration = false }: { registration?: boolean }) {
  const c = useTheme();
  const session = useSession();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string[]>>({});
  if (!session.ready) return <Screen notice={false}><StateView status="loading" /></Screen>;
  if (session.mode !== 'signedOut') return <Redirect href="/" />;
  async function submit() {
    if (busy) return;
    const errors: Record<string, string[]> = {};
    if (registration && !name.trim()) errors.fullName = ['Vui lòng nhập họ tên.'];
    if (!email.trim()) errors.email = ['Vui lòng nhập email.'];
    if (!password) errors.password = ['Vui lòng nhập mật khẩu.'];
    else if (registration && password.length < 8) errors.password = ['Mật khẩu cần ít nhất 8 ký tự.'];
    setFields(errors); setError('');
    if (Object.keys(errors).length) return;
    setBusy(true);
    try {
      if (registration) await session.register(name, email, password);
      else await session.signIn(email, password);
      router.replace('/');
    } catch (failure) {
      setError(errorMessage(failure));
      if (failure instanceof ApiError) setFields(failure.fields);
    } finally { setBusy(false); }
  }
  return <Screen notice={false}>
    <View style={[uiStyles.row, { paddingVertical: Spacing.lg }]}>
      <View style={{ backgroundColor: c.primary, padding: 10, borderRadius: Radius.input }}><AppIcon name="book" color={c.onPrimary} /></View>
      <AppText variant="heading">CampusMate</AppText>
    </View>
    <View style={{ gap: Spacing.sm }}>
      <AppText variant="display" accessibilityRole="header">{registration ? 'Bắt đầu một ngày\nhọc tập gọn hơn.' : 'Việc học gọn hơn.\nMỗi ngày nhẹ hơn.'}</AppText>
      <AppText variant="bodySmall" tone="textSecondary">Lịch học, bài tập và thời gian tập trung.</AppText>
    </View>
    <Card style={{ backgroundColor: c.primarySubtle, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20, paddingVertical: 24 }}>
      <View style={{ backgroundColor: c.primary, padding: 20, borderRadius: Radius.button }}><AppIcon name="book" size={36} color={c.onPrimary} /></View>
      <View style={{ gap: Spacing.md }}>
        <View style={{ backgroundColor: c.surface, borderRadius: Radius.input, padding: Spacing.md, flexDirection: 'row', gap: Spacing.sm }}><AppIcon name="check" color={c.primary} size={20} /><AppText variant="caption">Lịch học trong tầm tay</AppText></View>
        <View style={{ backgroundColor: c.surface, borderRadius: Radius.input, padding: Spacing.md, flexDirection: 'row', gap: Spacing.sm }}><AppIcon name="focus" color={c.primary} size={20} /><AppText variant="caption">Tập trung từng chút một</AppText></View>
      </View>
    </Card>
    {registration && <TextField label="Họ tên *" value={name} onChangeText={setName} error={fields.fullName?.[0]} maxLength={100} autoComplete="name" editable={!busy} />}
    <TextField label="Email" value={email} onChangeText={setEmail} placeholder="ban@student.edu.vn" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="username" error={fields.email?.[0]} maxLength={256} editable={!busy} />
    <View>
      <TextField label="Mật khẩu" value={password} onChangeText={setPassword} secureTextEntry={!visible} autoCapitalize="none" autoComplete={registration ? 'new-password' : 'current-password'} textContentType={registration ? 'newPassword' : 'password'} maxLength={128} error={fields.password?.[0]} helper={registration ? 'Ít nhất 8 ký tự.' : undefined} editable={!busy} style={{ paddingRight: 60 }} />
      <View style={{ position: 'absolute', right: 2, top: 30 }}><IconButton name="eye" label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onPress={() => setVisible(value => !value)} bordered={false} /></View>
    </View>
    <InlineError message={error} />
    <Button title={busy ? 'Đang kết nối…' : registration ? 'Tạo tài khoản' : 'Đăng nhập'} onPress={() => void submit()} loading={busy} disabled={!session.isOnline} />
    <View style={{ gap: Spacing.xs, alignItems: 'center' }}>
      <AppText variant="bodySmall" tone="textSecondary">{registration ? 'Bạn đã có tài khoản?' : 'Chưa có tài khoản?'}</AppText>
      <Button title={registration ? 'Đăng nhập' : 'Đăng ký'} variant="ghost" onPress={() => router.replace(registration ? '/sign-in' : '/register')} disabled={busy} />
    </View>
    {demoAllowed && <Button title="Xem giao diện mẫu" variant="secondary" icon="eye" disabled={busy} onPress={() => { session.enterDemo(); router.replace('/'); }} />}
    <AppText variant="caption" tone="textSecondary" style={{ textAlign: 'center', paddingBottom: 16 }}>Chỉ một nơi cho việc học của bạn.</AppText>
  </Screen>;
}
