import React, { memo } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Check, Info, Minus, Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Card, ProgressBar, ScalePressable } from '../common';
import { StatsCardHeader } from '../stats/StatsCardHeader';
import { targetLabel } from './challengeFormat';
import { opacity, palette, radius, sizes, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import { todayValueOf, type TrackBlock } from '../../services/challenges/challengeLogic';
import type { ChallengeDetail, ChallengeTask, ChallengeTaskProgress } from '../../services/challenges/types';
import type { TrackAction } from '../../hooks/challenges';

interface Props {
  detail: ChallengeDetail;
  block: TrackBlock;
  busyTasks: Set<number>;
  onTrack: (task: ChallengeTask, action: TrackAction) => void;
}

const TITLE_KEYS = { 1: 'challenges.checklist.today', 2: 'challenges.checklist.week', 3: 'challenges.checklist.month' } as const;

/** "Today / This week / This month" checklist with progress per task, +/- and quick complete. */
const TaskChecklist: React.FC<Props> = ({ detail, block, busyTasks, onTrack }) => {
  const { t } = useTranslation();
  const progress = detail.myProgress?.currentPeriodTasks ?? [];
  const disabled = block !== null;
  return (
    <Card style={styles.card}>
      <StatsCardHeader title={t(TITLE_KEYS[detail.frequency] ?? TITLE_KEYS[1])} />
      {disabled ? (
        <View style={styles.note} accessible accessibilityRole="text">
          <Info size={moderateScale(16)} color={palette.textSecondary} />
          <Text style={[text(typography.secondary, palette.textSecondary), styles.flex]}>{t(`challenges.checklist.blocked.${block}`)}</Text>
        </View>
      ) : null}
      {detail.tasks.map(task => (
        <TaskRow
          key={task.id}
          task={task}
          progress={progress.find(p => p.taskId === task.id)}
          today={disabled ? null : todayOf(detail, progress.find(p => p.taskId === task.id))}
          busy={busyTasks.has(task.id)}
          disabled={disabled}
          onTrack={onTrack}
        />
      ))}
    </Card>
  );
};

const todayOf = (detail: ChallengeDetail, p?: ChallengeTaskProgress) => (p ? todayValueOf(detail.frequency, p) : null);

interface RowProps {
  task: ChallengeTask;
  progress?: ChallengeTaskProgress;
  today: number | null;
  busy: boolean;
  disabled: boolean;
  onTrack: (task: ChallengeTask, action: TrackAction) => void;
}

const TaskRow = memo(({ task, progress, today, busy, disabled, onTrack }: RowProps) => {
  const { t } = useTranslation();
  const tracked = progress?.tracked ?? 0;
  const target = progress?.target ?? task.valueOfTask;
  const done = progress?.isDone ?? false;
  const step = task.valueTypeId === 2 ? 5 : 1;
  const canMinus = !disabled && !busy && (today ?? 0) > 0;
  const canPlus = !disabled && !busy;
  const amount = `${tracked} / ${targetLabel(t, target, task.valueTypeId)}`;

  return (
    <View style={styles.row}>
      <View style={styles.rowTop}>
        <View style={styles.flex}>
          <Text style={text(typography.bodyStrong)} numberOfLines={2}>
            {task.name}
          </Text>
          <Text style={[text(typography.secondary, done ? palette.success : palette.textSecondary), styles.amount]}>{amount}</Text>
        </View>
        {busy ? <ActivityIndicator size="small" color={palette.brandStart} style={styles.spinner} /> : null}
        <RoundButton
          icon={<Minus size={moderateScale(16)} color={palette.textPrimary} />}
          disabled={!canMinus}
          label={t('challenges.checklist.minusA11y', { task: task.name, count: step })}
          onPress={() => onTrack(task, { delta: -step })}
        />
        <RoundButton
          icon={<Plus size={moderateScale(16)} color={palette.textPrimary} />}
          disabled={!canPlus}
          label={t('challenges.checklist.plusA11y', { task: task.name, count: step })}
          onPress={() => onTrack(task, { delta: step })}
        />
        <RoundButton
          icon={<Check size={moderateScale(18)} color={done ? palette.white : palette.success} />}
          filled={done}
          disabled={!canPlus || done}
          label={done ? t('challenges.checklist.doneA11y', { task: task.name }) : t('challenges.checklist.completeA11y', { task: task.name })}
          onPress={() => onTrack(task, 'complete')}
        />
      </View>
      <ProgressBar progress={target > 0 ? tracked / target : 0} completed={done} style={styles.bar} accessibilityLabel={`${task.name}: ${amount}`} />
    </View>
  );
});

const RoundButton: React.FC<{ icon: React.ReactNode; onPress: () => void; disabled: boolean; label: string; filled?: boolean }> = ({
  icon,
  onPress,
  disabled,
  label,
  filled,
}) => (
  <ScalePressable
    onPress={onPress}
    disabled={disabled}
    hitSlop={6}
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ disabled }}
    style={[styles.round, filled && styles.roundFilled, disabled && !filled && styles.roundDisabled]}
  >
    {icon}
  </ScalePressable>
);

const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md) },
  flex: { flex: 1 },
  note: {
    flexDirection: 'row',
    gap: scaleWidth(spacing.sm),
    padding: scaleWidth(spacing.sm),
    borderRadius: radius.md,
    backgroundColor: palette.controlBg,
    marginBottom: scaleHeight(spacing.md),
  },
  row: { paddingVertical: scaleHeight(spacing.sm) },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: scaleWidth(spacing.sm) },
  amount: { marginTop: scaleHeight(2) },
  spinner: { marginRight: scaleWidth(2) },
  bar: { marginTop: scaleHeight(spacing.sm) },
  round: {
    width: moderateScale(sizes.stepper + 4),
    height: moderateScale(sizes.stepper + 4),
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.controlBg,
    borderWidth: 1,
    borderColor: palette.border,
  },
  roundFilled: { backgroundColor: palette.success, borderColor: palette.success },
  roundDisabled: { opacity: opacity.disabledSoft, backgroundColor: withAlpha(palette.elevated, 0.4) },
});

export default TaskChecklist;
