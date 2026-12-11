import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Target, Trophy } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import StreakBanner from './StreakBanner';
import { palette, radius, spacing, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { StreakInfo } from '../../services/stats/types';

/** The existing gradient streak banner plus a chip: "N days to beat your record" / "New record!". */
const StreakCard: React.FC<{ streak: StreakInfo }> = ({ streak }) => {
  const { t } = useTranslation();
  const days = (count: number) => t('stats.days', { count });
  let chip: { icon: typeof Trophy; label: string; color: string };
  if (streak.isRecord) {
    chip = { icon: Trophy, label: t('stats.streak.newRecord'), color: palette.gold };
  } else if (streak.current === 0) {
    chip = { icon: Target, label: t('stats.streak.startToday'), color: palette.brandStart };
  } else {
    chip = { icon: Target, label: t('stats.streak.toBeatRecord', { days: days(streak.daysToBeatRecord) }), color: palette.brandStart };
  }
  const Icon = chip.icon;
  return (
    <View style={styles.wrap}>
      <StreakBanner
        currentValue={days(streak.current)}
        currentLabel={t('stats.currentStreak')}
        longestValue={days(streak.longest)}
        longestLabel={t('stats.longestStreak')}
      />
      <View style={[styles.chip, { borderColor: withAlpha(chip.color, 0.4), backgroundColor: withAlpha(chip.color, 0.12) }]}>
        <Icon size={moderateScale(14)} color={chip.color} />
        <Text style={[styles.chipText, { color: chip.color }]} numberOfLines={2}>
          {chip.label}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { marginBottom: scaleHeight(spacing.md) },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: scaleWidth(6),
    marginTop: scaleHeight(-spacing.xs),
    paddingHorizontal: scaleWidth(spacing.md),
    paddingVertical: scaleHeight(6),
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  chipText: { fontSize: moderateScale(12), fontWeight: '700', letterSpacing: 0.2, flexShrink: 1 },
});

export default StreakCard;
