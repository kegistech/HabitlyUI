/**
 * Challenge stats (everyone): joined, active today, average completion, daily trend (trackers vs
 * completers) and per-task completion. Admins also see drop-off, new joins in 7 days and pending approvals.
 * The trend length is what the API returns (the last days of the challenge up to today).
 */
import React, { useCallback, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Activity, Clock, LogOut, Percent, Trophy, UserPlus, Users } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import type { NavigationProps } from '../../navigation/navigation';
import { Card, EmptyState, ProgressBar } from '../../components/common';
import StatsScreenFrame from '../../components/stats/StatsScreenFrame';
import StatTile from '../../components/stats/StatTile';
import { SectionLabel, StatsCardHeader } from '../../components/stats/StatsCardHeader';
import TrendChart from '../../components/challenges/TrendChart';
import { DetailSkeleton } from '../../components/challenges/ChallengeSkeletons';
import { useChallengeStats } from '../../hooks/challenges';
import { percent } from '../../services/challenges/challengeLogic';
import { challengeErrorText } from '../../services/challenges/challengeErrors';
import { trackUserActivity } from '../../services/trackingService';
import { accents, palette, spacing, text, typography } from '../../styles/designTokens';
import { scaleHeight, scaleWidth } from '../../styles/responsive';

const ChallengeStatsScreen: React.FC<NavigationProps<'ChallengeStats'>> = ({ navigation, route }) => {
  const { id, name } = route.params;
  const { t } = useTranslation();
  const stats = useChallengeStats(id);
  const s = stats.data;

  const tracked = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!tracked.current) {
        tracked.current = true;
        trackUserActivity('Challenges_Stats');
      }
    }, []),
  );

  let body: React.ReactNode;
  if (stats.loading && !s) {
    body = <DetailSkeleton />;
  } else if (!s) {
    body = <EmptyState tone="error" title={t('challenges.states.errorTitle')} message={challengeErrorText(stats.error)} actionLabel={t('challenges.retry')} onAction={() => stats.reload()} />;
  } else {
    body = (
      <>
        <View style={styles.tiles}>
          <StatTile icon={Users} color={palette.defaultAccent} value={s.joinedCount} label={t('challenges.stats.joined')} />
          <StatTile icon={Activity} color={palette.success} value={s.activeTodayCount} label={t('challenges.stats.activeToday')} />
        </View>
        <View style={styles.tiles}>
          <StatTile icon={Percent} color={accents.mindfulness} value={percent(s.averageCompletionRate)} label={t('challenges.stats.avgCompletion')} />
          <StatTile icon={Trophy} color={palette.gold} value={s.completedAllCount} label={t('challenges.stats.perfect')} />
        </View>

        <TrendChart points={s.dailyTrend} />

        <Card style={styles.section}>
          <StatsCardHeader title={t('challenges.stats.tasks')} />
          {s.taskStats.map(task => (
            <View key={task.taskId} style={styles.taskRow} accessible accessibilityLabel={`${task.name}: ${percent(task.completionRate)}`}>
              <View style={styles.taskTop}>
                <Text style={[text(typography.bodyStrong), styles.flex]} numberOfLines={1}>
                  {task.name}
                </Text>
                <Text style={text(typography.counter, palette.textSecondary)}>{percent(task.completionRate)}</Text>
              </View>
              <ProgressBar progress={task.completionRate / 100} style={styles.bar} />
            </View>
          ))}
        </Card>

        {s.admin ? (
          <>
            <SectionLabel title={t('challenges.stats.adminSection')} />
            <View style={styles.tiles}>
              <StatTile icon={LogOut} color={palette.danger} value={`${s.admin.dropOffRate}%`} label={t('challenges.stats.dropOff', { count: s.admin.leftCount })} />
              <StatTile icon={UserPlus} color={palette.success} value={s.admin.newJoinsLast7Days} label={t('challenges.stats.newJoins')} />
            </View>
            <View style={styles.tiles}>
              <StatTile icon={Clock} color={palette.warning} value={s.admin.pendingApprovalCount} label={t('challenges.stats.pending')} />
              <StatTile icon={Activity} color={palette.defaultAccent} value={s.activeThisPeriodCount} label={t('challenges.stats.activePeriod')} />
            </View>
          </>
        ) : null}
      </>
    );
  }

  return (
    <StatsScreenFrame title={t('challenges.stats.screenTitle', { name })} onBack={() => navigation.goBack()} refreshing={stats.refreshing} onRefresh={() => stats.reload(true)}>
      {body}
    </StatsScreenFrame>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  tiles: { flexDirection: 'row', gap: scaleWidth(spacing.md), marginBottom: scaleHeight(spacing.md) },
  section: { marginBottom: scaleHeight(spacing.md) },
  taskRow: { paddingVertical: scaleHeight(spacing.xs) },
  taskTop: { flexDirection: 'row', alignItems: 'center', gap: scaleWidth(spacing.sm) },
  bar: { marginTop: scaleHeight(spacing.xs) },
});

export default ChallengeStatsScreen;
