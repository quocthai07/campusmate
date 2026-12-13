import { useState, type PropsWithChildren, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type ModalProps, type TextInputProps, type TextProps, type ViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { useIsFocused } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Fonts, MaxContentWidth, Radius, Spacing, Typography, type ThemeColor } from '@/constants/theme';
import { useSession } from '@/features/auth/session';
import { useTheme } from '@/hooks/use-theme';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { AppIcon, type IconName } from './app-icon';

type TextVariant = 'display' | 'heading' | 'title' | 'body' | 'bodySmall' | 'label' | 'caption' | 'timer';
export function AppText({ variant = 'body', tone = 'text', style, ...props }: TextProps & { variant?: TextVariant; tone?: ThemeColor }) {
  const c = useTheme();
  const type = Typography[variant];
  const family = type.fontWeight >= 700 ? Fonts.bold : type.fontWeight >= 600 ? Fonts.semibold : type.fontWeight >= 500 ? Fonts.medium : Fonts.sans;
  return <Text {...props} style={[{ fontFamily: family, fontSize: type.fontSize, lineHeight: type.lineHeight, color: c[tone], flexShrink: 1 }, style]} />;
}
export function Card({ style, ...props }: ViewProps) {
  const c = useTheme();
  return <View {...props} style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }, style]} />;
}
export function Button({ title, onPress, variant = 'primary', icon, disabled = false, loading = false, style }: {
  title: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; icon?: IconName; disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const c = useTheme();
  const inactive = disabled || loading;
  const bg = disabled ? c.disabledSurface : variant === 'primary' ? c.primary : variant === 'danger' ? c.errorSurface : variant === 'ghost' ? 'transparent' : c.surface;
  const fg = disabled ? c.onDisabled : variant === 'primary' ? c.onPrimary : variant === 'danger' ? c.error : c.primary;
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: inactive, busy: loading }} disabled={inactive} onPress={onPress}
    style={({ pressed }) => [styles.button, { backgroundColor: pressed && variant === 'primary' ? c.primaryPressed : bg, borderColor: variant === 'secondary' ? c.controlBorder : bg, opacity: pressed && variant !== 'primary' ? 0.75 : 1 }, style]}>
    {loading ? <ActivityIndicator color={fg} /> : icon ? <AppIcon name={icon} size={20} color={fg} /> : null}
    <AppText variant="label" style={{ color: fg, textAlign: 'center' }}>{title}</AppText>
  </Pressable>;
}
export function IconButton({ name, label, onPress, disabled = false, bordered = true }: { name: IconName; label: string; onPress: () => void; disabled?: boolean; bordered?: boolean }) {
  const c = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} onPress={onPress} disabled={disabled}
    style={({ pressed }) => [styles.iconButton, { borderColor: bordered ? c.border : 'transparent', backgroundColor: bordered ? c.surface : 'transparent', opacity: disabled ? 0.4 : pressed ? 0.65 : 1 }]}>
    <AppIcon name={name} color={c.text} />
  </Pressable>;
}
export function ImeTextInput({ value, onChangeText, keyboardType, secureTextEntry, ...props }: TextInputProps) {
  // Trên Android (Fabric), truyền controlled `value` ngược về EditText khi đang gõ Telex/VNI
  // có thể xóa composing span và làm gãy dấu tiếng Việt. Giữ uncontrolled khi người dùng tự gõ,
  // chỉ đồng bộ lại khi `value` thay đổi từ bên ngoài (chọn combo box, preset, reset form).
  const useUncontrolledAndroid =
    Platform.OS === 'android' &&
    typeof value === 'string' &&
    !secureTextEntry &&
    (!keyboardType || keyboardType === 'default');

  // Cập nhật bản gõ cùng lượt render với form. So sánh ref trong effect có
  // thể nhầm phím kế tiếp với thao tác đặt lại form và làm mất con trỏ.
  const [input, setInput] = useState(() => ({ seed: value, typed: value, revision: 0 }));
  if (useUncontrolledAndroid && value !== input.typed) {
    setInput({ seed: value, typed: value, revision: input.revision + 1 });
  }

  if (!useUncontrolledAndroid) {
    return (
      <TextInput
        {...props}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
      />
    );
  }

  return (
    <TextInput
      {...props}
      key={input.revision}
      defaultValue={input.seed}
      keyboardType={keyboardType}
      secureTextEntry={secureTextEntry}
      onChangeText={next => {
        setInput(current => ({ ...current, typed: next }));
        onChangeText?.(next);
      }}
    />
  );
}

