import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '../../common';
import { StatsCardHeader } from '../StatsCardHeader';
import { palette, spacing, text, typography } from '../../../styles/designTokens';
import { moderateScale, scaleHeight } from '../../../styles/responsive';
import type { CorrelationsState, HabitRef } from '../../../services/stats/types';

interface Props {
  correlations: CorrelationsState;
  nameOf: (h: HabitRef) => string;
}

/** Top 3 "when you do A, you do B more often" patterns, with the "Patterns, not proof" note. */
const CorrelationsCard: React.FC<Props> = ({ correlations, nameOf }) => {
  const { t } = useTranslation();
  return (
    <Card style={styles.card}>
      <StatsCardHeader title={t('stats.insights.correlations.title')} />
      {correlations.items.length === 0 ? (
        <Text style={text(typography.body, palette.textSecondary)}>{t('stats.insights.correlations.none')}</Text>
      ) : (
        correlations.items.map(c => {
          const line = t('stats.insights.correlations.item', { a: nameOf(c.a), b: nameOf(c.b) });
          const detail = t('stats.insights.correlations.detail', { b: nameOf(c.b), withA: c.withA, withoutA: c.withoutA });
          return (
            <View key={`${c.a.id}-${c.b.id}`} style={styles.item} accessible accessibilityLabel={`${line}. ${detail}`}>
              <Text style={text(typography.bodyStrong)}>{line}</Text>
              <Text style={text(typography.secondary, palette.textSecondary)}>{detail}</Text>
            </View>
          );
        })
      )}
      <Text style={styles.note}>{t('stats.insights.correlations.note')}</Text>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md) },
  item: { paddingVertical: scaleHeight(6), gap: scaleHeight(2) },
  note: { fontSize: moderateScale(11), fontWeight: '600', fontStyle: 'italic', color: palette.textMuted, marginTop: scaleHeight(spacing.sm) },
});

export default CorrelationsCard;
