import React from 'react';
import { StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';

import ScalePressable from '../ui/ScalePressable';
import { palette, radius, spacing } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';

interface Props {
  label: string;
  selected: boolean;
  /** Fill colour when selected (the habit colour the user picked). */
  accent: string;
  onPress: () => void;
  /** pill: rounded text chip. circle: round chip for weekdays / counts. */
  shape?: 'pill' | 'circle';
  /** Stretch to share the row equally with sibling chips. */
  stretch?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  /** Screen-reader role: a radio for single choice, a checkbox for multi choice. */
  role?: 'radio' | 'checkbox';
}

/** Selectable chip for the habit forms: slate when off, filled with the habit colour when on. */
const ChoiceChip: React.FC<Props> = ({
  label,
  selected,
  accent,
  onPress,
  shape = 'pill',
  stretch = false,
  style,
  accessibilityLabel,
  role = 'radio',
}) => (
  <ScalePressable
    onPress={onPress}
    accessibilityRole={role}
    accessibilityState={role === 'checkbox' ? { checked: selected } : { selected }}
    accessibilityLabel={accessibilityLabel ?? label}
    style={[
      shape === 'circle' ? styles.circle : styles.pill,
      stretch && styles.stretch,
      selected ? { backgroundColor: accent, borderColor: accent } : styles.off,
      style,
    ]}
  >
    <Text style={[styles.text, !selected && styles.textOff]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
      {label}
    </Text>
  </ScalePressable>
);

const styles = StyleSheet.create({
  pill: {
    minHeight: moderateScale(40),
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingVertical: scaleHeight(spacing.sm),
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    width: moderateScale(40),
    height: moderateScale(40),
    borderRadius: moderateScale(20),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stretch: {
    flex: 1,
    paddingHorizontal: scaleWidth(spacing.xs),
  },
  off: {
    backgroundColor: palette.elevated,
    borderColor: palette.border,
  },
  text: {
    fontSize: moderateScale(14),
    fontWeight: '700',
    color: palette.white,
  },
  textOff: {
    color: palette.textPrimary,
  },
});

export default ChoiceChip;
