import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card, EmptyState, Loader } from '../../components/common';
import StatsScreenFrame from '../../components/stats/StatsScreenFrame';
import ProGate from '../../components/stats/ProGate';
import { StatsCardHeader } from '../../components/stats/StatsCardHeader';
import MiniHeatmap from '../../components/stats/MiniHeatmap';
import Gauge from '../../components/stats/insights/Gauge';
import WeekdayBars from '../../components/stats/insights/WeekdayBars';
import { formatMinutes } from '../../components/stats/statsFormat';
import { useStatsAccess } from '../../hooks/useStatsAccess';
import { openStatsPaywall } from '../../services/stats/statsPaywall';
import { useStatsFirstDay } from '../../hooks/useStatsFirstDay';
import { clearStatsMemoryCache } from '../../services/stats/statsCache';
import { statsErrorText } from '../../services/stats/statsErrors';
import { getHabitInsight } from '../../services/stats/statsRepository';
import { trackUserActivity } from '../../services/trackingService';
import { palette, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { NavigationProps } from '../../navigation/navigation';
import type { HabitInsight } from '../../services/stats/types';

/** Pro: one habit's streak, longest, rate, strength, weekdays, 90-day heatmap and totals. */
const StatsHabitDetailScreen: React.FC<NavigationProps<'StatsHabitDetail'>> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const { habit } = route.params;
  const { isPro, loading: accessLoading } = useStatsAccess();
  const firstDay = useStatsFirstDay();
  const [data, setData] = useState<HabitInsight | null>(null);
  const [offlineSince, setOfflineSince] = useState<number | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await getHabitInsight(habit, firstDay);
      setData(res.data);
      setOfflineSince(res.offlineSince);
    } catch (e) {
      if (__DEV__) {
        console.warn('[Stats] habit detail failed', e);
      }
      setError(e);
    }
  }, [habit, firstDay]);

  useEffect(() => {
    trackUserActivity('Stats_HabitDetail');
  }, []);

  useEffect(() => {
    if (isPro) {
      load();
    }
  }, [isPro, load]);

  const refresh = async () => {
    setRefreshing(true);
    clearStatsMemoryCache();
    await load();
    setRefreshing(false);
  };

  const goPaywall = () => openStatsPaywall(() => navigation.navigate('Subscription'));

  let body: React.ReactNode;
  if (accessLoading) {
    body = <Loader />;
  } else if (!isPro) {
    body = <ProGate place="HabitDetail" onUnlock={goPaywall} />;
  } else if (error && !data) {
    body = <EmptyState tone="error" title={t('stats.states.loadFailed')} message={statsErrorText(error, t('stats.habitDetail.error'))} actionLabel={t('stats.retry')} onAction={load} />;
  } else if (!data) {
    body = <Loader />;
  } else {
    body = (
      <>
        <View style={styles.grid}>
          <Tile label={t('stats.habitDetail.currentStreak')} value={t('stats.days', { count: data.currentStreak })} />
          <Tile label={t('stats.habitDetail.longestStreak')} value={t('stats.days', { count: data.longestStreak })} />
          <Tile label={t('stats.habitDetail.completionRate')} value={`${data.completionRate}%`} />
          <Tile
            label={data.totalMinutes !== null ? t('stats.habitDetail.totalMinutes') : t('stats.habitDetail.totalCount')}
            value={data.totalMinutes !== null ? formatMinutes(data.totalMinutes, t) : String(data.totalCount)}
          />
        </View>
        <Card style={styles.card}>
          <StatsCardHeader title={t('stats.insights.strength.title')} />
          <View style={styles.gaugeRow} accessible accessibilityLabel={`${t('stats.insights.strength.title')}: ${data.strength}`}>
            <Gauge value={data.strength} color={habit.color} />
            <Text style={[text(typography.secondary, palette.textSecondary), styles.flex]}>{t('stats.insights.strength.subtitle')}</Text>
          </View>
        </Card>
        <Card style={styles.card}>
          <StatsCardHeader title={t('stats.insights.weekday.title')} />
          <WeekdayBars days={data.weekdays} />
        </Card>
        <Card style={styles.card}>
          <StatsCardHeader title={t('stats.habitDetail.last90')} />
          <View accessible accessibilityLabel={`${t('stats.habitDetail.last90')}: ${data.completionRate}%`}>
            <MiniHeatmap days={data.heatmap} />
          </View>
        </Card>
      </>
    );
  }

  return (
    <StatsScreenFrame title={habit.name} onBack={() => navigation.goBack()} offlineSince={offlineSince} refreshing={refreshing} onRefresh={isPro ? refresh : undefined}>
      {body}
    </StatsScreenFrame>
  );
};

const Tile: React.FC<{ label: string; value: string }> = ({ label, value }) => {
  return (
    <Card style={styles.tile}>
      <View accessible accessibilityLabel={`${label}: ${value}`}>
        <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
        <Text style={text(typography.secondary, palette.textSecondary)} numberOfLines={2}>
          {label}
        </Text>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: scaleHeight(spacing.md), marginBottom: scaleHeight(spacing.md) },
  tile: { width: '48.3%' },
  tileValue: { fontSize: moderateScale(22), fontWeight: '900', color: palette.textPrimary, letterSpacing: -0.3 },
  card: { marginBottom: scaleHeight(spacing.md) },
  gaugeRow: { flexDirection: 'row', alignItems: 'center', gap: scaleWidth(spacing.lg) },
  flex: { flex: 1 },
});

export default StatsHabitDetailScreen;
