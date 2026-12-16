/**
 * Admin Stats: growth of the last 7 days (registrations, active users, platforms, habit activity).
 * Admin only (ADMIN_STATS_USER_IDS; the API answers 403 to anyone else). English only, like other admin tools.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Activity, CloudOff, Lock, UserPlus, Users, TrendingUp } from 'lucide-react-native';

import type { NavigationProps } from '../../navigation/navigation';
import { EmptyState, ScreenHeader } from '../../components/common';
import StatCard from '../../components/adminStats/StatCard';
import ChangeBadge from '../../components/adminStats/ChangeBadge';
import ChartSection, { type ValueRow } from '../../components/adminStats/ChartSection';
import DayBarChart, { type BarSeries } from '../../components/adminStats/DayBarChart';
import DayLineChart from '../../components/adminStats/DayLineChart';
import PlatformChart from '../../components/adminStats/PlatformChart';
import HabitStatsTable from '../../components/adminStats/HabitStatsTable';
import Segmented from '../../components/adminStats/Segmented';
import AdminStatsSkeleton from '../../components/adminStats/AdminStatsSkeleton';
import { formatDecimal, formatInt, longDate, shortDate, signed } from '../../components/adminStats/adminFormat';
import { useAdminStats } from '../../hooks/adminStats/useAdminStats';
import { trackUserActivity } from '../../services/trackingService';
import type { AdminHabitsDay, AdminStatsOverview } from '../../services/adminStats/types';
import { accents, palette, spacing, text, typography } from '../../styles/designTokens';
import { scaleHeight, scaleWidth } from '../../styles/responsive';

type HabitMetric = 'habitsAdded' | 'usersTracked' | 'trackingEntries';
const HABIT_METRICS: { value: HabitMetric; label: string }[] = [
  { value: 'habitsAdded', label: 'Habits added' },
  { value: 'usersTracked', label: 'Users tracked' },
  { value: 'trackingEntries', label: 'Tracking entries' },
];

const pct = (n: number) => `${signed(n, true)}%`;

const AdminStatsScreen: React.FC<NavigationProps<'AdminStats'>> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const stats = useAdminStats();

  useEffect(() => {
    trackUserActivity('AdminStats');
  }, []);

  let content: React.ReactNode;
  if (stats.data) {
    content = <Overview data={stats.data} />;
  } else if (stats.loading) {
    content = <AdminStatsSkeleton />;
  } else if (stats.errorKind === 'forbidden') {
    content = <EmptyState icon={Lock} title="Not allowed" message="This screen is only for Habitly admins." style={styles.state} />;
  } else {
    content = (
      <EmptyState
        icon={CloudOff}
        tone="error"
        title={stats.errorKind === 'offline' ? 'You are offline' : 'Could not load stats'}
        message={stats.errorKind === 'offline' ? 'Check your connection and try again.' : 'Something went wrong on the server. Please try again.'}
        actionLabel="Retry"
        onAction={() => stats.reload()}
        style={styles.state}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor={palette.bg} />
      <ScreenHeader title="Admin Stats" onBack={() => navigation.goBack()} backAccessibilityLabel="Go back" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: scaleHeight(40) + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          stats.errorKind === 'forbidden' ? undefined : (
            <RefreshControl refreshing={stats.refreshing} onRefresh={() => stats.reload(true)} tintColor={palette.brandStart} colors={[palette.brandStart]} />
          )
        }
      >
        {stats.data && stats.errorKind && stats.errorKind !== 'forbidden' ? (
          <Text style={[text(typography.secondary, palette.warning), styles.stale]}>Could not refresh. Showing the last loaded numbers.</Text>
        ) : null}
        {content}
      </ScrollView>
    </SafeAreaView>
  );
};

/** Everything below the header once data is loaded. */
const Overview: React.FC<{ data: AdminStatsOverview }> = ({ data }) => {
  const { summary } = data;
  const today = data.to;
  const [habitMetric, setHabitMetric] = useState<HabitMetric>('habitsAdded');

  const view = useMemo(() => {
    const days = data.registrations.map(d => d.date);
    const regValues = data.registrations.map(d => d.count);
    const newToday = regValues[regValues.length - 1] ?? 0;
    const newYesterday = regValues[regValues.length - 2] ?? 0;
    const rows = (list: { date: string; count: number }[]): ValueRow[] =>
      list.map(d => ({ label: longDate(d.date), value: formatInt(d.count), highlight: d.date === today }));
    return {
      days,
      regSeries: [{ key: 'reg', name: 'Registrations', color: palette.brandStart, values: regValues }] as BarSeries[],
      regRows: rows(data.registrations),
      activeDays: data.activeUsers.map(d => d.date),
      activeValues: data.activeUsers.map(d => d.count),
      activeRows: rows(data.activeUsers),
      newToday,
      newChange: newToday - newYesterday,
    };
  }, [data, today]);

  const habitView = useMemo(() => {
    const label = HABIT_METRICS.find(m => m.value === habitMetric)?.label ?? '';
    const values = data.habits.map((d: AdminHabitsDay) => d[habitMetric]);
    return {
      days: data.habits.map(d => d.date),
      series: [{ key: habitMetric, name: label, color: accents.productivity, values }] as BarSeries[],
      rows: data.habits.map(d => ({ label: longDate(d.date), value: formatInt(d[habitMetric]), highlight: d.date === today })),
      label,
    };
  }, [data.habits, habitMetric, today]);

  const activeChange = summary.activeToday - summary.activeYesterday;

  return (
    <>
      <Text style={[text(typography.secondary, palette.textMuted), styles.subtitle]}>
        Last {data.days} days · {shortDate(data.from)} – {shortDate(data.to)} · refreshed every 5 min
      </Text>

      <View style={styles.row}>
        <StatCard
          icon={UserPlus}
          color={palette.brandStart}
          label="New users today"
          value={formatInt(view.newToday)}
          change={{ value: view.newChange, label: `${signed(view.newChange)} vs yesterday` }}
        />
        <StatCard
          icon={Activity}
          color={accents.default}
          label="Active today"
          value={formatInt(summary.activeToday)}
          change={{ value: activeChange, label: `${signed(activeChange)} vs yesterday` }}
        />
      </View>
      <View style={styles.row}>
        <StatCard icon={Users} color={accents.learning} label="Total users" value={formatInt(summary.totalUsers)} note="All time" />
        <StatCard
          icon={TrendingUp}
          color={accents.mindfulness}
          label={`New users in ${data.days} days`}
          value={formatInt(summary.registeredInRange)}
          change={{
            value: summary.registeredGrowthPercent,
            label: pct(summary.registeredGrowthPercent),
            accessibilityLabel: `${pct(summary.registeredGrowthPercent)} vs the previous ${data.days} days (${formatInt(summary.registeredPrevRange)})`,
          }}
          note={`Prev ${data.days} days: ${formatInt(summary.registeredPrevRange)}`}
        />
      </View>
      <Text style={[text(typography.secondary, palette.textSecondary), styles.avg]}>
        Avg daily active: <Text style={text(typography.counter)}>{formatDecimal(summary.avgDailyActive)}</Text> users / day
      </Text>

      <ChartSection title="New registrations" subtitle="Sign-ups per day" rows={view.regRows}>
        <DayBarChart days={view.days} series={view.regSeries} today={today} emptyText="No registrations in these 7 days" />
      </ChartSection>

      <ChartSection
        title="Daily active users"
        subtitle="Opened the app, added or tracked a habit"
        rows={view.activeRows}
        right={
          <ChangeBadge
            value={summary.activeGrowthPercent}
            label={pct(summary.activeGrowthPercent)}
            accessibilityLabel={`Average daily active ${pct(summary.activeGrowthPercent)} vs the previous ${data.days} days`}
          />
        }
      >
        <DayLineChart days={view.activeDays} values={view.activeValues} color={accents.default} today={today} emptyText="No active users in these 7 days" />
      </ChartSection>

      <PlatformChart platform={data.platform} today={today} />

      <ChartSection
        title="Habit activity"
        subtitle={`${formatInt(summary.habitsAddedInRange)} habits added · ${formatInt(summary.trackingEntriesInRange)} tracking entries`}
        rows={habitView.rows}
      >
        <Segmented options={HABIT_METRICS} value={habitMetric} onChange={setHabitMetric} />
        <DayBarChart days={habitView.days} series={habitView.series} today={today} emptyText={`No ${habitView.label.toLowerCase()} in these 7 days`} />
        <HabitStatsTable rows={data.habits} today={today} />
      </ChartSection>
    </>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.bg },
  content: { paddingHorizontal: scaleWidth(spacing.lg), paddingTop: scaleHeight(spacing.md) },
  subtitle: { marginBottom: scaleHeight(spacing.md) },
  row: { flexDirection: 'row', gap: scaleWidth(spacing.md), marginBottom: scaleHeight(spacing.md) },
  avg: { marginBottom: scaleHeight(spacing.md) },
  stale: { marginBottom: scaleHeight(spacing.sm) },
  state: { marginTop: scaleHeight(40) },
});

export default AdminStatsScreen;
