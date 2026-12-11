import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BarChart2, Calendar, Check, TrendingUp } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import StatTile from './StatTile';
import { formatNumber } from './statsFormat';
import { accents, palette, spacing } from '../../styles/designTokens';
import { scaleHeight, scaleWidth } from '../../styles/responsive';
import type { PeriodMetrics } from '../../services/stats/types';

/** 2x2 tiles: perfect days, total completed, completion rate, daily average (same icons as before). */
const MetricsGrid: React.FC<{ metrics: PeriodMetrics }> = ({ metrics }) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language || 'en';
  return (
    <View style={styles.grid}>
      <View style={styles.row}>
        <StatTile
          icon={Calendar}
          color={accents.mindfulness}
          value={t('stats.days', { count: metrics.perfectDays })}
          label={t('stats.totalPerfectDays')}
        />
        <StatTile icon={Check} color={palette.success} value={formatNumber(metrics.totalCompleted, locale)} label={t('stats.totalTimesCompleted')} />
      </View>
      <View style={styles.row}>
        <StatTile icon={TrendingUp} color={accents.productivity} value={`${metrics.completionRate}%`} label={t('stats.habitCompletionRate')} />
        <StatTile icon={BarChart2} color={accents.social} value={formatNumber(metrics.dailyAverage, locale, 1)} label={t('stats.dailyAverage')} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  grid: { gap: scaleHeight(spacing.md), marginBottom: scaleHeight(spacing.md) },
  row: { flexDirection: 'row', gap: scaleWidth(spacing.md) },
});

export default MetricsGrid;
