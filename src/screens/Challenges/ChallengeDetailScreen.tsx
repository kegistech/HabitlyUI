/**
 * Challenge detail: header, status banner, Join / Leave, stats row, the period's task checklist
 * (optimistic tracking), my progress, my history, leaderboard, and links to Stats, Participants
 * (admin) and Edit (admin, or the creator while Pending / Rejected).
 */
import React, { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { BarChart3, CalendarDays, Hourglass, Pencil, Percent, UserCheck, Users } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import type { NavigationProps } from '../../navigation/navigation';
import { AppButton, Card, Chip, EmptyState, MenuRow, ThemedModal } from '../../components/common';
import StatsScreenFrame from '../../components/stats/StatsScreenFrame';
import StatTile from '../../components/stats/StatTile';
import StatusBanner from '../../components/challenges/StatusBanner';
import TaskChecklist from '../../components/challenges/TaskChecklist';
import MyProgressCard from '../../components/challenges/MyProgressCard';
import HistoryGrid from '../../components/challenges/HistoryGrid';
import LeaderboardCard from '../../components/challenges/LeaderboardCard';
import { DetailSkeleton } from '../../components/challenges/ChallengeSkeletons';
import { dateRange, frequencyColor, frequencyLabel, targetLabel, timeLabel } from '../../components/challenges/challengeFormat';
import { useChallengeAdmin, useChallengeDetail, useChallengeStats, useLeaderboard, useMyProgress, type TrackAction } from '../../hooks/challenges';
import { percent, trackBlock } from '../../services/challenges/challengeLogic';
import { challengeErrorText } from '../../services/challenges/challengeErrors';
import { challengeToday } from '../../services/challenges/challengeRepository';
import { trackUserActivity } from '../../services/trackingService';
import type { ChallengeTask } from '../../services/challenges/types';
import { accents, palette, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';

const ChallengeDetailScreen: React.FC<NavigationProps<'ChallengeDetail'>> = ({ navigation, route }) => {
  const { id, name } = route.params;
  const { t, i18n } = useTranslation();
  const locale = i18n.language || 'en';
  const { isAdmin } = useChallengeAdmin();
  const detail = useChallengeDetail(id);
  const d = detail.data;
  const joined = Boolean(d?.myProgress);
  const board = useLeaderboard(id);
  const stats = useChallengeStats(id);
  const history = useMyProgress(id, joined);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const reloadAll = useCallback(
    (pull: boolean) => {
      detail.reload(pull);
      board.reload(pull);
      stats.reload(pull);
      history.reload(pull);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [detail.reload, board.reload, stats.reload, history.reload],
  );

  // Back from Edit: reload quietly.
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        trackUserActivity('Challenges_Detail');
        return;
      }
      reloadAll(true);
    }, [reloadAll]),
  );

  const run = async (action: () => Promise<void>) => {
    try {
      await action();
      board.reload(true);
      stats.reload(true);
    } catch (e) {
      setErrorText(challengeErrorText(e));
    }
  };

  const onTrack = useCallback(
    (task: ChallengeTask, action: TrackAction) => {
      detail.track(task, action).catch(e => setErrorText(challengeErrorText(e)));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [detail.track],
  );

  const canEdit = d ? (isAdmin ? d.status !== 4 : d.status === 1 || d.status === 3) : false;
  const canJoin = d ? d.status === 2 && d.phase !== 'ended' && !joined : false;

  let body: React.ReactNode;
  if (detail.loading && !d) {
    body = <DetailSkeleton />;
  } else if (!d) {
    body = (
      <EmptyState tone="error" title={t('challenges.states.errorTitle')} message={challengeErrorText(detail.error)} actionLabel={t('challenges.retry')} onAction={() => reloadAll(false)} />
    );
  } else {
    const block = trackBlock(d);
    body = (
      <>
        <StatusBanner detail={d} />

        <Card style={styles.section}>
          <Text style={text(typography.cardTitle)} accessibilityRole="header">
            {d.name}
          </Text>
          <View style={styles.meta}>
            <CalendarDays size={moderateScale(14)} color={palette.textSecondary} />
            <Text style={text(typography.secondary, palette.textSecondary)}>{dateRange(d.startDate, d.endDate, locale)}</Text>
          </View>
          <View style={styles.chips}>
            <Chip label={frequencyLabel(t, d.frequency)} color={frequencyColor(d.frequency)} />
            <Chip label={t('challenges.joinedCount', { count: d.joinedCount })} color={palette.textSecondary} />
            {joined ? <Chip label={t('challenges.joined')} status="success" /> : null}
          </View>
          {d.description ? <Text style={[text(typography.body, palette.textSecondary), styles.description]}>{d.description}</Text> : null}
          <Text style={[text(typography.secondary, palette.textMuted), styles.description]}>{t('challenges.createdBy', { name: d.createdByName })}</Text>
          {!joined ? (
            <View style={styles.taskList}>
              {d.tasks.map(task => (
                <Text key={task.id} style={text(typography.secondary, palette.textPrimary)}>
                  • {task.name} · {targetLabel(t, task.valueOfTask, task.valueTypeId)}
                </Text>
              ))}
            </View>
          ) : null}
          {canJoin ? (
            <AppButton title={t('challenges.join')} onPress={() => run(detail.join)} loading={detail.joinBusy} style={styles.mainButton} />
          ) : joined && d.status !== 4 ? (
            <AppButton title={t('challenges.leave')} variant="secondary" onPress={() => setConfirmLeave(true)} loading={detail.joinBusy} style={styles.mainButton} />
          ) : null}
        </Card>

        <View style={styles.tiles}>
          <StatTile icon={Users} color={palette.defaultAccent} value={d.joinedCount} label={t('challenges.stats.joined')} />
          <StatTile icon={UserCheck} color={palette.success} value={d.trackingTodayCount} label={t('challenges.stats.trackingToday')} />
        </View>
        <View style={styles.tiles}>
          <StatTile icon={Hourglass} color={palette.warning} value={timeLabel(t, d)} label={t('challenges.stats.daysLeft')} />
          <StatTile icon={Percent} color={accents.mindfulness} value={stats.data ? percent(stats.data.averageCompletionRate) : '–'} label={t('challenges.stats.avgCompletion')} />
        </View>

        {joined ? (
          <>
            <TaskChecklist detail={d} block={block} busyTasks={detail.busyTasks} onTrack={onTrack} />
            <MyProgressCard progress={d.myProgress!} />
            <HistoryGrid periods={history.data} today={challengeToday()} loading={history.loading} failed={Boolean(history.error) && !history.data} />
          </>
        ) : null}

        {d.status === 2 ? <LeaderboardCard data={board.data} loading={board.loading} error={board.error} onRetry={() => board.reload(false)} /> : null}

        <Card padding={0} style={styles.section}>
          <MenuRow icon={BarChart3} iconColor={palette.defaultAccent} title={t('challenges.stats.title')} onPress={() => navigation.navigate('ChallengeStats', { id, name: d.name })} divider={isAdmin || canEdit} />
          {isAdmin ? (
            <MenuRow icon={Users} iconColor={palette.defaultAccent} title={t('challenges.participants.title')} onPress={() => navigation.navigate('ChallengeParticipants', { id, name: d.name })} divider={canEdit} />
          ) : null}
          {canEdit ? <MenuRow icon={Pencil} iconColor={palette.defaultAccent} title={t('challenges.edit')} onPress={() => navigation.navigate('ChallengeForm', { id })} /> : null}
        </Card>
      </>
    );
  }

  return (
    <StatsScreenFrame title={d?.name ?? name ?? t('challenges.title')} onBack={() => navigation.goBack()} refreshing={detail.refreshing} onRefresh={() => reloadAll(true)}>
      {body}
      <ThemedModal
        visible={confirmLeave}
        type="warning"
        title={t('challenges.leaveTitle')}
        message={t('challenges.leaveMessage')}
        primaryLabel={t('challenges.leave')}
        destructive
        onPrimary={() => {
          setConfirmLeave(false);
          run(detail.leave);
        }}
        secondaryLabel={t('challenges.keep')}
        onSecondary={() => setConfirmLeave(false)}
      />
      <ThemedModal
        visible={errorText !== null}
        type="error"
        title={t('challenges.states.errorTitle')}
        message={errorText ?? ''}
        primaryLabel={t('challenges.ok')}
        onPrimary={() => setErrorText(null)}
      />
    </StatsScreenFrame>
  );
};

const styles = StyleSheet.create({
  section: { marginBottom: scaleHeight(spacing.md) },
  meta: { flexDirection: 'row', alignItems: 'center', gap: scaleWidth(spacing.xs), marginTop: scaleHeight(spacing.xs) },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleWidth(spacing.xs), marginTop: scaleHeight(spacing.sm) },
  description: { marginTop: scaleHeight(spacing.sm) },
  taskList: { marginTop: scaleHeight(spacing.sm), gap: scaleHeight(spacing.xxs) },
  mainButton: { marginTop: scaleHeight(spacing.md) },
  tiles: { flexDirection: 'row', gap: scaleWidth(spacing.md), marginBottom: scaleHeight(spacing.md) },
});

export default ChallengeDetailScreen;
