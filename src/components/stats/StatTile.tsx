import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';

import Card from '../common/Card';
import { palette, sizes, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight } from '../../styles/responsive';

interface Props {
  icon: LucideIcon;
  color: string;
  value: string | number;
  label: string;
}

/** One number tile of the Stats / Habit Details grid: tinted icon circle, big value, label. */
const StatTile: React.FC<Props> = ({ icon: Icon, color, value, label }) => (
  <Card style={styles.tile}>
    <View style={[styles.iconCircle, { backgroundColor: withAlpha(color, 0.16) }]}>
      <Icon size={moderateScale(20)} color={color} />
    </View>
    <Text style={styles.value} adjustsFontSizeToFit numberOfLines={1} minimumFontScale={0.6}>
      {value}
    </Text>
    <Text style={text(typography.secondary, palette.textSecondary)}>{label}</Text>
  </Card>
);

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minHeight: scaleHeight(120),
  },
  iconCircle: {
    width: moderateScale(sizes.iconCircle - 6),
    height: moderateScale(sizes.iconCircle - 6),
    borderRadius: moderateScale((sizes.iconCircle - 6) / 2),
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    fontSize: moderateScale(22),
    fontWeight: '900',
    letterSpacing: -0.3,
    color: palette.textPrimary,
    marginTop: scaleHeight(spacing.md),
    marginBottom: scaleHeight(spacing.xxs),
  },
});

export default StatTile;
