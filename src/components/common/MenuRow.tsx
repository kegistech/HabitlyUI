import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';

import ScalePressable from '../ui/ScalePressable';
import { opacity, palette, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';

interface Props {
  icon?: LucideIcon;
  /** Icon tint; defaults to the Today default accent. */
  iconColor?: string;
  title: string;
  /** Second line (e.g. an email address or a short description). */
  subtitle?: string;
  /** Element on the right (e.g. a Toggle, a badge or a value). Hides the chevron. */
  right?: React.ReactNode;
  onPress?: () => void;
  /** Red title and icon, for actions like Sign out. */
  danger?: boolean;
  /** Hairline divider under the row (for grouped lists inside a Card). */
  divider?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
}

/** List row in the Today style: tinted icon circle, title and subtitle, chevron or custom right element. */
const MenuRow: React.FC<Props> = ({
  icon: Icon,
  iconColor = palette.defaultAccent,
  title,
  subtitle,
  right,
  onPress,
  danger = false,
  divider = false,
  disabled = false,
  accessibilityLabel,
}) => {
  const tint = danger ? palette.danger : iconColor;

  const content = (
    <>
      {Icon ? (
        <View style={[styles.iconCircle, { backgroundColor: withAlpha(tint, 0.16) }]}>
          <Icon size={moderateScale(20)} color={tint} />
        </View>
      ) : null}
      <View style={styles.texts}>
        <Text style={text(typography.bodyStrong, danger ? palette.danger : palette.textPrimary)}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[text(typography.secondary, palette.textSecondary), styles.subtitle]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ?? (onPress && !danger ? <ChevronRight size={moderateScale(18)} color={palette.textSecondary} /> : null)}
    </>
  );

  const rowStyle = [styles.row, divider && styles.divider, disabled && styles.disabled];

  if (!onPress) {
    return <View style={rowStyle}>{content}</View>;
  }
  return (
    <ScalePressable
      onPress={onPress}
      disabled={disabled}
      pressedScale={0.98}
      style={rowStyle}
      accessibilityLabel={accessibilityLabel ?? (subtitle ? `${title}, ${subtitle}` : title)}
    >
      {content}
    </ScalePressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: moderateScale(60),
    paddingHorizontal: scaleWidth(spacing.card),
    paddingVertical: scaleHeight(spacing.md),
    gap: scaleWidth(spacing.md),
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
  },
  iconCircle: {
    width: moderateScale(40),
    height: moderateScale(40),
    borderRadius: moderateScale(20),
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
  },
  subtitle: {
    marginTop: 2,
  },
  disabled: {
    opacity: opacity.disabled,
  },
});

export default MenuRow;
