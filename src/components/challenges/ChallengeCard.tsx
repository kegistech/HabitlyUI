import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Activity, CalendarDays, CheckCircle2, Users } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { AppButton, Card, Chip, ScalePressable } from '../common';
import { dateRange, frequencyColor, frequencyLabel, statusInfo, timeLabel } from './challengeFormat';
import { palette, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { ChallengeListItem } from '../../services/challenges/types';

export type CardMode = 'default' | 'mine' | 'pending' | 'admin';

interface Props {
  item: ChallengeListItem;
  mode: CardMode;
  onPress: (item: ChallengeListItem) => void;
  onApprove?: (item: ChallengeListItem) => void;
  onReject?: (item: ChallengeListItem) => void;
  /** Id of the pending challenge being approved / rejected. */
  busy?: boolean;
}

/** One challenge in the list: name, dates, frequency, time left, joined and tracking counts, join state. */
const ChallengeCard: React.FC<Props> = ({ item, mode, onPress, onApprove, onReject, busy }) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language || 'en';
  const showStatus = mode === 'mine' || mode === 'admin';
  const status = statusInfo(t, item.status);
  const live = item.status === 2 && item.phase === 'live';

  return (
    <ScalePressable
      onPress={() => onPress(item)}
      accessibilityRole="button"
      accessibilityLabel={t('challenges.card.a11y', {
        name: item.name,
        dates: dateRange(item.startDate, item.endDate, locale),
        joined: item.joinedCount,
      })}
    >
      <Card style={styles.card} tone={item.isJoined ? 'success' : 'default'}>
        <View style={styles.topRow}>
          <Text style={[text(typography.cardTitle), styles.flex]} numberOfLines={2}>
            {item.name}
          </Text>
          {item.isJoined ? (
            <Chip label={t('challenges.joined')} status="success" icon={<CheckCircle2 size={moderateScale(12)} color={palette.success} />} />
          ) : null}
        </View>

        <View style={styles.metaRow}>
          <CalendarDays size={moderateScale(14)} color={palette.textSecondary} />
          <Text style={text(typography.secondary, palette.textSecondary)}>{dateRange(item.startDate, item.endDate, locale)}</Text>
        </View>

        <View style={styles.chips}>
          <Chip label={frequencyLabel(t, item.frequency)} color={frequencyColor(item.frequency)} />
          <Chip label={timeLabel(t, item)} color={palette.textSecondary} />
          {showStatus ? <Chip label={status.label} status={status.status} /> : null}
        </View>

        {showStatus && item.status === 3 && item.rejectionReason ? (
          <Text style={[text(typography.secondary, palette.danger), styles.reason]} numberOfLines={3}>
            {t('challenges.rejectedReason', { reason: item.rejectionReason })}
          </Text>
        ) : null}

        <View style={styles.footer}>
          <View style={styles.metaRow}>
            <Users size={moderateScale(14)} color={palette.textSecondary} />
            <Text style={text(typography.secondary, palette.textSecondary)}>{t('challenges.joinedCount', { count: item.joinedCount })}</Text>
          </View>
          {live ? (
            <Chip
              label={t('challenges.trackingToday', { count: item.trackingTodayCount })}
              status="success"
              icon={<Activity size={moderateScale(12)} color={palette.success} />}
            />
          ) : null}
        </View>

        {mode === 'pending' ? (
          <View style={styles.actions}>
            <AppButton
              title={t('challenges.admin.reject')}
              variant="danger"
              size="sm"
              fullWidth
              style={styles.flex}
              disabled={busy}
              onPress={() => onReject?.(item)}
            />
            <AppButton
              title={t('challenges.admin.approve')}
              size="sm"
              fullWidth
              style={styles.flex}
              loading={busy}
              onPress={() => onApprove?.(item)}
            />
          </View>
        ) : null}
        {mode === 'pending' || mode === 'admin' ? (
          <Text style={[text(typography.secondary, palette.textMuted), styles.creator]}>
            {t('challenges.createdBy', { name: item.createdByName })}
          </Text>
        ) : null}
      </Card>
    </ScalePressable>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md) },
  flex: { flex: 1 },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: scaleWidth(spacing.sm) },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: scaleWidth(spacing.xs), marginTop: scaleHeight(spacing.xs) },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleWidth(spacing.xs), marginTop: scaleHeight(spacing.sm) },
  reason: { marginTop: scaleHeight(spacing.sm) },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: scaleHeight(spacing.sm) },
  actions: { flexDirection: 'row', gap: scaleWidth(spacing.sm), marginTop: scaleHeight(spacing.md) },
  creator: { marginTop: scaleHeight(spacing.sm) },
});

export default memo(ChallengeCard);
