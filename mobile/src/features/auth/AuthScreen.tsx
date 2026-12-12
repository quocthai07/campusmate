import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Platform, View } from 'react-native';
import { ApiError, errorMessage } from '@/api/client';
import { forgotPassword, resendVerification, resetPassword } from '@/api/identity';
import { AppIcon } from '@/components/ui/app-icon';
import { AppText, Button, Card, IconButton, InlineError, Screen, StateView, TextField, uiStyles } from '@/components/ui/app-ui';
import { Radius, Sizes, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { googleAvailable } from './google-signin';
import { demoAllowed, useSession } from './session';

const steps = {
  login: { title: 'Đăng nhập', submit: 'Đăng nhập' },
  register: { title: 'Tạo tài khoản', submit: 'Đăng ký' },
  verify: { title: 'Xác thực email', submit: 'Xác thực và đăng nhập' },
  forgot: { title: 'Quên mật khẩu?', submit: 'Gửi mã đặt lại mật khẩu' },
  reset: { title: 'Đặt lại mật khẩu', submit: 'Lưu mật khẩu mới' },
};
type Step = keyof typeof steps;
type Action = 'submit' | 'resend' | 'google';

export default function AuthScreen({ registration = false }: { registration?: boolean }) {
  const c = useTheme();
  const session = useSession();
  const [step, setStep] = useState<Step>(registration ? 'register' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [code, setCode] = useState('');
  const [resendAt, setResendAt] = useState(0);
  const [pending, setPending] = useState<Action | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const busy = pending !== null;
  const enteringCode = step === 'verify' || step === 'reset';
  const hasPassword = step === 'register' || step === 'login' || step === 'reset';
  const isEntry = step === 'login' || step === 'register';

  const changeStep = useCallback((next: Step) => {
    setStep(next);
    setFields({});
    setError('');
    setNotice('');
    setPassword('');
    setVisible(false);
    setCode('');
    setResendAt(0);
  }, []);

  const backToLogin = useCallback(() => {
    if (registration) router.replace('/sign-in');
    else changeStep('login');
  }, [registration, changeStep]);

  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'android' || step === 'login') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!busy) backToLogin();
      return true;
    });
    return () => subscription.remove();
  }, [step, busy, backToLogin]));

  if (!session.ready) return <Screen notice={false}><StateView status="loading" /></Screen>;
  if (session.mode !== 'signedOut') return <Redirect href="/" />;

  function validate() {
    const errors: Record<string, string[]> = {};
    if (step === 'register' && !name.trim()) errors.fullName = ['Vui lòng nhập họ tên.'];
    if (!email.trim()) errors.email = ['Vui lòng nhập email.'];
    if (enteringCode && !/^[0-9]{6}$/.test(code)) errors.code = ['Nhập đủ 6 chữ số trong email.'];
    if (hasPassword && !password) errors.password = ['Vui lòng nhập mật khẩu.'];
    else if (hasPassword && step !== 'login' && password.length < 8) errors.password = ['Mật khẩu cần ít nhất 8 ký tự.'];
    setFields(errors);
    return Object.keys(errors).length === 0;
  }

  async function submitForm() {
    const address = email.trim();
    switch (step) {
      case 'login':
        await session.signIn(address, password);
        break;
      case 'register':
        await session.register(name.trim(), address, password);
        changeStep('verify');
        setResendAt(Date.now() + 60_000);
        break;
      case 'verify':
        await session.verifyEmail(address, code);
        break;
      case 'forgot':
        await forgotPassword(address);
        changeStep('reset');
        setResendAt(Date.now() + 60_000);
        break;
      case 'reset':
        await resetPassword(address, code, password);
        changeStep('login');
        setNotice('Đã đặt lại mật khẩu. Bạn có thể đăng nhập bằng mật khẩu mới.');
        break;
    }
  }

  async function perform(action: Action) {
    if (busy || !session.isOnline) return;
    setError('');
    setNotice('');
    setFields({});
    if (action === 'submit' && !validate()) return;
    setPending(action);
    try {
      if (action === 'google') {
        await session.signInWithGoogle();
      } else if (action === 'resend') {
        if (step === 'verify') await resendVerification(email.trim());
        else await forgotPassword(email.trim());
        setCode('');
        setResendAt(Date.now() + 60_000);
        setNotice('Đã yêu cầu gửi lại mã. Hãy kiểm tra cả thư mục spam.');
      } else {
        await submitForm();
      }
    } catch (failure) {
      if (failure instanceof ApiError) {
        if (step === 'login' && action === 'submit' && failure.code === 'email_not_verified') {
          changeStep('verify');
          return;
        }
        if (failure.code === 'invalid_code') {
          setFields({ code: ['Mã không đúng hoặc đã hết hạn. Hãy kiểm tra email hoặc yêu cầu mã mới.'] });
          return;
        }
        setFields(failure.fields);
      }
      setError(errorMessage(failure));
    } finally {
      setPending(null);
    }
  }

  return <Screen key={step} notice={false}>
    <View style={[uiStyles.row, { paddingVertical: Spacing.lg }]}>
      <View style={{ backgroundColor: c.primary, padding: Spacing.md, borderRadius: Radius.input }}>
        <AppIcon name="book" color={c.onPrimary} />
      </View>
      <AppText variant="heading">CampusMate</AppText>
    </View>
    <View style={{ gap: Spacing.sm }}>
      <AppText variant="display" accessibilityRole="header">{steps[step].title}</AppText>
      {step === 'forgot' && <AppText tone="textSecondary">Nhập email đã đăng ký để nhận mã đặt lại mật khẩu.</AppText>}
      {step === 'register' && <AppText tone="textSecondary">Bạn sẽ nhận mã xác thực qua email sau khi đăng ký.</AppText>}
    </View>
    {enteringCode && <Card style={{ backgroundColor: c.primarySubtle }}>
      <View style={uiStyles.row}>
        <AppIcon name="mail" color={c.primary} size={Sizes.iconSmall} />
        <AppText variant="label">{email.trim()}</AppText>
      </View>
      <AppText variant="bodySmall" tone="textSecondary">
        {step === 'verify' ? 'Nhập mã trong email xác thực. Nếu chưa nhận được, hãy chọn gửi lại mã.'
          : 'Nếu email này đã đăng ký, bạn sẽ nhận được mã đặt lại mật khẩu.'}
      </AppText>
    </Card>}
    {notice && <AppText accessibilityLiveRegion="polite" tone="success">{notice}</AppText>}
    <View style={{ gap: Spacing.lg }}>
      {step === 'register' && <TextField label="Họ tên" value={name} onChangeText={setName} error={fields.fullName?.[0]}
        maxLength={100} autoComplete="name" editable={!busy} />}
      {enteringCode ? <TextField label="Mã xác thực" helper="Mã gồm 6 chữ số và có hiệu lực trong 10 phút."
        value={code} onChangeText={text => setCode(text.replace(/[^0-9]/g, '').slice(0, 6))}
        autoComplete="one-time-code" keyboardType="number-pad" textContentType="oneTimeCode"
        error={fields.code?.[0]} editable={!busy} style={{ fontSize: 20, letterSpacing: 6, textAlign: 'center' }} />
        : <TextField label="Email" value={email} onChangeText={setEmail} placeholder="ban@student.edu.vn"
          keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email"
          textContentType="username" error={fields.email?.[0]} maxLength={256} editable={!busy} />}
      {hasPassword && <View>
        <TextField label={step === 'reset' ? 'Mật khẩu mới' : 'Mật khẩu'} value={password} onChangeText={setPassword}
          secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false} editable={!busy}
          autoComplete={step === 'login' ? 'current-password' : 'new-password'}
          textContentType={step === 'login' ? 'password' : 'newPassword'} maxLength={128}
          error={fields.newPassword?.[0] ?? fields.password?.[0]} helper={step === 'login' ? undefined : 'Ít nhất 8 ký tự.'}
          style={{ paddingRight: Sizes.touchTarget + Spacing.md }} />
        <View style={{ position: 'absolute', right: 2, top: 30 }}>
          <IconButton name="eye" label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onPress={() => setVisible(value => !value)} bordered={false} />
        </View>
      </View>}
      {step === 'login' && <Button title="Quên mật khẩu?" variant="ghost" style={{ alignSelf: 'flex-end' }}
        disabled={busy} onPress={() => changeStep('forgot')} />}
      <InlineError message={session.isOnline ? error : 'Bạn đang ngoại tuyến. Hãy kết nối mạng để tiếp tục.'} />
      <Button title={steps[step].submit} onPress={() => void perform('submit')} loading={pending === 'submit'}
        disabled={!session.isOnline || (busy && pending !== 'submit')} />
      {isEntry && googleAvailable && <Button title="Tiếp tục với Google" variant="secondary"
        onPress={() => void perform('google')} loading={pending === 'google'}
        disabled={!session.isOnline || (busy && pending !== 'google')} />}
      {enteringCode && <ResendButton key={resendAt} availableAt={resendAt} loading={pending === 'resend'}
        disabled={!session.isOnline || busy} onPress={() => void perform('resend')} />}
    </View>
    {isEntry ? <View style={[uiStyles.row, { justifyContent: 'center', flexWrap: 'wrap' }]}>
      <AppText variant="bodySmall" tone="textSecondary">{registration ? 'Bạn đã có tài khoản?' : 'Chưa có tài khoản?'}</AppText>
      <Button title={registration ? 'Đăng nhập' : 'Đăng ký'} variant="ghost"
        onPress={() => router.replace(registration ? '/sign-in' : '/register')} disabled={busy} />
    </View> : <Button title="Về đăng nhập" variant="ghost" icon="back" onPress={backToLogin} disabled={busy} />}
    {step === 'login' && demoAllowed && <Button title="Xem giao diện mẫu" variant="secondary" icon="eye" disabled={busy}
      onPress={() => session.enterDemo()} />}
  </Screen>;
}

function ResendButton({ availableAt, loading, disabled, onPress }: {
  availableAt: number; loading: boolean; disabled: boolean; onPress: () => void;
}) {
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.ceil((availableAt - Date.now()) / 1000)));
  useEffect(() => {
    if (availableAt <= Date.now()) return;
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((availableAt - Date.now()) / 1000));
      setSeconds(remaining);
      if (remaining === 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [availableAt]);
  return <Button title={seconds > 0 ? 'Gửi lại mã sau ' + seconds + ' giây' : 'Gửi lại mã'} variant="secondary"
    onPress={onPress} loading={loading} disabled={disabled || seconds > 0} />;
}
