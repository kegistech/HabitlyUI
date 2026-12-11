import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card, EmptyState, Loader } from '../../components/common';
import StatsScreenFrame from '../../components/stats/StatsScreenFrame';
import ProGate from '../../components/stats/ProGate';
import PeriodSwitcher from '../../components/stats/PeriodSwitcher';
import { HEATMAP_COLORS } from '../../components/stats/heatmapColors';
import { formatLongDay, formatMonthShort } from '../../components/stats/statsFormat';
import { useStatsAccess } from '../../hooks/useStatsAccess';
import { openStatsPaywall } from '../../services/stats/statsPaywall';
import { useStatsFirstDay } from '../../hooks/useStatsFirstDay';
import { clearStatsMemoryCache } from '../../services/stats/statsCache';
import { statsErrorText } from '../../services/stats/statsErrors';
import { getYearHeatmap } from '../../services/stats/statsRepository';
import { weekdayOf } from '../../services/stats/statsMath';
import { trackUserActivity } from '../../services/trackingService';
import { palette, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { NavigationProps } from '../../navigation/navigation';
import type { HeatmapDay } from '../../services/stats/types';

const CELL = 13;
const GAP = 3;
const LEVELS = [0, 1, 2, 3, 4] as const;

/** Pro: GitHub-style year grid (5 levels), year switcher, tap a day for its numbers. */
const YearHeatmapScreen: React.FC<NavigationProps<'YearHeatmap'>> = ({ navigation }) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language || 'en';
  const { isPro, loading: accessLoading } = useStatsAccess();
  const firstDay = useStatsFirstDay();
  const thisYear = new Date().getFullYear();
  const firstYear = firstDay ? Number(firstDay.slice(0, 4)) : thisYear;
  const [year, setYear] = useState(thisYear);
  const [days, setDays] = useState<HeatmapDay[] | null>(null);
  const [offlineSince, setOfflineSince] = useState<number | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [selected, setSelected] = useState<HeatmapDay | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    setDays(null);
    setSelected(null);
    try {
      const res = await getYearHeatmap(year);
      setDays(res.data);
      setOfflineSince(res.offlineSince);
    } catch (e) {
      if (__DEV__) {
        console.warn('[Stats] heatmap failed', e);
      }
      setError(e);
    }
  }, [year]);

  useEffect(() => {
    trackUserActivity('Stats_YearHeatmap');
  }, []);

  useEffect(() => {
    if (isPro) {
      load();
    }
  }, [isPro, load]);

  const weeks = useMemo(() => {
    if (!days || days.length === 0) {
      return [] as (HeatmapDay | null)[][];
    }
    const cells: (HeatmapDay | null)[] = [...Array(weekdayOf(days[0].date)).fill(null), ...days];
    const out: (HeatmapDay | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      out.push(cells.slice(i, i + 7));
    }
    return out;
  }, [days]);

  /** Month label above the first week that starts in that month. */
  const monthLabels = useMemo(
    () =>
      weeks.map((w, i) => {
        const first = w.find(Boolean);
        if (!first) {
          return null;
        }
        const m = first.date.slice(0, 7);
        const prev = i > 0 ? weeks[i - 1].find(Boolean)?.date.slice(0, 7) : null;
        return m !== prev ? formatMonthShort(m, locale) : null;
      }),
    [weeks, locale],
  );

  const refresh = async () => {
    setRefreshing(true);
    clearStatsMemoryCache();
    await load();
    setRefreshing(false);
  };

  const summary = days ? days.filter(d => d.level === 4).length : 0;

  let body: React.ReactNode;
  if (accessLoading) {
    body = <Loader />;
  } else if (!isPro) {
    body = <ProGate place="YearHeatmap" onUnlock={() => openStatsPaywall(() => navigation.navigate('Subscription'))} />;
  } else {
    body = (
      <>
        <PeriodSwitcher
          title={String(year)}
          onPrev={year > firstYear ? () => setYear(y => y - 1) : undefined}
          onNext={() => setYear(y => y + 1)}
          canGoNext={year < thisYear}
        />
        <Card style={styles.card}>
          {error && !days ? (
            <EmptyState tone="error" title={t('stats.states.loadFailed')} message={statsErrorText(error, t('stats.heatmap.error'))} actionLabel={t('stats.retry')} onAction={load} />
          ) : !days ? (
            <Loader />
          ) : (
            <>
              <Text style={[text(typography.secondary, palette.textSecondary), styles.summary]}>
                {t('stats.heatmap.perfectDays', { days: t('stats.days', { count: summary }) })}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View>
                  <View style={styles.monthRow}>
                    {weeks.map((_, i) => (
                      <View key={i} style={styles.monthCell}>
                        {monthLabels[i] ? (
                          <Text style={styles.monthText} numberOfLines={1}>
                            {monthLabels[i]}
                          </Text>
                        ) : null}
                      </View>
                    ))}
                  </View>
                  <View style={styles.grid}>
                    {weeks.map((w, wi) => (
                      <View key={wi} style={styles.week}>
                        {w.map((d, di) =>
                          d ? (
                            <Pressable
                              key={d.date}
                              onPress={() => setSelected(s => (s?.date === d.date ? null : d))}
                              hitSlop={2}
                              accessibilityRole="button"
                              accessibilityLabel={`${formatLongDay(d.date, locale)}: ${t('stats.heatmap.tooltip', { completed: d.completed, scheduled: d.scheduled })}`}
                              style={[styles.cell, { backgroundColor: HEATMAP_COLORS[d.level] }, selected?.date === d.date && styles.cellSelected]}
                            />
                          ) : (
                            <View key={`e${di}`} style={styles.cellEmpty} />
                          ),
                        )}
                      </View>
                    ))}
                  </View>
                </View>
              </ScrollView>
              <View style={styles.tooltip} accessibilityLiveRegion="polite">
                <Text style={text(typography.secondary, selected ? palette.textPrimary : palette.textMuted)}>
                  {selected
                    ? `${formatLongDay(selected.date, locale)} · ${
                        selected.scheduled > 0 ? t('stats.heatmap.tooltip', { completed: selected.completed, scheduled: selected.scheduled }) : t('stats.heatmap.nothing')
                      }`
                    : t('stats.heatmap.tapHint')}
                </Text>
              </View>
              <View style={styles.legend} importantForAccessibility="no-hide-descendants">
                <Text style={text(typography.secondary, palette.textMuted)}>{t('stats.heatmap.less')}</Text>
                {LEVELS.map(l => (
                  <View key={l} style={[styles.cell, { backgroundColor: HEATMAP_COLORS[l] }]} />
                ))}
                <Text style={text(typography.secondary, palette.textMuted)}>{t('stats.heatmap.more')}</Text>
              </View>
            </>
          )}
        </Card>
      </>
    );
  }

  return (
    <StatsScreenFrame title={t('stats.heatmap.title')} onBack={() => navigation.goBack()} offlineSince={offlineSince} refreshing={refreshing} onRefresh={isPro ? refresh : undefined}>
      {body}
    </StatsScreenFrame>
  );
};

const cellSize = moderateScale(CELL);
const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md) },
  summary: { marginBottom: scaleHeight(spacing.sm) },
  monthRow: { flexDirection: 'row', gap: GAP, marginBottom: scaleHeight(4) },
  monthCell: { width: cellSize, overflow: 'visible' },
  monthText: { fontSize: moderateScale(10), fontWeight: '700', color: palette.textMuted, width: cellSize * 3 },
  grid: { flexDirection: 'row', gap: GAP },
  week: { gap: GAP },
  cell: { width: cellSize, height: cellSize, borderRadius: cellSize / 4 },
  cellEmpty: { width: cellSize, height: cellSize },
  cellSelected: { borderWidth: 2, borderColor: palette.textPrimary },
  tooltip: { minHeight: scaleHeight(36), justifyContent: 'center', marginTop: scaleHeight(spacing.sm) },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: scaleWidth(4) },
});

export default YearHeatmapScreen;