export function TextField({ label, helper, error, style, ...props }: TextInputProps & { label: string; helper?: string; error?: string }) {
  const c = useTheme();
  return <View style={{ gap: Spacing.sm, flexShrink: 1 }}>
    <AppText variant="label">{label}</AppText>
    <ImeTextInput {...props} accessibilityLabel={label} placeholderTextColor={c.textMuted}
      style={[styles.input, { borderColor: error ? c.error : c.controlBorder, color: c.text, backgroundColor: c.surface, fontFamily: Fonts.sans }, style]} />
    {error ? <AppText variant="caption" tone="error" accessibilityLiveRegion="polite">{error}</AppText> : helper ? <AppText variant="caption" tone="textSecondary">{helper}</AppText> : null}
  </View>;
}
export function SessionNotice({ cachedAt }: { cachedAt?: string }) {
  const { mode, isOnline, user } = useSession();
  const c = useTheme();
  if (mode !== 'demo' && isOnline && !cachedAt) return null;
  const cachedLabel = cachedAt ? (isOnline ? 'Chỉ xem · Dữ liệu đã tải lúc ' : 'Ngoại tuyến · Dữ liệu đã tải lúc ') + new Date(cachedAt).toLocaleString('vi-VN', { timeZone: user?.timeZoneId ?? 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : undefined;
  return <View style={[styles.notice, { backgroundColor: mode === 'demo' ? c.infoSurface : c.warningSurface }]}>
    <AppIcon name={mode === 'demo' ? 'info' : 'cloudOff'} size={20} color={mode === 'demo' ? c.info : c.warning} />
    <AppText variant="caption" tone={mode === 'demo' ? 'info' : 'warning'}>{mode === 'demo' ? 'Dữ liệu mẫu · Chỉ để xem giao diện' : cachedLabel ?? 'Bạn đang ngoại tuyến · Chỉ xem dữ liệu đã tải'}</AppText>
  </View>;
}
export function Screen({ children, scroll = true, notice = true, refreshing = false, onRefresh, style, cachedAt }: PropsWithChildren<{
  scroll?: boolean; notice?: boolean; refreshing?: boolean; onRefresh?: () => void; style?: StyleProp<ViewStyle>; cachedAt?: string;
}>) {
  const c = useTheme();
  const focused = useIsFocused();
  return <SafeAreaView edges={['top', 'left', 'right']} aria-hidden={!focused} accessibilityElementsHidden={!focused} importantForAccessibility={focused ? 'auto' : 'no-hide-descendants'} style={[styles.screen, { backgroundColor: c.background }, style]}>
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content} refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} /> : undefined}>
        {notice && <SessionNotice cachedAt={cachedAt} />}{children}
      </ScrollView> : <View style={styles.screen}>{notice && <View style={styles.noticeInset}><SessionNotice cachedAt={cachedAt} /></View>}{children}</View>}
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
export function AppModal(props: ModalProps) {
  const reduced = useReducedMotion();
  return <Modal {...props} animationType={reduced ? 'none' : props.animationType} />;
}
export function ScreenHeader({ title, subtitle, right, onBack, eyebrow = 'CAMPUSMATE' }: { title: string; subtitle?: string; right?: ReactNode; onBack?: () => void; eyebrow?: string }) {
  return <View style={{ gap: Spacing.sm }}>
    {eyebrow ? <AppText variant="caption" tone="primary" style={{ letterSpacing: 1 }}>{eyebrow}</AppText> : null}
    <View style={styles.row}>
      {onBack && <IconButton name="back" label="Quay lại" onPress={onBack} bordered={false} />}
      <AppText variant={onBack ? 'title' : 'display'} accessibilityRole="header" style={{ flex: 1 }}>{title}</AppText>{right}
    </View>
    {subtitle && <AppText variant="bodySmall" tone="textSecondary">{subtitle}</AppText>}
  </View>;
}
export function Badge({ label, tone = 'info' }: { label: string; tone?: 'info' | 'success' | 'warning' | 'error' | 'neutral' }) {
  const c = useTheme();
  const fg = tone === 'neutral' ? c.textSecondary : c[tone];
  const bg = tone === 'neutral' ? c.surfaceSecondary : c[`${tone}Surface`];
  return <View style={[styles.badge, { backgroundColor: bg }]}><AppText variant="caption" style={{ color: fg }}>{label}</AppText></View>;
}
export function ProgressBar({ value, color }: { value: number; color?: string }) {
  const c = useTheme();
  const shown = Math.min(100, Math.max(0, value));
  return <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: shown }} style={{ height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: c.surfaceSecondary }}>
    <View style={{ height: 6, width: `${shown}%`, borderRadius: 3, backgroundColor: color ?? c.primary }} />
  </View>;
}
export function StateView({ status, title, message, onRetry, action }: { status: 'loading' | 'error' | 'empty'; title?: string; message?: string; onRetry?: () => void; action?: ReactNode }) {
  const c = useTheme();
  return <Card style={{ alignItems: 'center', gap: Spacing.lg, paddingVertical: Spacing['2xl'] }}>
    {status === 'loading' ? <ActivityIndicator color={c.primary} size="large" accessibilityLabel="Đang tải dữ liệu" /> : <View style={[styles.stateIcon, { backgroundColor: status === 'error' ? c.errorSurface : c.primarySubtle }]}><AppIcon name={status === 'error' ? 'info' : 'tasks'} color={status === 'error' ? c.error : c.primary} size={28} /></View>}
    <AppText variant="title" style={{ textAlign: 'center' }}>{title ?? (status === 'loading' ? 'Đang tải dữ liệu' : status === 'error' ? 'Chưa thể tải dữ liệu' : 'Chưa có nội dung')}</AppText>
    {message && <AppText variant="bodySmall" tone="textSecondary" style={{ textAlign: 'center' }}>{message}</AppText>}
    {onRetry && <Button title="Thử lại" icon="refresh" onPress={onRetry} />}{action}
  </Card>;
}
export function InlineError({ message }: { message?: string }) {
  const c = useTheme();
  return message ? <View style={[styles.notice, { backgroundColor: c.errorSurface }]}><AppIcon name="info" size={20} color={c.error} /><AppText variant="bodySmall" tone="error" accessibilityLiveRegion="polite">{message}</AppText></View> : null;
}
export const uiStyles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 12 }, between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 } });
const styles = StyleSheet.create({
  screen: { flex: 1 }, content: { flexGrow: 1, gap: Spacing.xl, padding: Spacing.gutter, paddingBottom: Spacing['2xl'], width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  card: { padding: Spacing.lg, borderRadius: Radius.card, borderWidth: 1, gap: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  button: { minHeight: 52, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, borderRadius: Radius.button, borderWidth: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: Spacing.sm },
  iconButton: { width: 48, height: 48, borderRadius: Radius.button, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 52, borderWidth: 1, borderRadius: Radius.input, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, fontSize: 16, lineHeight: 24 },
  notice: { padding: Spacing.md, borderRadius: Radius.input, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  noticeInset: { paddingHorizontal: Spacing.gutter, paddingTop: Spacing.sm },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, alignSelf: 'flex-start' },
  stateIcon: { padding: 20, borderRadius: 20 },
});
