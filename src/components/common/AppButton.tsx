import React from 'react';
import { ActivityIndicator, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import ScalePressable from '../ui/ScalePressable';
import { brandGradient, opacity, palette, radius, sizes, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleWidth } from '../../styles/responsive';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger';
export type ButtonSize = 'md' | 'sm';

interface Props {
  title: string;
  onPress: () => void;
  /** primary = brand gradient (FAB), secondary = elevated (rating "Rate Later"),
   *  outline = brand outline pill (suggestion "Add"), danger = red tint. */
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  /** Optional icon element rendered before the title. */
  icon?: React.ReactNode;
  /** Stretch to the parent's width (default true for md, false for sm). */
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const AppButton: React.FC<Props> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  fullWidth,
  style,
  accessibilityLabel,
}) => {
  const isDisabled = disabled || loading;
  const stretch = fullWidth ?? size === 'md';
  const height = moderateScale(size === 'md' ? sizes.button : sizes.buttonSmall);
  const borderRadius = size === 'md' ? moderateScale(radius.sm) : radius.pill;

  const textColor =
    variant === 'primary'
      ? palette.white
      : variant === 'secondary'
      ? palette.textSecondary
      : variant === 'outline'
      ? palette.brandStart
      : palette.danger;

  const content = (
    <View style={styles.content}>
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {icon}
          <Text style={[text(typography.button, textColor), size === 'sm' && styles.smallText]} numberOfLines={1}>
            {title}
          </Text>
        </>
      )}
    </View>
  );

  return (
    <ScalePressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[
        styles.base,
        { height, borderRadius },
        stretch ? styles.stretch : styles.inline,
        size === 'sm' && styles.smallPadding,
        variant === 'secondary' && styles.secondary,
        variant === 'outline' && styles.outline,
        variant === 'danger' && styles.danger,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {variant === 'primary' ? (
        <LinearGradient
          colors={brandGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.gradient, { borderRadius }]}
        >
          {content}
        </LinearGradient>
      ) : (
        content
      )}
    </ScalePressable>
  );
};

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
    justifyContent: 'center',
  },
  stretch: {
    alignSelf: 'stretch',
  },
  inline: {
    alignSelf: 'flex-start',
  },
  smallPadding: {
    paddingHorizontal: scaleWidth(spacing.md),
  },
  gradient: {
    flex: 1,
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingHorizontal: scaleWidth(spacing.lg),
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  secondary: {
    backgroundColor: palette.elevated,
  },
  outline: {
    borderWidth: 1,
    borderColor: palette.brandBorder,
  },
  danger: {
    backgroundColor: palette.dangerSoft,
    borderWidth: 1,
    borderColor: palette.dangerBorder,
  },
  disabled: {
    opacity: opacity.disabled,
  },
  smallText: {
    fontSize: moderateScale(12),
  },
});

export default AppButton;
