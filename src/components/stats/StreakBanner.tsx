import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Flame, Trophy } from 'lucide-react-native';

import { brandGradient, palette, radius, spacing, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';

interface Props {
  currentValue: string;
  currentLabel: string;
  longestValue: string;
  longestLabel: string;
}

/** Brand-gradient hero card showing the current and longest streak (Stats and Habit Details). */
const StreakBanner: React.FC<Props> = ({ currentValue, currentLabel, longestValue, longestLabel }) => (
  <LinearGradient colors={brandGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
    <View style={styles.texts}>
      <Text style={styles.currentValue} adjustsFontSizeToFit numberOfLines={1} minimumFontScale={0.6}>
        {currentValue}
      </Text>
      <Text style={styles.currentLabel}>{currentLabel}</Text>

      <View style={styles.longestPill}>
        <Trophy size={moderateScale(15)} color={palette.gold} />
        <Text style={styles.longestValue}>{longestValue}</Text>
      </View>
      <Text style={styles.longestLabel}>{longestLabel}</Text>
    </View>

    <View style={styles.badgeOuter} importantForAccessibility="no-hide-descendants">
      <View style={styles.badgeInner}>
        <Flame size={moderateScale(34)} color={palette.white} fill={palette.white} />
      </View>
    </View>
  </LinearGradient>
);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.xxl,
    paddingHorizontal: scaleWidth(spacing.xl),
    paddingVertical: scaleHeight(spacing.xl),
    marginBottom: scaleHeight(spacing.md),
    overflow: 'hidden',
  },
  texts: {
    flex: 1,
    marginRight: scaleWidth(spacing.md),
  },
  currentValue: {
    fontSize: moderateScale(32),
    fontWeight: '900',
    letterSpacing: -0.5,
    color: palette.white,
  },
  currentLabel: {
    fontSize: moderateScale(13),
    fontWeight: '700',
    color: withAlpha('#FFFFFF', 0.85),
    marginBottom: scaleHeight(spacing.md),
  },
  longestPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: scaleWidth(spacing.xs),
    paddingHorizontal: scaleWidth(spacing.md - 2),
    paddingVertical: scaleHeight(spacing.xxs),
    borderRadius: radius.pill,
    backgroundColor: withAlpha('#0F172A', 0.25),
  },
  longestValue: {
    fontSize: moderateScale(14),
    fontWeight: '800',
    color: palette.white,
  },
  longestLabel: {
    fontSize: moderateScale(12),
    fontWeight: '600',
    color: withAlpha('#FFFFFF', 0.85),
    marginTop: scaleHeight(spacing.xxs),
  },
  badgeOuter: {
    width: moderateScale(84),
    height: moderateScale(84),
    borderRadius: moderateScale(42),
    backgroundColor: withAlpha('#FFFFFF', 0.18),
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeInner: {
    width: moderateScale(64),
    height: moderateScale(64),
    borderRadius: moderateScale(32),
    backgroundColor: withAlpha('#FFFFFF', 0.22),
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default StreakBanner;
