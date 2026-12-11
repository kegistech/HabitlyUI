import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CheckCheck, Flame, Lock, Star } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Card, ProgressBar } from '../common';
import { StatsCardHeader } from './StatsCardHeader';
import { palette, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { Badge, BadgeKind, BadgesState } from '../../services/stats/types';

const LOOK: Record<BadgeKind, { icon: LucideIcon; color: string }> = {
  streak: { icon: Flame, color: palette.warning },
  perfectDays: { icon: Star, color: palette.gold },
  completions: { icon: CheckCheck, color: palette.success },
};

export const useBadgeName = () => {
  const { t } = useTranslation();
  return (b: Badge) => t(`stats.badges.${b.kind}`, { n: b.threshold });
};

/** Earned badges (free for everyone), then the next badge with its progress. */
const BadgesRow: React.FC<{ badges: BadgesState }> = ({ badges }) => {
  const { t } = useTranslation();
  const badgeName = useBadgeName();
  const next = badges.next;
  return (
    <Card style={styles.card}>
      <StatsCardHeader title={t('stats.badges.title')} />
      {badges.earned.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {badges.earned.map(b => {
            const { icon: Icon, color } = LOOK[b.kind];
            return (
              <View key={b.id} style={styles.badge} accessible accessibilityLabel={`${badgeName(b)}, ${t('stats.badges.earned')}`}>
                <View style={[styles.circle, { backgroundColor: withAlpha(color, 0.18), borderColor: withAlpha(color, 0.5) }]}>
                  <Icon size={moderateScale(22)} color={color} />
                </View>
                <Text style={styles.badgeText} numberOfLines={2}>
                  {badgeName(b)}
                </Text>
              </View>
            );
          })}
        </ScrollView>
      ) : (
        <Text style={[text(typography.body, palette.textSecondary), styles.none]}>{t('stats.badges.none')}</Text>
      )}
      {next ? (
        <View
          style={styles.next}
          accessible
          accessibilityLabel={`${t('stats.badges.next', { name: badgeName(next) })}, ${t('stats.badges.progress', { value: next.value, target: next.threshold })}`}
        >
          <View style={[styles.circleSmall, { backgroundColor: palette.controlBg }]}>
            <Lock size={moderateScale(16)} color={palette.textMuted} />
          </View>
          <View style={styles.nextBody}>
            <View style={styles.nextTop}>
              <Text style={[text(typography.bodyStrong), styles.flex]} numberOfLines={1}>
                {t('stats.badges.next', { name: badgeName(next) })}
              </Text>
              <Text style={text(typography.secondary, palette.textSecondary)}>
                {t('stats.badges.progress', { value: next.value, target: next.threshold })}
              </Text>
            </View>
            <ProgressBar progress={next.value / next.threshold} color={LOOK[next.kind].color} />
          </View>
        </View>
      ) : (
        <Text style={[text(typography.body, palette.success), styles.none]}>{t('stats.badges.allEarned')}</Text>
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md) },
  row: { gap: scaleWidth(spacing.md), paddingBottom: scaleHeight(spacing.md) },
  badge: { width: scaleWidth(76), alignItems: 'center' },
  circle: {
    width: moderateScale(52),
    height: moderateScale(52),
    borderRadius: moderateScale(26),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: scaleHeight(spacing.xs),
  },
  badgeText: { ...text(typography.secondary, palette.textSecondary), textAlign: 'center' },
  none: { marginBottom: scaleHeight(spacing.md) },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(spacing.md),
    paddingTop: scaleHeight(spacing.md),
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  circleSmall: {
    width: moderateScale(40),
    height: moderateScale(40),
    borderRadius: moderateScale(20),
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextBody: { flex: 1, gap: scaleHeight(spacing.xs) },
  nextTop: { flexDirection: 'row', alignItems: 'center', gap: scaleWidth(spacing.sm) },
  flex: { flex: 1 },
});

export default BadgesRow;
