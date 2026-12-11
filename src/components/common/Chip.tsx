import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import ScalePressable from '../ui/ScalePressable';
import { opacity, palette, radius, spacing, Status, statusColor, text, typography, withAlpha } from '../../styles/designTokens';
import { scaleWidth } from '../../styles/responsive';

interface Props {
  label: string;
  /** Accent colour (habit colour); ignored when `status` is set. Defaults to the brand teal. */
  color?: string;
  /** Colours the chip by status (success / warning / error / info). */
  status?: Status;
  /** Selectable chip: solid accent when selected, slate outline when not (e.g. weekdays, frequency). */
  selected?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Pill chip in the Today style. Without `onPress` it is a badge (like the HabitCard goal-type pill:
 * accent text on a 16% accent tint). With `onPress` it becomes a selectable chip.
 */
const Chip: React.FC<Props> = ({ label, color, status, selected, onPress, disabled = false, icon, style, accessibilityLabel }) => {
  const accent = status ? statusColor[status] : color ?? palette.brandStart;
  const isSelectable = typeof onPress === 'function';

  const containerStyle: StyleProp<ViewStyle> = [
    styles.base,
    isSelectable
      ? selected
        ? { backgroundColor: accent, borderColor: accent }
        : styles.unselected
      : { backgroundColor: withAlpha(accent, 0.16), borderColor: 'transparent' },
    disabled && styles.disabled,
    style,
  ];
  const textColor = isSelectable ? (selected ? palette.white : palette.textSecondary) : accent;

  const content = (
    <>
      {icon}
      <Text style={text(typography.pill, textColor)} numberOfLines={1}>
        {label}
      </Text>
    </>
  );

  if (!isSelectable) {
    return <View style={containerStyle}>{content}</View>;
  }
  return (
    <ScalePressable
      onPress={onPress}
      disabled={disabled}
      style={containerStyle}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
    >
      {content}
    </ScalePressable>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xxs,
    paddingHorizontal: scaleWidth(spacing.sm),
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  unselected: {
    backgroundColor: palette.controlBg,
    borderColor: palette.border,
  },
  disabled: {
    opacity: opacity.disabled,
  },
});

export default Chip;
