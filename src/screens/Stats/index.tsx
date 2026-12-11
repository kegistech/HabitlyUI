// src/screens/Stats/index.tsx — Stats tab (redesign; data from services/stats/statsRepository.ts)
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { BarChart3 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import AppLayout from '../AppLayout';
import { RootStackParamList } from '../../navigation/navigation';
import { EmptyState } from '../../components/common';
import PeriodTabs from '../../components/stats/PeriodTabs';
import PeriodSwitcher from '../../components/stats/PeriodSwitcher';
import StreakCard from '../../components/stats/StreakCard';
import MetricsGrid from '../../components/stats/MetricsGrid';
import CompletionChart from '../../components/stats/CompletionChart';
import MotivationCard from '../../components/stats/MotivationCard';
import StatsCalendar from '../../components/stats/StatsCalendar';
import DaySheet from '../../components/stats/DaySheet';
import BadgesRow from '../../components/stats/BadgesRow';
import StatsSkeleton from '../../components/stats/StatsSkeleton';
import StatsTools, { StatsTool } from '../../components/stats/StatsTools';
import InsightsSection from '../../components/stats/insights/InsightsSection';
import { OfflineBanner } from '../../components/stats/StatsScreenFrame';
import { formatPeriodTitle } from '../../components/stats/statsFormat';
import { useStatsAccess } from '../../hooks/useStatsAccess';
import { openStatsPaywall } from '../../services/stats/statsPaywall';
import { useStatsFirstDay } from '../../hooks/useStatsFirstDay';
import { clearStatsMemoryCache } from '../../services/stats/statsCache';
import { statsErrorText } from '../../services/stats/statsErrors';
import {
  getBadges,
  getDayHabits,
  getInsights,
  getLifetime,
  getMonth,
  getMotivation,
  getPeriodStats,
  getStreak,
  getVacationDays,
} from '../../services/stats/statsRepository';
import { trackUserActivity } from '../../services/trackingService';
import { palette, spacing } from '../../styles/designTokens';
import { scaleHeight, scaleWidth } from '../../styles/responsive';
import type {
  BadgesState,
  DayHabit,
  DayKey,
  DayStat,
  HabitRef,
  Insights,
  LifetimeTotals,
  Motivation,
  Period,
  PeriodStats,
  StreakInfo,
} from '../../services/stats/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Stats'>;

/** Week and Month are free; Year and All are Pro. */
const PRO_PERIODS: Period[] = ['year', 'all'];

const earliest = (a: number | null, b: number | null) => (a === null ? b : b === null ? a : Math.min(a, b));

interface Overview {
  streak: StreakInfo;
  totals: LifetimeTotals;
  lookup: Map<DayKey, DayStat>;
  motivation: Motivation;
  badges: BadgesState;
}

const StatsScreen: React.FC<Props> = ({ navigation }) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language || 'en';
  const { isPro, loading: accessLoading } = useStatsAccess();
  const firstDay = useStatsFirstDay();

  const [period, setPeriod] = useState<Period>('month');
  const [offset, setOffset] = useState(0);

  const [overview, setOverview] = useState<Overview | null>(null);
  const [stats, setStats] = useState<PeriodStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [errorCause, setErrorCause] = useState<unknown>(null);
  const [offline, setOffline] = useState<{ overview: number | null; stats: number | null }>({ overview: null, stats: null });
  const [refreshing, setRefreshing] = useState(false);

  // Calendar (its own month, like the old screen)
  const now = new Date();
  const [calMonth, setCalMonth] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 });
  const [calLookup, setCalLookup] = useState<Map<DayKey, DayStat>>(new Map());
  const [calLoading, setCalLoading] = useState(false);
  const [vacation, setVacation] = useState<Set<DayKey>>(new Set());

  // Day sheet
  const [sheetDate, setSheetDate] = useState<DayKey | null>(null);
  const [sheetHabits, setSheetHabits] = useState<DayHabit[] | null>(null);
  const [sheetLoading, setSheetLoading] = useState(false);
  const [sheetError, setSheetError] = useState(false);

  // Insights (Pro)
  const [insights, setInsights] = useState<Insights | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState(false);

  /** Ignores answers from an older request when the period changed meanwhile. */
  const statsReq = useRef(0);

  // effective period: a locked tab never stays selected
  const activePeriod: Period = !isPro && PRO_PERIODS.includes(period) ? 'month' : period;

  useEffect(() => {
    trackUserActivity('Stats');
  }, []);

  const loadOverview = useCallback(async () => {
    try {
      const [streak, life] = await Promise.all([getStreak(), getLifetime(firstDay)]);
      const { totals, lookup } = life.data;
      setOverview({
        streak: streak.data,
        totals,
        lookup,
        motivation: getMotivation(lookup, streak.data, totals.daysTracked),
        badges: getBadges(streak.data.longest, totals),
      });
      setOffline(o => ({ ...o, overview: earliest(streak.offlineSince, life.offlineSince) }));
      return true;
    } catch (e) {
      if (__DEV__) {
        console.warn('[Stats] overview failed', e);
      }
      setErrorCause(e);
      return false;
    }
  }, [firstDay]);

  const loadStats = useCallback(async () => {
    const req = ++statsReq.current;
    setStatsLoading(true);
    try {
      const res = await getPeriodStats(activePeriod, offset, firstDay);
      if (req !== statsReq.current) {
        return true;
      }
      setStats(res.data);
      setOffline(o => ({ ...o, stats: res.offlineSince }));
      return true;
    } catch (e) {
      if (__DEV__) {
        console.warn('[Stats] period stats failed', e);
      }
      setErrorCause(e);
      return false;
    } finally {
      if (req === statsReq.current) {
        setStatsLoading(false);
      }
    }
  }, [activePeriod, offset, firstDay]);

  const loadCalendar = useCallback(async () => {
    setCalLoading(true);
    try {
      const res = await getMonth(calMonth.year, calMonth.month);
      setCalLookup(new Map(res.data.days.map(d => [d.date, d])));
      // same cached response as getMonth
      setVacation((await getVacationDays(calMonth.year, calMonth.month)).days);
    } catch (e) {
      if (__DEV__) {
        console.warn('[Stats] calendar month failed', e);
      }
      setCalLookup(new Map());
      setVacation(new Set());
    } finally {
      setCalLoading(false);
    }
  }, [calMonth]);

  const loadInsights = useCallback(async () => {
    if (!isPro || !stats) {
      return;
    }
    setInsightsLoading(true);
    setInsightsError(false);
    try {
      const res = await getInsights(stats, firstDay, overview?.totals.daysTracked ?? 0);
      setInsights(res.data);
    } catch (e) {
      if (__DEV__) {
        console.warn('[Stats] insights failed', e);
      }
      setInsightsError(true);
    } finally {
      setInsightsLoading(false);
    }
  }, [isPro, stats, firstDay, overview?.totals.daysTracked]);

  // first load + reload when the period changes
  useEffect(() => {
    if (accessLoading) {
      return;
    }
    let active = true;
    (async () => {
      const [a, b] = await Promise.all([overview ? Promise.resolve(true) : loadOverview(), loadStats()]);
      if (active) {
        setError(!a || !b);
      }
    })();
    return () => {
      active = false;
    };
    // overview is loaded once here; refresh/retry reload it explicitly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessLoading, loadStats]);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  useEffect(() => {
    setInsights(null);
    loadInsights();
  }, [loadInsights]);

  // Coming back to the tab (e.g. after ticking habits on Today): refresh quietly from the cache rules.
  useEffect(() => {
    const unsub = navigation.addListener('focus', () => {
      if (overview) {
        loadOverview();
        loadStats();
        loadCalendar();
      }
    });
    return unsub;
  }, [navigation, overview, loadOverview, loadStats, loadCalendar]);

  const reloadAll = async () => {
    clearStatsMemoryCache();
    const [a, b] = await Promise.all([loadOverview(), loadStats(), loadCalendar()]);
    setError(!a || !b);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await reloadAll();
    setRefreshing(false);
  };

  const onRetry = () => {
    trackUserActivity('Stats_Retry');
    setError(false);
    reloadAll();
  };

  const goPaywall = () => openStatsPaywall(() => navigation.navigate('Subscription'));

  const onPeriodChange = (p: Period) => {
    if (!isPro && PRO_PERIODS.includes(p)) {
      trackUserActivity(`Stats_ProLocked_${p}`);
      goPaywall();
      return;
    }
    if (p === period) {
      return;
    }
    trackUserActivity(`Stats_Period_${p}`);
    setPeriod(p);
    setOffset(0);
  };

  const openDay = async (date: DayKey) => {
    trackUserActivity('Stats_DayOpened');
    setSheetDate(date);
    setSheetHabits(null);
    setSheetError(false);
    setSheetLoading(true);
    try {
      const res = await getDayHabits(date);
      setSheetHabits(res.data);
    } catch {
      setSheetError(true);
    } finally {
      setSheetLoading(false);
    }
  };

  const openTool = (tool: StatsTool) => {
    if (tool === 'heatmap' || tool === 'export') {
      if (!isPro) {
        trackUserActivity(`Stats_ProLocked_${tool}`);
        goPaywall();
        return;
      }
      navigation.navigate(tool === 'heatmap' ? 'YearHeatmap' : 'ExportData');
      return;
    }
    navigation.navigate('ReportCard');
  };

  const openHabit = (habit: HabitRef) => navigation.navigate('StatsHabitDetail', { habit });

  const shiftCalendar = (delta: number) =>
    setCalMonth(({ year, month }) => {
      const m = month - 1 + delta;
      return { year: year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 + 1 };
    });

  const offlineSince = earliest(offline.overview, offline.stats);
  const isNewUser = overview !== null && overview.totals.daysTracked === 0 && stats !== null && stats.isEmpty;

  let content: React.ReactNode;
  if (accessLoading || (!error && (!overview || !stats))) {
    content = <StatsSkeleton />;
  } else if (error && (!overview || !stats)) {
    content = (
      <EmptyState
        tone="error"
        title={t('stats.states.loadFailed')}
        message={statsErrorText(errorCause, t('stats.errors.fetchFailedMessage'))}
        actionLabel={t('stats.retry')}
        onAction={onRetry}
        style={styles.state}
      />
    );
  } else if (overview && stats && isNewUser) {
    content = (
      <>
        <MotivationCard motivation={overview.motivation} />
        <EmptyState
          icon={BarChart3}
          title={t('stats.states.emptyTitle')}
          message={t('stats.states.emptyMessage')}
          actionLabel={t('stats.states.emptyAction')}
          onAction={() => navigation.navigate('Dashboard')}
          style={styles.state}
        />
        <BadgesRow badges={overview.badges} />
      </>
    );
  } else if (overview && stats) {
    content = (
      <>
        <PeriodTabs value={activePeriod} onChange={onPeriodChange} locked={isPro ? [] : PRO_PERIODS} />
        {activePeriod !== 'all' ? (
          <PeriodSwitcher
            title={formatPeriodTitle(stats.range, locale, t('stats.allTime'))}
            onPrev={() => setOffset(o => o - 1)}
            onNext={() => setOffset(o => Math.min(0, o + 1))}
            canGoNext={offset < 0}
          />
        ) : null}
        <StreakCard streak={overview.streak} />
        <View style={statsLoading ? styles.dim : undefined}>
          <MetricsGrid metrics={stats.metrics} />
          <CompletionChart bars={stats.chart} period={activePeriod} />
        </View>
        <MotivationCard motivation={overview.motivation} />
        <StatsCalendar
          year={calMonth.year}
          month={calMonth.month}
          lookup={calLookup}
          vacation={vacation}
          loading={calLoading}
          onPrev={() => shiftCalendar(-1)}
          onNext={() => shiftCalendar(1)}
          onDayPress={openDay}
        />
        <BadgesRow badges={overview.badges} />
        <InsightsSection
          isPro={isPro}
          period={activePeriod}
          insights={insights}
          loading={insightsLoading}
          error={insightsError}
          onRetry={loadInsights}
          onUnlock={goPaywall}
          onHabitPress={openHabit}
          completions={overview?.totals.completions ?? null}
        />
        <StatsTools isPro={isPro} onOpen={openTool} />
      </>
    );
  }

  return (
    <AppLayout navigation={navigation} currentRoute="Stats" title={t('stats.title')} hideProButton>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.brandStart} colors={[palette.brandStart]} />}
      >
        {offlineSince && overview ? <OfflineBanner since={offlineSince} /> : null}
        {content}
      </ScrollView>
      <DaySheet
        date={sheetDate}
        habits={sheetHabits}
        loading={sheetLoading}
        error={sheetError}
        onRetry={() => sheetDate && openDay(sheetDate)}
        onClose={() => setSheetDate(null)}
      />
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingTop: scaleHeight(spacing.md),
    paddingBottom: scaleHeight(100),
  },
  state: { marginVertical: scaleHeight(spacing.xl) },
  dim: { opacity: 0.6 },
});

export default StatsScreen;
