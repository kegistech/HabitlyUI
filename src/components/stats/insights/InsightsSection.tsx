import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppButton, EmptyState } from '../../common';
import { SectionLabel } from '../StatsCardHeader';
import { SkeletonBlock } from '../StatsSkeleton';
import StrengthCard from './StrengthCard';
import TrendCard from './TrendCard';
import WeekdayCard from './WeekdayCard';
import TimeTotalsCard from './TimeTotalsCard';
import SmartInsightsCard from './SmartInsightsCard';
import CorrelationsCard from './CorrelationsCard';
import LockedInsights from './LockedInsights';
import { palette, spacing } from '../../../styles/designTokens';
import { moderateScale, scaleHeight } from '../../../styles/responsive';
import type { HabitRef, Insights, Period } from '../../../services/stats/types';

interface Props {
  isPro: boolean;
  period: Period;
  insights: Insights | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  onUnlock: () => void;
  onHabitPress: (h: HabitRef) => void;
  /** All-time completions (free number) for the locked view's headline. */
  completions?: number | null;
}

/** Pro "Insights" section below the badges. Free users see the locked preview. */
const InsightsSection: React.FC<Props> = ({ isPro, period, insights, loading, error, onRetry, onUnlock, onHabitPress, completions }) => {
  const { t } = useTranslation();
  const nameOf = (h: HabitRef) => h.name;

  let body: React.ReactNode;
  if (!isPro) {
    body = <LockedInsights onUnlock={onUnlock} completions={completions} />;
  } else if (loading && !insights) {
    body = (
      <View style={styles.skeleton}>
        <SkeletonBlock style={styles.block} />
        <SkeletonBlock style={styles.blockSmall} />
      </View>
    );
  } else if (error && !insights) {
    body = (
      <EmptyState tone="error" title={t('stats.states.loadFailed')} message={t('stats.insights.error')} actionLabel={t('stats.retry')} onAction={onRetry} />
    );
  } else if (insights) {
    body = (
      <>
        <StrengthCard strength={insights.strength} nameOf={nameOf} onHabitPress={onHabitPress} />
        <TrendCard trend={insights.trend} period={period} />
        <WeekdayCard weekdays={insights.weekdays} />
        {insights.time ? <TimeTotalsCard time={insights.time} /> : null}
        <SmartInsightsCard smart={insights.smart} />
        <CorrelationsCard correlations={insights.correlations} nameOf={nameOf} />
      </>
    );
  } else {
    body = <AppButton title={t('stats.retry')} variant="secondary" onPress={onRetry} />;
  }

  return (
    <View style={styles.section}>
      <SectionLabel title={t('stats.insights.title')} />
      {body}
    </View>
  );
};

const styles = StyleSheet.create({
  section: { marginTop: scaleHeight(spacing.sm) },
  skeleton: { gap: scaleHeight(spacing.md) },
  block: { height: scaleHeight(220), borderRadius: moderateScale(18), backgroundColor: palette.card },
  blockSmall: { height: scaleHeight(140), borderRadius: moderateScale(18), backgroundColor: palette.card },
});

export default InsightsSection;
