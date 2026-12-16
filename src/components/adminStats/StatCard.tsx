import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';

import { Card } from '../common';
import ChangeBadge from './ChangeBadge';
import { palette, sizes, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight } from '../../styles/responsive';

interface Props {
  icon: LucideIcon;
  color: string;
  label: string;
  value: string;
  /** Optional change pill under the value. */
  change?: { value: number; label: string; accessibilityLabel?: string };
  /** Optional small grey line at the bottom. */
  note?: string;
}

/** One summary card of the admin grid: tinted icon, big number, label, optional change pill and note. */
const StatCard: React.FC<Props> = ({ icon: Icon, color, label, value, change, note }) => (
  <Card style={styles.card}>
    <View style={[styles.iconCircle, { backgroundColor: withAlpha(color, 0.16) }]}>
      <Icon size={moderateScale(18)} color={color} />
    </View>
    <Text style={styles.value} adjustsFontSizeToFit numberOfLines={1} minimumFontScale={0.6} accessibilityLabel={`${label}: ${value}`}>
      {value}
    </Text>
    <Text style={text(typography.secondary, palette.textSecondary)} numberOfLines={2} importantForAccessibility="no">
      {label}
    </Text>
    {change ? (
      <View style={styles.change}>
        <ChangeBadge value={change.value} label={change.label} accessibilityLabel={change.accessibilityLabel} />
      </View>
    ) : null}
    {note ? (
      <Text style={[text(typography.secondary, palette.textMuted), styles.note]} numberOfLines={1}>
        {note}
      </Text>
    ) : null}
  </Card>
);

const styles = StyleSheet.create({
  card: { flex: 1, minHeight: scaleHeight(132) },
  iconCircle: {
    width: moderateScale(sizes.iconCircle - 10),
    height: moderateScale(sizes.iconCircle - 10),
    borderRadius: moderateScale((sizes.iconCircle - 10) / 2),
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    fontSize: moderateScale(22),
    fontWeight: '900',
    letterSpacing: -0.3,
    color: palette.textPrimary,
    marginTop: scaleHeight(spacing.sm),
    marginBottom: scaleHeight(2),
  },
  change: { marginTop: scaleHeight(spacing.xs) },
  note: { marginTop: scaleHeight(spacing.xxs) },
});

export default memo(StatCard);
