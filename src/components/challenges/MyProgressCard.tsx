import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Flame, Medal, Target } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Card, ProgressBar } from '../common';
import { StatsCardHeader } from '../stats/StatsCardHeader';
import { percent } from '../../services/challenges/challengeLogic';
import { palette, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { ChallengeMyProgress } from '../../services/challenges/types';

/** Completion %, streak, rank (or "not ranked yet"), and the fair-ranking note. */
const MyProgressCard: React.FC<{ progress: ChallengeMyProgress }> = ({ progress }) => {
  const { t } = useTranslation();
  return (
    <Card style={styles.card}>
      <StatsCardHeader title={t('challenges.progress.title')} />
      <View style={styles.row}>
        <Item icon={Target} color={palette.brandStart} value={percent(progress.completionRate)} label={t('challenges.progress.completion')} />
        <Item icon={Flame} color={palette.warning} value={String(progress.currentStreak)} label={t('challenges.progress.streak')} />
        <Item
          icon={Medal}
          color={palette.gold}
          value={progress.isRanked && progress.rank ? `#${progress.rank}` : '–'}
          label={t('challenges.progress.rank')}
        />
      </View>
      <ProgressBar progress={progress.completionRate / 100} style={styles.bar} accessibilityLabel={t('challenges.progress.completion')} />
      <Text style={[text(typography.secondary, palette.textSecondary), styles.line]}>
        {t('challenges.progress.periods', { done: progress.completedPeriods, total: progress.eligiblePeriods })}
      </Text>
      {!progress.isRanked ? (
        <Text style={[text(typography.secondary, palette.warning), styles.line]}>
          {t('challenges.progress.notRanked', { count: progress.periodsToQualify })}
        </Text>
      ) : null}
      <Text style={[text(typography.secondary, palette.textMuted), styles.line]}>{t('challenges.progress.fairNote')}</Text>
    </Card>
  );
};

const Item: React.FC<{ icon: LucideIcon; color: string; value: string; label: string }> = ({ icon: Icon, color, value, label }) => (
  <View style={styles.item} accessible accessibilityLabel={`${label}: ${value}`}>
    <View style={[styles.circle, { backgroundColor: withAlpha(color, 0.16) }]}>
      <Icon size={moderateScale(18)} color={color} />
    </View>
    <Text style={styles.value}>{value}</Text>
    <Text style={text(typography.secondary, palette.textSecondary)} numberOfLines={1}>
      {label}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md) },
  row: { flexDirection: 'row', gap: scaleWidth(spacing.sm) },
  item: { flex: 1, alignItems: 'center' },
  circle: {
    width: moderateScale(38),
    height: moderateScale(38),
    borderRadius: moderateScale(19),
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: { fontSize: moderateScale(20), fontWeight: '900', color: palette.textPrimary, marginTop: scaleHeight(spacing.xs) },
  bar: { marginTop: scaleHeight(spacing.md) },
  line: { marginTop: scaleHeight(spacing.sm) },
});

export default MyProgressCard;
