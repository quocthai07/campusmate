import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcon, type IconName } from '@/components/ui/app-icon';
import { AppModal as Modal, AppText, Button, InlineError } from '@/components/ui/app-ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function ConfirmSheet({ title, subtitle, message, icon, confirmTitle, confirmIcon, variant = 'primary', cancelTitle = 'Để sau', busy = false, disabled = false, error, onConfirm, onClose }: {
  title: string; subtitle?: string; message: string; icon?: IconName; confirmTitle: string; confirmIcon?: IconName;
  variant?: 'primary' | 'danger'; cancelTitle?: string; busy?: boolean; disabled?: boolean; error?: string;
  onConfirm: () => void; onClose: () => void;
}) {
  const c = useTheme();
  return <Modal visible transparent animationType="slide" onRequestClose={() => { if (!busy) onClose(); }}>
    <View style={styles.backdrop}>
      <Pressable style={[StyleSheet.absoluteFill, styles.scrim]} accessibilityRole="button" accessibilityLabel="Đóng" disabled={busy} onPress={onClose} />
      <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: c.surface }]}>
        <View style={[styles.handle, { backgroundColor: c.border }]} />
        {icon && <View style={[styles.icon, { backgroundColor: c.accentSurface }]}><AppIcon name={icon} size={32} color={c.accentText} /></View>}
        <AppText variant="heading" accessibilityRole="header" style={styles.center}>{title}</AppText>
        {subtitle && <AppText variant="label" tone="primary" style={styles.center}>{subtitle}</AppText>}
        <AppText variant="body" tone="textSecondary" style={styles.center}>{message}</AppText>
        <InlineError message={error} />
        <Button title={confirmTitle} icon={confirmIcon} variant={variant} loading={busy} disabled={disabled} onPress={onConfirm} />
        <Button title={cancelTitle} variant="ghost" disabled={busy} onPress={onClose} />
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  scrim: { backgroundColor: Colors.dark.background, opacity: 0.6 },
  sheet: { borderTopLeftRadius: Radius.sheet, borderTopRightRadius: Radius.sheet, paddingHorizontal: Spacing.gutter, paddingTop: Spacing.md, paddingBottom: Spacing['2xl'], gap: Spacing.lg },
  handle: { width: 40, height: 4, borderRadius: Radius.pill, alignSelf: 'center' },
  icon: { width: 64, height: 64, borderRadius: Radius.card, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  center: { textAlign: 'center' },
});
