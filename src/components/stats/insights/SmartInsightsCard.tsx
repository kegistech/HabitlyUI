import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Lightbulb } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Card, ProgressBar } from '../../common';
import { StatsCardHeader } from '../StatsCardHeader';
import { weekdayName } from '../statsFormat';
import { palette, spacing, text, typography, withAlpha } from '../../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../../styles/responsive';
import type { SmartInsight, SmartInsightsState } from '../../../services/stats/types';

/** Up to 4 plain sentences; locked with a progress bar until 7 days are tracked. */
const SmartInsightsCard: React.FC<{ smart: SmartInsightsState }> = ({ smart }) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language || 'en';
  const sentence = (s: SmartInsight) =>
    t(`stats.insights.smart.${s.kind}`, {
      habit: s.habitName ?? '',
      day: s.weekday !== undefined ? weekdayName(s.weekday, locale) : '',
      n: Math.abs(s.value ?? 0),
    });
  return (
    <Card style={styles.card}>
      <StatsCardHeader title={t('stats.insights.smart.title')} />
      {!smart.unlocked ? (
        <View style={styles.locked} accessible accessibilityLabel={`${t('stats.insights.smart.locked')}, ${t('stats.insights.smart.progress', { value: smart.daysTracked, target: smart.required })}`}>
          <Text style={text(typography.body, palette.textSecondary)}>{t('stats.insights.smart.locked')}</Text>
          <ProgressBar progress={smart.daysTracked / smart.required} />
          <Text style={text(typography.secondary, palette.textMuted)}>
            {t('stats.insights.smart.progress', { value: smart.daysTracked, target: smart.required })}
          </Text>
        </View>
      ) : smart.items.length === 0 ? (
        <Text style={text(typography.body, palette.textSecondary)}>{t('stats.insights.smart.none')}</Text>
      ) : (
        smart.items.map(s => (
          <View key={s.kind} style={styles.item}>
            <View style={styles.icon}>
              <Lightbulb size={moderateScale(16)} color={palette.warning} />
            </View>
            <Text style={[text(typography.body), styles.flex]}>{sentence(s)}</Text>
          </View>
        ))
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md) },
  locked: { gap: scaleHeight(spacing.sm) },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: scaleWidth(spacing.sm), paddingVertical: scaleHeight(6) },
  icon: {
    width: moderateScale(28),
    height: moderateScale(28),
    borderRadius: moderateScale(14),
    backgroundColor: withAlpha(palette.warning, 0.16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
});

export default SmartInsightsCard;
