import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react-native';

import { palette, radius, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import { trendOf } from './adminFormat';

interface Props {
  /** Sign decides the colour and arrow (up green, down red, 0 grey). */
  value: number;
  label: string;
  /** Screen-reader text, e.g. "up 12% vs previous 7 days". */
  accessibilityLabel?: string;
}

/** Small green-up / red-down / grey-flat pill for a change or growth. */
const ChangeBadge: React.FC<Props> = ({ value, label, accessibilityLabel }) => {
  const trend = trendOf(value);
  const color = trend === 'up' ? palette.success : trend === 'down' ? palette.danger : palette.textSecondary;
  const Icon = trend === 'up' ? ArrowUpRight : trend === 'down' ? ArrowDownRight : Minus;
  return (
    <View
      style={[styles.badge, { backgroundColor: withAlpha(color, 0.16) }]}
      accessible
      accessibilityLabel={accessibilityLabel ?? label}
    >
      <Icon size={moderateScale(12)} color={color} />
      <Text style={text(typography.pill, color)} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: scaleWidth(spacing.xxs - 1),
    paddingHorizontal: scaleWidth(spacing.sm),
    paddingVertical: scaleHeight(3),
    borderRadius: radius.pill,
  },
});

export default ChangeBadge;
