import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Clock, Plus, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import ScalePressable from '../ui/ScalePressable';
import { palette, radius, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';

interface ReminderRowProps {
  /** Already formatted time, e.g. "08:30 AM". */
  label: string;
  accent: string;
  onRemove: () => void;
}

/** One reminder time with a red remove button. */
export const ReminderRow: React.FC<ReminderRowProps> = ({ label, accent, onRemove }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      <View style={[styles.clockCircle, { backgroundColor: withAlpha(accent, 0.18) }]}>
        <Clock size={moderateScale(16)} color={accent} />
      </View>
      <Text style={[text(typography.bodyStrong), styles.time]}>{label}</Text>
      <ScalePressable
        onPress={onRemove}
        hitSlop={6}
        style={styles.removeButton}
        accessibilityLabel={`${t('common.remove')} ${label}`}
      >
        <Trash2 size={moderateScale(17)} color={palette.danger} />
      </ScalePressable>
    </View>
  );
};

interface AddReminderButtonProps {
  label: string;
  accent: string;
  onPress: () => void;
}

/** Dashed "Add reminder time" button in the habit colour. */
export const AddReminderButton: React.FC<AddReminderButtonProps> = ({ label, accent, onPress }) => (
  <ScalePressable
    onPress={onPress}
    style={[styles.addButton, { borderColor: withAlpha(accent, 0.5), backgroundColor: withAlpha(accent, 0.08) }]}
  >
    <Plus size={moderateScale(18)} color={accent} strokeWidth={2.5} />
    <Text style={[text(typography.bodyStrong, accent), styles.addText]}>{label}</Text>
  </ScalePressable>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.elevated,
    borderRadius: radius.md,
    paddingLeft: scaleWidth(spacing.sm),
    paddingRight: scaleWidth(spacing.xxs),
    paddingVertical: scaleHeight(spacing.xs),
    marginBottom: scaleHeight(spacing.sm),
  },
  clockCircle: {
    width: moderateScale(32),
    height: moderateScale(32),
    borderRadius: moderateScale(16),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scaleWidth(spacing.md),
  },
  time: {
    flex: 1,
  },
  removeButton: {
    width: moderateScale(40),
    height: moderateScale(40),
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: moderateScale(44),
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingHorizontal: scaleWidth(spacing.md),
    gap: scaleWidth(spacing.sm),
  },
  addText: {
    flexShrink: 1,
  },
});
