import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Flame } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { AppButton, Card, EmptyState } from '../common';
import { StatsCardHeader } from '../stats/StatsCardHeader';
import { rankMedal } from './challengeFormat';
import { percent } from '../../services/challenges/challengeLogic';
import { palette, radius, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { Leaderboard } from '../../services/challenges/types';

interface Props {
  data: Leaderboard | null;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
}

/** Top 10 with medals for 1-3, plus a "You" row pinned at the bottom when the user is outside the top. */
const LeaderboardCard: React.FC<Props> = ({ data, loading, error, onRetry }) => {
  const { t } = useTranslation();
  const meInTop = data?.top.some(e => e.isMe) ?? false;
  const me = data?.me;
  return (
    <Card style={styles.card}>
      <StatsCardHeader title={t('challenges.leaderboard.title')} />
      {error && !data ? (
        <EmptyState message={t('challenges.errors.GENERIC')} actionLabel={t('challenges.retry')} onAction={onRetry} tone="error" />
      ) : loading && !data ? (
        <View style={styles.placeholder} />
      ) : !data || data.top.length === 0 ? (
        <Text style={text(typography.body, palette.textSecondary)}>{t('challenges.leaderboard.empty')}</Text>
      ) : (
        <>
          {data.top.map(e => (
            <Row
              key={e.userId}
              rank={e.rank}
              name={e.isMe ? t('challenges.leaderboard.you') : e.displayName}
              rate={e.completionRate}
              streak={e.currentStreak}
              highlight={e.isMe}
            />
          ))}
          {me && !meInTop ? (
            <View style={styles.meWrap}>
              <Row
                rank={me.isRanked ? me.rank : null}
                name={t('challenges.leaderboard.you')}
                rate={me.completionRate}
                streak={null}
                highlight
                note={me.isRanked ? undefined : t('challenges.progress.notRanked', { count: me.periodsToQualify })}
              />
            </View>
          ) : null}
          {data.unrankedCount > 0 ? (
            <Text style={[text(typography.secondary, palette.textMuted), styles.footer]}>
              {t('challenges.leaderboard.unranked', { count: data.unrankedCount })}
            </Text>
          ) : null}
        </>
      )}
      {error && data ? <AppButton title={t('challenges.retry')} variant="outline" size="sm" onPress={onRetry} style={styles.footer} /> : null}
    </Card>
  );
};

interface RowProps {
  rank: number | null;
  name: string;
  rate: number;
  streak: number | null;
  highlight?: boolean;
  note?: string;
}

const Row = memo(({ rank, name, rate, streak, highlight, note }: RowProps) => {
  const { t } = useTranslation();
  const medal = rank ? rankMedal(rank) : null;
  const a11y = [rank ? t('challenges.leaderboard.rankA11y', { rank }) : '', name, percent(rate), streak !== null ? t('challenges.leaderboard.streakA11y', { count: streak }) : '', note ?? '']
    .filter(Boolean)
    .join(', ');
  return (
    <View style={[styles.row, highlight && styles.rowMe]} accessible accessibilityLabel={a11y}>
      <View style={styles.rank}>
        {medal ? <Text style={styles.medal}>{medal}</Text> : <Text style={text(typography.counter, palette.textSecondary)}>{rank ?? '–'}</Text>}
      </View>
      <View style={styles.flex}>
        <Text style={text(typography.bodyStrong, highlight ? palette.brandStart : palette.textPrimary)} numberOfLines={1}>
          {name}
        </Text>
        {note ? <Text style={text(typography.secondary, palette.warning)}>{note}</Text> : null}
      </View>
      {streak !== null ? (
        <View style={styles.streak}>
          <Flame size={moderateScale(13)} color={palette.warning} />
          <Text style={text(typography.secondary, palette.textSecondary)}>{streak}</Text>
        </View>
      ) : null}
      <Text style={[text(typography.counter), styles.rate]}>{percent(rate)}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md) },
  flex: { flex: 1 },
  placeholder: { height: scaleHeight(120) },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(spacing.sm),
    paddingVertical: scaleHeight(spacing.sm),
    paddingHorizontal: scaleWidth(spacing.xs),
    borderRadius: radius.md,
  },
  rowMe: { backgroundColor: palette.brandSoft },
  meWrap: { marginTop: scaleHeight(spacing.sm), paddingTop: scaleHeight(spacing.sm), borderTopWidth: 1, borderTopColor: palette.border },
  rank: { width: moderateScale(30), alignItems: 'center' },
  medal: { fontSize: moderateScale(20) },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  rate: { minWidth: moderateScale(44), textAlign: 'right' },
  footer: { marginTop: scaleHeight(spacing.sm) },
});

export default LeaderboardCard;
