import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card, EmptyState } from '../common';
import { StatsCardHeader } from '../stats/StatsCardHeader';
import { formatDay } from '../stats/statsFormat';
import { periodState, type PeriodState } from '../../services/challenges/challengeLogic';
import { palette, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { DayKey, PeriodProgress } from '../../services/challenges/types';

const COLORS: Record<PeriodState, { bg: string; border: string }> = {
  complete: { bg: palette.success, border: palette.success },
  missed: { bg: withAlpha(palette.danger, 0.35), border: withAlpha(palette.danger, 0.6) },
  open: { bg: 'transparent', border: palette.brandStart },
  future: { bg: palette.track, border: 'transparent' },
  beforeJoin: { bg: withAlpha(palette.textMuted, 0.15), border: 'transparent' },
};

const LEGEND: PeriodState[] = ['complete', 'missed', 'open', 'beforeJoin'];

/** My history: one square per period of the challenge (day, week or month), coloured by its state. */
const HistoryGrid: React.FC<{ periods: PeriodProgress[] | null; today: DayKey; loading: boolean; failed: boolean }> = ({
  periods,
  today,
  loading,
  failed,
}) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language || 'en';
  const cells = useMemo(() => (periods ?? []).map(p => ({ p, state: periodState(p, today) })), [periods, today]);
  const counts = useMemo(() => cells.reduce<Record<string, number>>((a, c) => ({ ...a, [c.state]: (a[c.state] ?? 0) + 1 }), {}), [cells]);

  return (
    <Card style={styles.card}>
      <StatsCardHeader title={t('challenges.history.title')} />
      {failed ? (
        <EmptyState message={t('challenges.errors.GENERIC')} />
      ) : loading && !periods ? (
        <View style={styles.placeholder} />
      ) : (
        <>
          <View
            style={styles.grid}
            accessible
            accessibilityLabel={t('challenges.history.a11y', { complete: counts.complete ?? 0, missed: counts.missed ?? 0 })}
          >
            {cells.map(({ p, state }) => (
              <View
                key={p.start}
                style={[styles.cell, { backgroundColor: COLORS[state].bg, borderColor: COLORS[state].border }]}
                accessibilityLabel={`${formatDay(p.start, locale)}: ${t(`challenges.history.${state}`)}`}
              />
            ))}
          </View>
          <View style={styles.legend} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            {LEGEND.map(s => (
              <View key={s} style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: COLORS[s].bg, borderColor: COLORS[s].border }]} />
                <Text style={text(typography.secondary, palette.textSecondary)}>{t(`challenges.history.${s}`)}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </Card>
  );
};

const CELL = 18;

const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md) },
  placeholder: { height: scaleHeight(60) },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleWidth(5) },
  cell: { width: moderateScale(CELL), height: moderateScale(CELL), borderRadius: moderateScale(5), borderWidth: 1.5 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleWidth(spacing.md), marginTop: scaleHeight(spacing.md) },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: scaleWidth(spacing.xxs) },
  dot: { width: moderateScale(10), height: moderateScale(10), borderRadius: moderateScale(3), borderWidth: 1.5 },
});

export default HistoryGrid;
