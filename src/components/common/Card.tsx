import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { cardGradient, opacity, palette, radius, spacing } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';

export type CardVariant = 'gradient' | 'flat' | 'ghost';
export type CardTone = 'default' | 'success' | 'warning' | 'error';

interface Props {
  children: React.ReactNode;
  /** gradient = HabitCard, flat = week strip / modal surface, ghost = dimmed template (SuggestedHabits). */
  variant?: CardVariant;
  /** Tints the hairline border (success = completed HabitCard). */
  tone?: CardTone;
  /** Inner padding; default is the HabitCard padding. Pass 0 for list-style cards. */
  padding?: number;
  style?: StyleProp<ViewStyle>;
}

const toneBorder: Record<CardTone, string> = {
  default: palette.border,
  success: palette.successBorder,
  warning: palette.warningBorder,
  error: palette.dangerBorder,
};

const Card: React.FC<Props> = ({ children, variant = 'gradient', tone = 'default', padding = spacing.card, style }) => {
  const boxStyle: StyleProp<ViewStyle> = [
    styles.base,
    {
      paddingHorizontal: scaleWidth(padding),
      paddingVertical: scaleHeight(padding),
      borderColor: variant === 'ghost' ? palette.ghostBorder : toneBorder[tone],
    },
    variant === 'flat' && styles.flat,
    variant === 'ghost' && styles.ghost,
    style,
  ];

  if (variant === 'gradient') {
    return (
      <LinearGradient colors={cardGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={boxStyle}>
        {children}
      </LinearGradient>
    );
  }
  return <View style={boxStyle}>{children}</View>;
};

const styles = StyleSheet.create({
  base: {
    borderRadius: moderateScale(radius.xl),
    borderWidth: 1,
    overflow: 'hidden',
  },
  flat: {
    backgroundColor: palette.card,
  },
  ghost: {
    backgroundColor: palette.ghostCard,
    borderStyle: 'dashed',
    opacity: opacity.ghost,
  },
});

export default Card;
