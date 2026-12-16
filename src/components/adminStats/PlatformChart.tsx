import React, { memo, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import ChartSection, { type ValueRow } from './ChartSection';
import DayBarChart, { type BarSeries } from './DayBarChart';
import Segmented from './Segmented';
import { PLATFORM_COLORS, PLATFORM_NAMES, formatInt, longDate, share } from './adminFormat';
import { palette, radius, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { AdminStatsPlatform, DayKey } from '../../services/adminStats/types';

type Mode = 'registered' | 'active';
const MODES: { value: Mode; label: string }[] = [
  { value: 'registered', label: 'Registered' },
  { value: 'active', label: 'Active' },
];

/** iOS vs Android per day (grouped bars) for registrations or active users, plus the platform split bar. */
const PlatformChart: React.FC<{ platform: AdminStatsPlatform; today: DayKey }> = ({ platform, today }) => {
  const [mode, setMode] = useState<Mode>('registered');

  const view = useMemo(() => {
    const list = mode === 'registered' ? platform.registrations : platform.active;
    const days = list.map(d => d.date);
    const series: BarSeries[] = [
      { key: 'ios', name: PLATFORM_NAMES.ios, color: PLATFORM_COLORS.ios, values: list.map(d => d.ios) },
      { key: 'android', name: PLATFORM_NAMES.android, color: PLATFORM_COLORS.android, values: list.map(d => d.android) },
    ];
    const unknownDays = list.reduce((s, d) => s + d.unknown, 0);
    const pick = (t: { registered: number; activeToday: number }) => (mode === 'registered' ? t.registered : t.activeToday);
    const totals = { ios: pick(platform.totals.ios), android: pick(platform.totals.android), unknown: pick(platform.totals.unknown) };
    const rows: ValueRow[] = list.map(d => ({
      label: longDate(d.date),
      value: `iOS ${formatInt(d.ios)} · Android ${formatInt(d.android)}${d.unknown ? ` · Unknown ${formatInt(d.unknown)}` : ''}`,
      highlight: d.date === today,
    }));
    return { days, series, unknownDays, totals, rows };
  }, [mode, platform, today]);

  const sum = view.totals.ios + view.totals.android + view.totals.unknown;
  const splitTitle = mode === 'registered' ? 'Split of registrations (7 days)' : 'Split of users active today';

  return (
    <ChartSection title="Platform growth" subtitle="iOS and Android per day" rows={view.rows}>
      <Segmented options={MODES} value={mode} onChange={setMode} />
      <Legend />
      <DayBarChart
        days={view.days}
        series={view.series}
        today={today}
        emptyText={mode === 'registered' ? 'No registrations in these 7 days' : 'No active users in these 7 days'}
      />
      {view.unknownDays > 0 ? (
        <Text style={[text(typography.secondary, palette.textMuted), styles.unknown]}>
          + {formatInt(view.unknownDays)} with unknown platform (older app versions)
        </Text>
      ) : null}
      <SplitBar title={splitTitle} totals={view.totals} sum={sum} />
    </ChartSection>
  );
};

const Legend: React.FC = () => (
  <View style={styles.legend} importantForAccessibility="no-hide-descendants">
    {(['ios', 'android'] as const).map(p => (
      <View key={p} style={styles.legendItem}>
        <View style={[styles.dot, { backgroundColor: PLATFORM_COLORS[p] }]} />
        <Text style={text(typography.secondary, palette.textSecondary)}>{PLATFORM_NAMES[p]}</Text>
      </View>
    ))}
  </View>
);

/** One horizontal bar split by platform, with percentages (unknown only when non-zero). */
const SplitBar: React.FC<{ title: string; totals: { ios: number; android: number; unknown: number }; sum: number }> = ({ title, totals, sum }) => {
  const parts = (['ios', 'android', 'unknown'] as const).filter(p => p !== 'unknown' || totals.unknown > 0);
  const label = sum > 0 ? parts.map(p => `${PLATFORM_NAMES[p]} ${share(totals[p], sum)}%`).join(', ') : 'No users yet';
  return (
    <View style={styles.split} accessible accessibilityLabel={`${title}: ${label}`}>
      <Text style={[text(typography.label, palette.textMuted), styles.splitTitle]}>{title}</Text>
      <View style={styles.track}>
        {sum > 0
          ? parts.map(p =>
              totals[p] > 0 ? <View key={p} style={{ flex: totals[p], backgroundColor: PLATFORM_COLORS[p] }} /> : null,
            )
          : null}
      </View>
      <View style={styles.splitLabels}>
        {parts.map(p => (
          <Text key={p} style={text(typography.secondary, p === 'unknown' ? palette.textMuted : PLATFORM_COLORS[p])}>
            {PLATFORM_NAMES[p]} {share(totals[p], sum)}% ({formatInt(totals[p])})
          </Text>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', gap: scaleWidth(spacing.md), marginBottom: scaleHeight(spacing.xxs) },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: scaleWidth(spacing.xs) },
  dot: { width: scaleWidth(10), height: scaleWidth(10), borderRadius: scaleWidth(3) },
  unknown: { marginTop: scaleHeight(spacing.xxs) },
  split: { marginTop: scaleHeight(spacing.md) },
  splitTitle: { marginBottom: scaleHeight(spacing.xs) },
  track: {
    height: moderateScale(10),
    borderRadius: radius.pill,
    overflow: 'hidden',
    flexDirection: 'row',
    backgroundColor: palette.track,
  },
  splitLabels: { flexDirection: 'row', flexWrap: 'wrap', columnGap: scaleWidth(spacing.md), rowGap: scaleHeight(2), marginTop: scaleHeight(spacing.xs) },
});

export default memo(PlatformChart);
