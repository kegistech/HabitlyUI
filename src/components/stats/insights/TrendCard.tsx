import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Card, ProgressBar } from '../../common';
import { StatsCardHeader } from '../StatsCardHeader';
import { palette, spacing, text, typography } from '../../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../../styles/responsive';
import type { Period, TrendInfo } from '../../../services/stats/types';

/** Completion rate of this period vs the previous period of the same length. */
const TrendCard: React.FC<{ trend: TrendInfo; period: Period; proBadge?: boolean }> = ({ trend, period, proBadge }) => {
  const { t } = useTranslation();
  const delta = trend.delta;
  const Icon = delta === null || delta === 0 ? ArrowRight : delta > 0 ? ArrowUpRight : ArrowDownRight;
  const color = delta === null || delta === 0 ? palette.textMuted : delta > 0 ? palette.success : palette.danger;
  const vs = period === 'all' ? '' : t(`stats.insights.trend.vs.${period}`);
  return (
    <Card style={styles.card}>
      <StatsCardHeader title={t('stats.insights.trend.title')} proBadge={proBadge} />
      {trend.previous === null ? (
        <Text style={text(typography.body, palette.textSecondary)}>{t('stats.insights.trend.noPrevious')}</Text>
      ) : (
        <>
          <View style={styles.deltaRow} accessible accessibilityLabel={`${delta! > 0 ? '+' : ''}${delta} ${t('stats.insights.trend.points')} ${vs}`}>
            <Icon size={moderateScale(22)} color={color} />
            <Text style={[styles.delta, { color }]}>
              {delta! > 0 ? '+' : ''}
              {delta}%
            </Text>
            <Text style={[text(typography.secondary, palette.textSecondary), styles.flex]}>{vs}</Text>
          </View>
          <Bar label={t('stats.insights.trend.current')} value={trend.current} color={palette.brandStart} />
          <Bar label={t('stats.insights.trend.previous')} value={trend.previous} color={palette.textMuted} />
        </>
      )}
    </Card>
  );
};

const Bar: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
  <View style={styles.bar} accessible accessibilityLabel={`${label}: ${value}%`}>
    <View style={styles.barTop}>
      <Text style={[text(typography.secondary, palette.textSecondary), styles.flex]}>{label}</Text>
      <Text style={text(typography.counter)}>{value}%</Text>
    </View>
    <ProgressBar progress={value / 100} color={color} />
  </View>
);

const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md) },
  deltaRow: { flexDirection: 'row', alignItems: 'center', gap: scaleWidth(6), marginBottom: scaleHeight(spacing.md) },
  delta: { fontSize: moderateScale(26), fontWeight: '900', letterSpacing: -0.4 },
  flex: { flex: 1 },
  bar: { gap: scaleHeight(6), marginBottom: scaleHeight(spacing.sm) },
  barTop: { flexDirection: 'row', alignItems: 'center' },
});

export default TrendCard;
