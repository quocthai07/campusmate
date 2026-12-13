import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AppIcon } from './app-icon';
import { AppModal, AppText, Button, IconButton, ImeTextInput, uiStyles } from './app-ui';
import {
  CALENDAR_WEEKDAYS,
  PICKER_HOURS,
  PICKER_MINUTES,
  buildCalendarMonth,
  buildTaskDatePresets,
  isoToDisplayDate,
  parseFlexibleDateToIso,
  parseTimeParts,
  todayIsoInZone,
  type DatePreset,
} from './date-time-combo-helpers';

export type ComboOption = {
  value: string;
  label: string;
  detail?: string;
};

export function DatePickerModal({
  visible,
  title,
  valueIso,
  todayIso,
  presets,
  allowClear = false,
  onSelectIso,
  onClear,
  onClose,
}: {
  visible: boolean;
  title: string;
  valueIso: string | null;
  todayIso: string;
  presets?: DatePreset[];
  allowClear?: boolean;
  onSelectIso: (iso: string) => void;
  onClear?: () => void;
  onClose: () => void;
}) {
  const c = useTheme();
  const initialIso = valueIso ?? todayIso;
  const [typedDate, setTypedDate] = useState(valueIso ? isoToDisplayDate(valueIso) : '');
  const [invalid, setInvalid] = useState(false);
  function applyDate() {
    const iso = parseFlexibleDateToIso(typedDate);
    if (!iso) return setInvalid(true);
    onSelectIso(iso);
    onClose();
  }
  const [cursor, setCursor] = useState(() => ({
    year: Number(initialIso.slice(0, 4)),
    month: Number(initialIso.slice(5, 7)) - 1,
  }));

  const cells = useMemo(() => buildCalendarMonth(cursor.year, cursor.month), [cursor.year, cursor.month]);
  const quickPresets = presets ?? buildTaskDatePresets(todayIso);

  function shiftMonth(delta: number) {
    setCursor(current => {
      const next = new Date(Date.UTC(current.year, current.month + delta, 1));
      return { year: next.getUTCFullYear(), month: next.getUTCMonth() };
    });
  }

  return (
    <AppModal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: c.surface, borderColor: c.border }]}>
          <ScrollView contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="always">
            <View style={uiStyles.between}>
              <AppText variant="title" accessibilityRole="header">{title}</AppText>
              <IconButton name="close" label="Đóng hộp chọn ngày" onPress={onClose} bordered={false} />
            </View>

            <View style={styles.footerRow}>
              <ImeTextInput
                accessibilityLabel="Nhập ngày"
                placeholder="DD/MM/YYYY"
                placeholderTextColor={c.textMuted}
                maxLength={10}
                value={typedDate}
                onChangeText={text => { setTypedDate(text); setInvalid(false); }}
                onSubmitEditing={applyDate}
                returnKeyType="done"
                style={[styles.comboInput, styles.typedDate, { color: c.text, fontFamily: Fonts.sans, borderColor: invalid ? c.error : c.controlBorder }]}
              />
              <Button title="Áp dụng" onPress={applyDate} />
            </View>
            {invalid && <AppText tone="error" variant="caption" accessibilityLiveRegion="polite">
              Nhập ngày hợp lệ theo DD/MM/YYYY hoặc YYYY-MM-DD.
            </AppText>}
            <View style={styles.chipWrap}>
              {quickPresets.map(preset => {
                const selected = valueIso === preset.iso;
                return (
                  <Pressable
                    key={preset.label}
                    accessibilityRole="button"
                    accessibilityLabel={`${preset.label} (${isoToDisplayDate(preset.iso)})`}
                    onPress={() => {
                      onSelectIso(preset.iso);
                      onClose();
                    }}
                    style={({ pressed }) => [
                      styles.presetChip,
                      {
                        borderColor: selected ? c.primary : c.controlBorder,
                        backgroundColor: selected ? c.primarySubtle : c.surfaceSecondary,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}>
                    <AppText variant="caption" tone={selected ? 'primary' : 'text'}>
                      {preset.label} · {isoToDisplayDate(preset.iso).slice(0, 5)}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            <View style={uiStyles.between}>
              <IconButton name="back" label="Tháng trước" onPress={() => shiftMonth(-1)} />
              <AppText variant="label">Tháng {cursor.month + 1} / {cursor.year}</AppText>
              <IconButton name="chevron" label="Tháng sau" onPress={() => shiftMonth(1)} />
            </View>

            <View style={styles.calendarGrid}>
              {CALENDAR_WEEKDAYS.map(day => (
                <View key={day} style={styles.calendarCell}>
                  <AppText variant="caption" tone="textSecondary" style={styles.centerText}>{day}</AppText>
                </View>
              ))}
              {cells.map(cell => {
                const selected = valueIso === cell.iso;
                const isToday = todayIso === cell.iso;
                return (
                  <Pressable
                    key={cell.iso}
                    accessibilityRole="button"
                    accessibilityLabel={isoToDisplayDate(cell.iso)}
                    accessibilityState={{ selected }}
                    onPress={() => {
                      onSelectIso(cell.iso);
                      onClose();
                    }}
                    style={({ pressed }) => [
                      styles.calendarCell,
                      styles.calendarDayButton,
                      selected && { backgroundColor: c.primary },
                      !selected && isToday && { borderWidth: 1.5, borderColor: c.primary, backgroundColor: c.primarySubtle },
                      pressed && styles.pressed,
                    ]}>
                    <AppText
                      variant="bodySmall"
                      tone={selected ? 'onPrimary' : !cell.inMonth ? 'textMuted' : isToday ? 'primary' : 'text'}
                      style={styles.centerText}>
                      {cell.day}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.footerRow}>
              {allowClear && onClear && (
                <Button
                  title="Xóa ngày"
                  variant="ghost"
                  onPress={() => {
                    onClear();
                    onClose();
                  }}
                  style={styles.flexOne}
                />
              )}
              <Button title="Đóng" variant="secondary" onPress={onClose} style={styles.flexOne} />
            </View>
          </ScrollView>
        </View>
      </View>
    </AppModal>
  );
}

export function DateComboField({
  label,
  value,
  onChangeText,
  helper,
  error,
  placeholder = 'DD/MM/YYYY',
  disabled = false,
  timeZone,
  presets,
  allowClear = false,
}: {
  label: string;
  value: string;
  onChangeText: (next: string) => void;
  helper?: string;
  error?: string;
  placeholder?: string;
  disabled?: boolean;
  timeZone?: string;
  presets?: DatePreset[];
  allowClear?: boolean;
}) {
  const c = useTheme();
  const [open, setOpen] = useState(false);
  const todayIso = todayIsoInZone(new Date(), timeZone);
  const selectedIso = parseFlexibleDateToIso(value);

  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <View
        style={[
          styles.comboBox,
          {
            borderColor: error ? c.error : c.controlBorder,
            backgroundColor: disabled ? c.disabledSurface : c.surface,
          },
        ]}>
        <ImeTextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={c.textMuted}
          editable={!disabled}
          maxLength={10}
          style={[styles.comboInput, { color: disabled ? c.onDisabled : c.text, fontFamily: Fonts.sans }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Chọn ${label} từ lịch`}
          disabled={disabled}
          onPress={() => setOpen(true)}
          style={({ pressed }) => [
            styles.comboTrigger,
            {
              borderLeftColor: c.border,
              backgroundColor: c.primarySubtle,
              opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
            },
          ]}>
          <AppIcon name="calendar" size={18} color={c.primary} />
          <AppIcon name="down" size={14} color={c.primary} />
        </Pressable>
      </View>
      {error ? (
        <AppText variant="caption" tone="error" accessibilityLiveRegion="polite">{error}</AppText>
      ) : helper ? (
        <AppText variant="caption" tone="textSecondary">{helper}</AppText>
      ) : null}

      {open && (
        <DatePickerModal
          visible={open}
          title={label}
          valueIso={selectedIso}
          todayIso={todayIso}
          presets={presets}
          allowClear={allowClear}
          onSelectIso={iso => onChangeText(isoToDisplayDate(iso))}
          onClear={() => onChangeText('')}
          onClose={() => setOpen(false)}
        />
      )}
    </View>
  );
}

export function TimeComboField({
  label,
  value,
  onChangeText,
  helper,
  error,
  placeholder = 'HH:mm',
  disabled = false,
  presets,
  allowClear = false,
}: {
  label: string;
  value: string;
  onChangeText: (next: string) => void;
  helper?: string;
  error?: string;
  placeholder?: string;
  disabled?: boolean;
  presets: readonly string[];
  allowClear?: boolean;
}) {
  const c = useTheme();
  const [open, setOpen] = useState(false);
  const parsed = parseTimeParts(value);
  const [pickedHour, setPickedHour] = useState(parsed?.hour ?? '08');
  const [pickedMinute, setPickedMinute] = useState(parsed?.minute ?? '00');

  function openModal() {
    const current = parseTimeParts(value);
    setPickedHour(current?.hour ?? '08');
    setPickedMinute(current?.minute ?? '00');
    setOpen(true);
  }

  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <View
        style={[
          styles.comboBox,
          {
            borderColor: error ? c.error : c.controlBorder,
            backgroundColor: disabled ? c.disabledSurface : c.surface,
          },
        ]}>
        <ImeTextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={c.textMuted}
          editable={!disabled}
          maxLength={8}
          style={[styles.comboInput, { color: disabled ? c.onDisabled : c.text, fontFamily: Fonts.sans }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Chọn ${label} từ danh sách giờ`}
          disabled={disabled}
          onPress={openModal}
          style={({ pressed }) => [
            styles.comboTrigger,
            {
              borderLeftColor: c.border,
              backgroundColor: c.primarySubtle,
              opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
            },
          ]}>
          <AppIcon name="clock" size={18} color={c.primary} />
          <AppIcon name="down" size={14} color={c.primary} />
        </Pressable>
      </View>
      {error ? (
        <AppText variant="caption" tone="error" accessibilityLiveRegion="polite">{error}</AppText>
      ) : helper ? (
        <AppText variant="caption" tone="textSecondary">{helper}</AppText>
      ) : null}

      {open && (
        <AppModal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
          <View style={styles.backdrop}>
            <View style={[styles.sheet, { backgroundColor: c.surface, borderColor: c.border }]}>
              <ScrollView contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled">
                <View style={uiStyles.between}>
                  <AppText variant="title" accessibilityRole="header">{label}</AppText>
                  <IconButton name="close" label="Đóng hộp chọn giờ" onPress={() => setOpen(false)} bordered={false} />
                </View>

                <AppText variant="caption" tone="textSecondary">Chọn nhanh giờ mẫu</AppText>
                <View style={styles.chipWrap}>
                  {presets.map(preset => {
                    const selected = parsed && parsed.hour + ':' + parsed.minute === preset;
                    return (
                      <Pressable
                        key={preset}
                        accessibilityRole="button"
                        onPress={() => {
                          onChangeText(preset);
                          setOpen(false);
                        }}
                        style={({ pressed }) => [
                          styles.presetChip,
                          {
                            borderColor: selected ? c.primary : c.controlBorder,
                            backgroundColor: selected ? c.primarySubtle : c.surfaceSecondary,
                            opacity: pressed ? 0.75 : 1,
                          },
                        ]}>
                        <AppText variant="label" tone={selected ? 'primary' : 'text'}>{preset}</AppText>
                      </Pressable>
                    );
                  })}
                </View>

                <AppText variant="caption" tone="textSecondary">
                  Hoặc chọn chính xác: {pickedHour}:{pickedMinute}
                </AppText>
                <View style={styles.timeColumns}>
                  <View style={styles.timeColumn}>
                    <AppText variant="caption" tone="textSecondary" style={styles.centerText}>Giờ</AppText>
                    <ScrollView nestedScrollEnabled style={[styles.wheelList, { borderColor: c.border, backgroundColor: c.surfaceSecondary }]}>
                      {PICKER_HOURS.map(hour => {
                        const active = pickedHour === hour;
                        return (
                          <Pressable
                            key={hour}
                            accessibilityRole="button"
                            accessibilityLabel={hour + ' giờ'}
                            accessibilityState={{ selected: active }}
                            onPress={() => setPickedHour(hour)}
                            style={[styles.wheelItem, active && { backgroundColor: c.primary }]}>
                            <AppText variant="label" tone={active ? 'onPrimary' : 'text'} style={styles.centerText}>
                              {hour}
                            </AppText>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  </View>

                  <View style={styles.timeColumn}>
                    <AppText variant="caption" tone="textSecondary" style={styles.centerText}>Phút</AppText>
                    <ScrollView nestedScrollEnabled style={[styles.wheelList, { borderColor: c.border, backgroundColor: c.surfaceSecondary }]}>
                      {PICKER_MINUTES.map(minute => {
                        const active = pickedMinute === minute;
                        return (
                          <Pressable
                            key={minute}
                            accessibilityRole="button"
                            accessibilityLabel={minute + ' phút'}
                            accessibilityState={{ selected: active }}
                            onPress={() => setPickedMinute(minute)}
                            style={[styles.wheelItem, active && { backgroundColor: c.primary }]}>
                            <AppText variant="label" tone={active ? 'onPrimary' : 'text'} style={styles.centerText}>
                              {minute}
                            </AppText>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  </View>
                </View>

                <View style={styles.footerRow}>
                  {allowClear && (
                    <Button
                      title="Xóa giờ"
                      variant="ghost"
                      onPress={() => {
                        onChangeText('');
                        setOpen(false);
                      }}
                      style={styles.flexOne}
                    />
                  )}
                  <Button
                    title={`Chọn ${pickedHour}:${pickedMinute}`}
                    onPress={() => {
                      onChangeText(`${pickedHour}:${pickedMinute}`);
                      setOpen(false);
                    }}
                    style={styles.flexOne}
                  />
                </View>
              </ScrollView>
            </View>
          </View>
        </AppModal>
      )}
    </View>
  );
}

export function OptionComboField({
  label,
  value,
  onChangeText,
  options,
  placeholder,
  error,
  disabled = false,
  numeric = false,
  maxLength,
}: {
  label: string;
  value: string;
  onChangeText: (next: string) => void;
  options: readonly ComboOption[];
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  numeric?: boolean;
  maxLength?: number;
}) {
  const c = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <View
        style={[
          styles.comboBox,
          {
            borderColor: error ? c.error : c.controlBorder,
            backgroundColor: disabled ? c.disabledSurface : c.surface,
          },
        ]}>
        <ImeTextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={c.textMuted}
          editable={!disabled}
          maxLength={maxLength}
          keyboardType={numeric ? 'number-pad' : 'default'}
          style={[styles.comboInput, { color: disabled ? c.onDisabled : c.text, fontFamily: Fonts.sans }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Chọn ${label} từ danh sách`}
          disabled={disabled}
          onPress={() => setOpen(true)}
          style={({ pressed }) => [
            styles.comboTrigger,
            {
              borderLeftColor: c.border,
              backgroundColor: c.primarySubtle,
              opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
            },
          ]}>
          <AppIcon name="down" size={18} color={c.primary} />
        </Pressable>
      </View>
      {error ? <AppText variant="caption" tone="error" accessibilityLiveRegion="polite">{error}</AppText> : null}

      {open && (
        <AppModal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
          <View style={styles.backdrop}>
            <View style={[styles.sheet, { backgroundColor: c.surface, borderColor: c.border }]}>
              <View style={styles.sheetContent}>
                <View style={uiStyles.between}>
                  <AppText variant="title" accessibilityRole="header">{label}</AppText>
                  <IconButton name="close" label="Đóng danh sách" onPress={() => setOpen(false)} bordered={false} />
                </View>
                <ScrollView style={styles.optionList} contentContainerStyle={styles.optionListContent}>
                  {options.map(option => {
                    const selected = value.trim() === option.value;
                    return (
                      <Pressable
                        key={option.value}
                        accessibilityRole="button"
                        onPress={() => {
                          onChangeText(option.value);
                          setOpen(false);
                        }}
                        style={({ pressed }) => [
                          styles.optionRow,
                          {
                            borderColor: selected ? c.primary : c.border,
                            backgroundColor: selected ? c.primarySubtle : c.surfaceSecondary,
                            opacity: pressed ? 0.75 : 1,
                          },
                        ]}>
                        <AppText variant="label" tone={selected ? 'primary' : 'text'}>{option.label}</AppText>
                        {option.detail && (
                          <AppText variant="caption" tone="textSecondary">{option.detail}</AppText>
                        )}
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            </View>
          </View>
        </AppModal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  typedDate: { borderWidth: 1, borderRadius: Radius.input },
  field: { gap: Spacing.sm, flexShrink: 1 },
  comboBox: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: 52,
    borderWidth: 1,
    borderRadius: Radius.input,
    overflow: 'hidden',
  },
  comboInput: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    fontSize: 16,
    lineHeight: 22,
  },
  comboTrigger: {
    minWidth: 48,
    paddingHorizontal: Spacing.sm,
    borderLeftWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: Spacing.gutter,
  },
  sheet: {
    borderRadius: Radius.card,
    borderWidth: 1,
    maxHeight: '88%',
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  sheetContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  presetChip: {
    minHeight: 40,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarCell: {
    width: '14.2857%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarDayButton: {
    borderRadius: Radius.pill,
  },
  centerText: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
  timeColumns: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  timeColumn: {
    flex: 1,
    gap: Spacing.xs,
  },
  wheelList: {
    maxHeight: 220,
    borderWidth: 1,
    borderRadius: Radius.input,
  },
  wheelItem: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
  },
  optionList: {
    maxHeight: 340,
  },
  optionListContent: {
    gap: Spacing.sm,
  },
  optionRow: {
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.input,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  flexOne: {
    flex: 1,
  },
});
