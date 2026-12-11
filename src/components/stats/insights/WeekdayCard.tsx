import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '../../common';
import { StatsCardHeader } from '../StatsCardHeader';
import { weekdayName } from '../statsFormat';
import WeekdayBars from './WeekdayBars';
import { palette, spacing, text, typography } from '../../../styles/designTokens';
import { scaleHeight, scaleWidth } from '../../../styles/responsive';
import type { WeekdayInsight } from '../../../services/stats/types';

/** Best and worst weekday of the period, with bars for all seven days. */
const WeekdayCard: React.FC<{ weekdays: WeekdayInsight; proBadge?: boolean }> = ({ weekdays, proBadge }) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language || 'en';
  return (
    <Card style={styles.card}>
      <StatsCardHeader title={t('stats.insights.weekday.title')} proBadge={proBadge} />
      {weekdays.best === null ? (
        <Text style={text(typography.body, palette.textSecondary)}>{t('stats.insights.weekday.notEnough')}</Text>
      ) : (
        <>
          <View style={styles.summary}>
            <Text style={text(typography.secondary, palette.success)}>
              {t('stats.insights.weekday.best', { day: weekdayName(weekdays.best, locale) })}
            </Text>
            {weekdays.worst !== null ? (
              <Text style={text(typography.secondary, palette.danger)}>
                {t('stats.insights.weekday.worst', { day: weekdayName(weekdays.worst, locale) })}
              </Text>
            ) : null}
          </View>
          <WeekdayBars days={weekdays.days} best={weekdays.best} worst={weekdays.worst} />
        </>
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md) },
  summary: { flexDirection: 'row', flexWrap: 'wrap', columnGap: scaleWidth(spacing.lg), rowGap: 4, marginBottom: scaleHeight(spacing.md) },
});

export default WeekdayCard;
