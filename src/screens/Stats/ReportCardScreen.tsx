import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import type Svg from 'react-native-svg';
import { Share2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { AppButton, Chip, EmptyState, Loader } from '../../components/common';
import StatsScreenFrame from '../../components/stats/StatsScreenFrame';
import ProGate from '../../components/stats/ProGate';
import ReportCardSvg from '../../components/stats/ReportCardSvg';
import { formatPeriodTitle, weekdayName } from '../../components/stats/statsFormat';
import { useStatsAccess } from '../../hooks/useStatsAccess';
import { openStatsPaywall } from '../../services/stats/statsPaywall';
import { useStatsFirstDay } from '../../hooks/useStatsFirstDay';
import { clearStatsMemoryCache } from '../../services/stats/statsCache';
import { statsErrorText } from '../../services/stats/statsErrors';
import { getLifetime, getReportCard } from '../../services/stats/statsRepository';
import { shareFile, writeShareFile } from '../../services/stats/shareFile';
import { trackUserActivity } from '../../services/trackingService';
import { palette, spacing } from '../../styles/designTokens';
import { scaleHeight, scaleWidth } from '../../styles/responsive';
import type { NavigationProps } from '../../navigation/navigation';
import type { ReportCard } from '../../services/stats/types';

type ReportPeriod = 'week' | 'month';

/** Weekly / monthly report card. Basic fields for everyone; the Pro part is locked for free users. Share = PNG image. */
const ReportCardScreen: React.FC<NavigationProps<'ReportCard'>> = ({ navigation }) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language || 'en';
  const { width } = useWindowDimensions();
  const { isPro, loading: accessLoading } = useStatsAccess();
  const firstDay = useStatsFirstDay();
  const svgRef = useRef<Svg>(null);
  const [period, setPeriod] = useState<ReportPeriod>('week');
  const [card, setCard] = useState<ReportCard | null>(null);
  const [offlineSince, setOfflineSince] = useState<number | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [sharing, setSharing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (accessLoading) {
      return;
    }
    setError(null);
    setCard(null);
    try {
      const life = await getLifetime(firstDay);
      const res = await getReportCard(period, firstDay, isPro, life.data.totals.daysTracked);
      setCard(res.data);
      setOfflineSince(res.offlineSince ?? life.offlineSince);
    } catch (e) {
      if (__DEV__) {
        console.warn('[Stats] report card failed', e);
      }
      setError(e);
    }
  }, [period, firstDay, isPro, accessLoading]);

  useEffect(() => {
    trackUserActivity('Stats_ReportCard');
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const refresh = async () => {
    setRefreshing(true);
    clearStatsMemoryCache();
    await load();
    setRefreshing(false);
  };

  const share = () => {
    const svg = svgRef.current;
    if (!svg || !card || sharing) {
      return;
    }
    setSharing(true);
    trackUserActivity(`Stats_ReportShare_${period}`);
    svg.toDataURL(
      async (base64: string) => {
        try {
          const path = await writeShareFile(`habitzest-report-${card.range.start}.png`, base64, 'base64');
          await shareFile(path, 'image/png', t('stats.report.shareTitle'));
        } catch (e) {
          if (__DEV__) {
            console.warn('[Stats] report share failed', e);
          }
        } finally {
          setSharing(false);
        }
      },
      { width: 1080, height: Math.round((1080 * (isPro ? 440 : 330)) / 340) },
    );
  };

  const cardWidth = width - scaleWidth(spacing.lg) * 2;
  const pro =
    isPro && card
      ? {
          strength: `${card.pro.strength}/100`,
          bestDay: card.pro.bestWeekday !== null ? weekdayName(card.pro.bestWeekday, locale) : '—',
          topHabit: card.pro.topHabit ?? '—',
          trend: card.pro.trendDelta !== null ? `${card.pro.trendDelta > 0 ? '+' : ''}${card.pro.trendDelta}%` : '—',
        }
      : null;

  let body: React.ReactNode;
  if (accessLoading || (!card && !error)) {
    body = <Loader />;
  } else if (error || !card) {
    body = <EmptyState tone="error" title={t('stats.states.loadFailed')} message={statsErrorText(error, t('stats.report.error'))} actionLabel={t('stats.retry')} onAction={load} />;
  } else {
    body = (
      <>
        <View
          style={styles.cardWrap}
          accessible
          accessibilityLabel={t('stats.report.a11y', {
            rate: card.completionRate,
            completed: card.totalCompleted,
            perfect: card.perfectDays,
            streak: card.currentStreak,
          })}
        >
          <ReportCardSvg
            ref={svgRef}
            width={cardWidth}
            rate={card.completionRate}
            completed={card.totalCompleted}
            perfectDays={card.perfectDays}
            streak={card.currentStreak}
            pro={pro}
            labels={{
              brand: 'HabitZest',
              title: t(`stats.report.title.${period}`),
              range: formatPeriodTitle(card.range, locale, t('stats.allTime')),
              rateLabel: t('stats.habitCompletionRate'),
              completed: t('stats.report.completed'),
              perfectDays: t('stats.report.perfectDays'),
              streak: t('stats.report.streak'),
              proTitle: t('stats.report.proTitle'),
              strength: t('stats.insights.strength.title'),
              bestDay: t('stats.report.bestDay'),
              topHabit: t('stats.report.topHabit'),
              trend: t('stats.insights.trend.title'),
            }}
          />
        </View>
        <AppButton title={t('stats.report.share')} onPress={share} loading={sharing} icon={<Share2 size={18} color={palette.textPrimary} />} style={styles.share} />
        {!isPro ? <ProGate place="ReportCard" message={t('stats.report.proLocked')} onUnlock={() => openStatsPaywall(() => navigation.navigate('Subscription'))} /> : null}
      </>
    );
  }

  return (
    <StatsScreenFrame title={t('stats.report.screenTitle')} onBack={() => navigation.goBack()} offlineSince={offlineSince} refreshing={refreshing} onRefresh={refresh}>
      <View style={styles.toggle} accessibilityRole="tablist">
        {(['week', 'month'] as ReportPeriod[]).map(p => (
          <Chip key={p} label={t(`stats.report.toggle.${p}`)} selected={period === p} onPress={() => setPeriod(p)} />
        ))}
      </View>
      {body}
    </StatsScreenFrame>
  );
};

const styles = StyleSheet.create({
  toggle: { flexDirection: 'row', gap: scaleWidth(spacing.sm), marginBottom: scaleHeight(spacing.md) },
  cardWrap: { alignItems: 'center', marginBottom: scaleHeight(spacing.md) },
  share: { marginBottom: scaleHeight(spacing.md) },
});

export default ReportCardScreen;
