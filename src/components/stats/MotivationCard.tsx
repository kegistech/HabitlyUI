import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Award, Flame, PartyPopper, RotateCcw, Sparkles, Sprout, Trophy } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { palette, radius, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { Motivation, MotivationState } from '../../services/stats/types';

const LOOK: Record<MotivationState, { icon: LucideIcon; color: string }> = {
  allDoneToday: { icon: PartyPopper, color: palette.success },
  newRecord: { icon: Trophy, color: palette.gold },
  nearRecord: { icon: Flame, color: palette.warning },
  milestone: { icon: Award, color: palette.gold },
  comeback: { icon: RotateCcw, color: palette.defaultAccent },
  newUser: { icon: Sprout, color: palette.brandStart },
  default: { icon: Sparkles, color: palette.brandStart },
};

/** Motivation banner (same look as the old quote card), text chosen by the user's state. */
const MotivationCard: React.FC<{ motivation: Motivation }> = ({ motivation }) => {
  const { t } = useTranslation();
  const { icon: Icon, color } = LOOK[motivation.state];
  const days = motivation.days !== undefined ? t('stats.days', { count: motivation.days }) : '';
  return (
    <View style={[styles.card, { backgroundColor: withAlpha(color, 0.12), borderColor: withAlpha(color, 0.45) }]}>
      <View style={[styles.icon, { backgroundColor: withAlpha(color, 0.18) }]}>
        <Icon size={moderateScale(18)} color={color} />
      </View>
      <Text style={styles.text}>{t(`stats.motivation.${motivation.state}`, { days })}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.xl,
    paddingHorizontal: scaleWidth(spacing.card),
    paddingVertical: scaleHeight(spacing.card),
    marginBottom: scaleHeight(spacing.md),
  },
  icon: {
    width: moderateScale(36),
    height: moderateScale(36),
    borderRadius: moderateScale(18),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scaleWidth(spacing.md),
  },
  text: { flex: 1, ...text(typography.body, palette.textPrimary) },
});

export default MotivationCard;
