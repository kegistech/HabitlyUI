import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Crown } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { palette, radius, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';

interface HeaderProps {
  title: string;
  /** Shows the crown "PRO" badge (cards of the locked Pro preview). */
  proBadge?: boolean;
  right?: React.ReactNode;
}

/** Card title row of the Stats cards (card title 17/800). */
export const StatsCardHeader: React.FC<HeaderProps> = ({ title, proBadge, right }) => (
  <View style={styles.row}>
    <Text style={[text(typography.cardTitle), styles.title]} accessibilityRole="header" numberOfLines={2}>
      {title}
    </Text>
    {proBadge ? <ProBadge /> : null}
    {right}
  </View>
);

/**
 * Small gold crown "PRO" pill: on the locked preview cards and on Pro-only entry points.
 * Decorative for screen readers; the owner element says "Pro only" in its own label.
 */
export const ProBadge: React.FC = () => {
  const { t } = useTranslation();
  return (
    <View style={styles.pro} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Crown size={moderateScale(11)} color={palette.gold} />
      <Text style={styles.proText}>{t('stats.proBadge')}</Text>
    </View>
  );
};

/** Section label (11/700 uppercase, muted), as used on Today. */
export const SectionLabel: React.FC<{ title: string; right?: React.ReactNode }> = ({ title, right }) => (
  <View style={styles.sectionRow}>
    <Text style={[text(typography.label, palette.textMuted), styles.sectionText]} accessibilityRole="header">
      {title}
    </Text>
    {right}
  </View>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: scaleHeight(spacing.md),
    gap: scaleWidth(spacing.sm),
  },
  title: { flex: 1 },
  pro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(3),
    paddingHorizontal: scaleWidth(spacing.sm),
    paddingVertical: scaleHeight(3),
    borderRadius: radius.pill,
    backgroundColor: palette.goldSoft,
    borderWidth: 1,
    borderColor: palette.goldBorder,
  },
  proText: {
    fontSize: moderateScale(10),
    fontWeight: '800',
    letterSpacing: 0.4,
    color: palette.gold,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: scaleHeight(spacing.sm),
    marginBottom: scaleHeight(spacing.md),
    paddingHorizontal: scaleWidth(spacing.xxs),
  },
  sectionText: { flex: 1 },
});
