import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '../../common';
import { StatsCardHeader } from '../StatsCardHeader';
import { formatDay, formatMinutes } from '../statsFormat';
import { palette, spacing, text, typography } from '../../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../../styles/responsive';
import type { TimeTotals } from '../../../services/stats/types';

/** Minutes logged on time-based habits. The parent hides it when there is no such habit. */
const TimeTotalsCard: React.FC<{ time: TimeTotals }> = ({ time }) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language || 'en';
  const items = [
    { label: t('stats.insights.time.total'), value: formatMinutes(time.totalMinutes, t) },
    { label: t('stats.insights.time.average'), value: formatMinutes(time.avgPerActiveDay, t) },
    {
      label: time.bestDay ? t('stats.insights.time.bestDay', { day: formatDay(time.bestDay.date, locale) }) : t('stats.insights.time.bestDayNone'),
      value: time.bestDay ? formatMinutes(time.bestDay.minutes, t) : '—',
    },
  ];
  return (
    <Card style={styles.card}>
      <StatsCardHeader title={t('stats.insights.time.title')} />
      <View style={styles.row}>
        {items.map(it => (
          <View key={it.label} style={styles.item} accessible accessibilityLabel={`${it.label}: ${it.value}`}>
            <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
              {it.value}
            </Text>
            <Text style={text(typography.secondary, palette.textSecondary)} numberOfLines={2}>
              {it.label}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md) },
  row: { flexDirection: 'row', gap: scaleWidth(spacing.sm) },
  item: { flex: 1, gap: scaleHeight(4) },
  value: { fontSize: moderateScale(18), fontWeight: '900', color: palette.textPrimary, letterSpacing: -0.3 },
});

export default TimeTotalsCard;
