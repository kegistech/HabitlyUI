import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ban, Clock, Flag, XCircle } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { palette, radius, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { ChallengeDetail } from '../../services/challenges/types';

/** Banner on a challenge that is Pending, Rejected (with the reason), Cancelled or Ended. Nothing otherwise. */
const StatusBanner: React.FC<{ detail: ChallengeDetail }> = ({ detail }) => {
  const { t } = useTranslation();
  let icon: LucideIcon;
  let color: string;
  let title: string;
  let message: string;
  if (detail.status === 1) {
    [icon, color, title, message] = [Clock, palette.warning, t('challenges.banner.pendingTitle'), t('challenges.banner.pending')];
  } else if (detail.status === 3) {
    [icon, color, title, message] = [
      XCircle,
      palette.danger,
      t('challenges.banner.rejectedTitle'),
      detail.rejectionReason ? t('challenges.rejectedReason', { reason: detail.rejectionReason }) : t('challenges.banner.rejected'),
    ];
  } else if (detail.status === 4) {
    [icon, color, title, message] = [Ban, palette.textSecondary, t('challenges.banner.cancelledTitle'), t('challenges.banner.cancelled')];
  } else if (detail.phase === 'ended') {
    [icon, color, title, message] = [Flag, palette.defaultAccent, t('challenges.banner.endedTitle'), t('challenges.banner.ended')];
  } else {
    return null;
  }
  const Icon = icon;
  return (
    <View
      style={[styles.banner, { backgroundColor: withAlpha(color, 0.14), borderColor: withAlpha(color, 0.4) }]}
      accessible
      accessibilityRole="alert"
      accessibilityLabel={`${title}. ${message}`}
    >
      <Icon size={moderateScale(18)} color={color} />
      <View style={styles.flex}>
        <Text style={text(typography.bodyStrong, color)}>{title}</Text>
        <Text style={[text(typography.secondary, palette.textSecondary), styles.message]}>{message}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    gap: scaleWidth(spacing.sm),
    padding: scaleWidth(spacing.md),
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: scaleHeight(spacing.md),
  },
  flex: { flex: 1 },
  message: { marginTop: scaleHeight(2) },
});

export default StatusBanner;
