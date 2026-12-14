/** Small pieces of the Create / Edit challenge form and the admin dialogs. */
import React, { memo, useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Chip, ScalePressable, TextField, ThemedModal } from '../common';
import { formatDay, weekdayName } from '../stats/statsFormat';
import { dayKey, parseDayKey } from '../../services/stats/statsMath';
import { LIMITS } from '../../services/challenges/challengeLogic';
import { brandGradient, palette, radius, shadows, sizes, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { DayKey, TaskValueType } from '../../services/challenges/types';

// region Weekdays

/** S M T W T F S chips; at least one must stay selected (the form shows the error). */
export const WeekdayPicker: React.FC<{ value: number[]; onChange: (days: number[]) => void; error?: string }> = ({ value, onChange, error }) => {
  const { i18n } = useTranslation();
  const locale = i18n.language || 'en';
  return (
    <View>
      <View style={styles.weekdays}>
        {[0, 1, 2, 3, 4, 5, 6].map(d => (
          <Chip
            key={d}
            label={weekdayName(d, locale, 'narrow')}
            selected={value.includes(d)}
            onPress={() => onChange(value.includes(d) ? value.filter(x => x !== d) : [...value, d])}
            accessibilityLabel={weekdayName(d, locale, 'long')}
            style={styles.weekday}
          />
        ))}
      </View>
      {error ? <Text style={[text(typography.secondary, palette.danger), styles.error]}>{error}</Text> : null}
    </View>
  );
};

// endregion

// region Date

/** A date row that opens the system date picker (inline on iOS, dialog on Android). */
export const DateField: React.FC<{ label: string; value: DayKey; min?: DayKey; onChange: (d: DayKey) => void; error?: string; disabled?: boolean }> = ({
  label,
  value,
  min,
  onChange,
  error,
  disabled,
}) => {
  const { i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const onPick = (event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') {
      setOpen(false);
    }
    if (event.type === 'set' && date) {
      onChange(dayKey(date));
    }
  };
  return (
    <View style={styles.dateWrap}>
      <Text style={[text(typography.label, palette.textMuted), styles.label]}>{label}</Text>
      <ScalePressable
        onPress={() => setOpen(o => !o)}
        disabled={disabled}
        style={[styles.dateRow, error ? styles.dateError : null, disabled && styles.disabled]}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${formatDay(value, i18n.language || 'en', true)}`}
      >
        <Calendar size={moderateScale(18)} color={palette.brandStart} />
        <Text style={[text(typography.bodyStrong), styles.flex]}>{formatDay(value, i18n.language || 'en', true)}</Text>
      </ScalePressable>
      {open && !disabled ? (
        <DateTimePicker
          value={parseDayKey(value)}
          minimumDate={min ? parseDayKey(min) : undefined}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={onPick}
        />
      ) : null}
      {error ? <Text style={[text(typography.secondary, palette.danger), styles.error]}>{error}</Text> : null}
    </View>
  );
};

// endregion

// region Tasks

export interface TaskDraft {
  /** Local key for the list. */
  key: string;
  name: string;
  /** Kept as text while typing. */
  value: string;
  valueTypeId: TaskValueType;
}

interface TaskRowProps {
  task: TaskDraft;
  index: number;
  count: number;
  error?: string;
  disabled?: boolean;
  onChange: (key: string, patch: Partial<TaskDraft>) => void;
  onRemove: (key: string) => void;
  onMove: (key: string, by: -1 | 1) => void;
}

/** One task of the form: name, target value, unit (times / minutes), move up / down, remove. */
export const TaskEditorRow = memo(({ task, index, count, error, disabled, onChange, onRemove, onMove }: TaskRowProps) => {
  const { t } = useTranslation();
  return (
    <View style={styles.task}>
      <View style={styles.taskHead}>
        <Text style={[text(typography.label, palette.textMuted), styles.flex]}>{t('challenges.form.taskN', { n: index + 1 })}</Text>
        <IconButton icon={ChevronUp} label={t('challenges.form.moveUp')} disabled={disabled || index === 0} onPress={() => onMove(task.key, -1)} />
        <IconButton icon={ChevronDown} label={t('challenges.form.moveDown')} disabled={disabled || index === count - 1} onPress={() => onMove(task.key, 1)} />
        <IconButton icon={Trash2} label={t('challenges.form.removeTask')} danger disabled={disabled || count <= LIMITS.minTasks} onPress={() => onRemove(task.key)} />
      </View>
      <TextField
        value={task.name}
        onChangeText={name => onChange(task.key, { name })}
        placeholder={t('challenges.form.taskNamePlaceholder')}
        maxLength={LIMITS.taskNameMax}
        accessibilityLabel={t('challenges.form.taskName')}
        disabled={disabled}
      />
      <View style={styles.taskValueRow}>
        <TextField
          value={task.value}
          onChangeText={value => onChange(task.key, { value: value.replace(/[^0-9.]/g, '') })}
          keyboardType="decimal-pad"
          placeholder={t('challenges.form.target')}
          accessibilityLabel={t('challenges.form.target')}
          containerStyle={styles.flex}
          disabled={disabled}
        />
        <Chip label={t('challenges.unit.times')} selected={task.valueTypeId === 1} disabled={disabled} onPress={() => onChange(task.key, { valueTypeId: 1 })} style={styles.unit} />
        <Chip label={t('challenges.unit.minutes')} selected={task.valueTypeId === 2} disabled={disabled} onPress={() => onChange(task.key, { valueTypeId: 2 })} style={styles.unit} />
      </View>
      {error ? <Text style={[text(typography.secondary, palette.danger), styles.error]}>{error}</Text> : null}
    </View>
  );
});

const IconButton: React.FC<{ icon: typeof Trash2; label: string; onPress: () => void; disabled?: boolean; danger?: boolean }> = ({
  icon: Icon,
  label,
  onPress,
  disabled,
  danger,
}) => (
  <ScalePressable onPress={onPress} disabled={disabled} hitSlop={6} accessibilityRole="button" accessibilityLabel={label} style={[styles.iconBtn, disabled && styles.disabled]}>
    <Icon size={moderateScale(16)} color={danger ? palette.danger : palette.textSecondary} />
  </ScalePressable>
);

// endregion

// region FAB and dialogs

/** Floating "+" in the Today FAB style. */
export const Fab: React.FC<{ onPress: () => void; label: string }> = ({ onPress, label }) => {
  // Absolute children ignore the parent's safe-area padding, so add the bottom inset here.
  const insets = useSafeAreaInsets();
  return (
    <ScalePressable
      onPress={onPress}
      style={[styles.fab, { bottom: scaleHeight(spacing.xxl) + insets.bottom }]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <LinearGradient colors={brandGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fabInner}>
        <Plus size={moderateScale(28)} color={palette.white} />
      </LinearGradient>
    </ScalePressable>
  );
};

/** Admin reject dialog with a required reason (max 300 characters, as the API). */
export const RejectDialog: React.FC<{ visible: boolean; busy: boolean; onCancel: () => void; onSubmit: (reason: string) => void }> = ({
  visible,
  busy,
  onCancel,
  onSubmit,
}) => {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | undefined>();
  // A fresh, empty reason every time the dialog opens.
  useEffect(() => {
    if (!visible) {
      setReason('');
      setError(undefined);
    }
  }, [visible]);
  const submit = () => {
    if (!reason.trim()) {
      setError(t('challenges.errors.REJECTION_REASON_REQUIRED'));
      return;
    }
    onSubmit(reason.trim());
  };
  return (
    <ThemedModal
      visible={visible}
      type="warning"
      title={t('challenges.admin.rejectTitle')}
      message={t('challenges.admin.rejectMessage')}
      primaryLabel={t('challenges.admin.reject')}
      destructive
      loading={busy}
      onPrimary={submit}
      secondaryLabel={t('challenges.cancel')}
      onSecondary={onCancel}
    >
      <TextField
        value={reason}
        onChangeText={v => {
          setReason(v);
          setError(undefined);
        }}
        placeholder={t('challenges.admin.reasonPlaceholder')}
        maxLength={LIMITS.rejectionReasonMax}
        multiline
        error={error}
        accessibilityLabel={t('challenges.admin.reason')}
      />
    </ThemedModal>
  );
};

// endregion

const styles = StyleSheet.create({
  flex: { flex: 1 },
  disabled: { opacity: 0.4 },
  label: { marginBottom: scaleHeight(spacing.xs) },
  error: { marginTop: scaleHeight(spacing.xs) },
  weekdays: { flexDirection: 'row', justifyContent: 'space-between' },
  weekday: {
    width: moderateScale(38),
    height: moderateScale(38),
    justifyContent: 'center',
    paddingHorizontal: 0,
    alignSelf: 'auto',
  },
  dateWrap: { marginBottom: scaleHeight(spacing.md) },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(spacing.sm),
    minHeight: moderateScale(sizes.button),
    paddingHorizontal: scaleWidth(spacing.md),
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.card,
  },
  dateError: { borderColor: palette.danger },
  task: {
    padding: scaleWidth(spacing.md),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: withAlpha(palette.elevated, 0.25),
    marginBottom: scaleHeight(spacing.sm),
    gap: scaleHeight(spacing.sm),
  },
  taskHead: { flexDirection: 'row', alignItems: 'center', gap: scaleWidth(spacing.xs) },
  taskValueRow: { flexDirection: 'row', alignItems: 'center', gap: scaleWidth(spacing.xs) },
  unit: { paddingVertical: scaleHeight(7) },
  iconBtn: {
    width: moderateScale(30),
    height: moderateScale(30),
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.controlBg,
  },
  fab: {
    position: 'absolute',
    right: scaleWidth(spacing.xl),
    width: moderateScale(sizes.fab),
    height: moderateScale(sizes.fab),
    borderRadius: moderateScale(sizes.fab / 2),
    ...shadows.glow,
  },
  fabInner: { flex: 1, borderRadius: moderateScale(sizes.fab / 2), alignItems: 'center', justifyContent: 'center' },
});
