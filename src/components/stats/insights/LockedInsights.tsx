import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { CheckCircle2, Crown } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { AppButton } from '../../common';
import StrengthCard from './StrengthCard';
import TrendCard from './TrendCard';
import WeekdayCard from './WeekdayCard';
import { palette, radius, spacing, text, typography, withAlpha } from '../../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../../styles/responsive';
import { SAMPLE_INSIGHTS } from '../../../services/stats/sampleData';
import { trackUserActivity } from '../../../services/trackingService';
import type { HabitRef } from '../../../services/stats/types';

interface Props {
  onUnlock: () => void;
  /** All-time completed habits (a FREE number), used to personalise the headline. */
  completions?: number | null;
}

/** Below this many completions the generic headline reads better than a tiny number. */
const PERSONAL_MIN = 2;
const WATERMARK_ROWS = 7;
const WATERMARK_COLS = 3;
const BENEFITS = ['benefit1', 'benefit2', 'benefit3'] as const;

/**
 * Locked Pro preview for free users (designed to convert, not just block):
 * - the real Pro cards drawn from static sample fixtures (never the user's data), each with a
 *   crown "PRO" badge, hidden from screen readers and not tappable;
 * - a repeated crown "PRO" watermark, a 35% scrim (no blur library is installed) and a fade
 *   after 3 cards;
 * - a "Sample preview" label so the numbers are not taken for the user's own;
 * - a panel: crown, headline (personalised with the user's free completions count), 3 benefits
 *   and "Unlock with Pro", which opens the existing paywall (source stats_locked).
 * The panel sits in the normal layout, so large font sizes make the block taller instead of
 * clipping it.
 */
const LockedInsights: React.FC<Props> = ({ onUnlock, completions }) => {
  const { t } = useTranslation();
  const nameOf = (h: HabitRef) => t(h.name);

  useEffect(() => {
    trackUserActivity('Stats_InsightsLockedView');
  }, []);

  const unlock = () => {
    trackUserActivity('Stats_InsightsUnlockTap');
    onUnlock();
  };

  const personal = typeof completions === 'number' && completions >= PERSONAL_MIN;
  const headline = personal ? t('stats.insights.locked.personal', { n: completions }) : t('stats.insights.locked.headline');

  return (
    <View style={styles.wrap}>
      {/* Sample cards: decoration only. */}
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={styles.cards}>
        <StrengthCard strength={SAMPLE_INSIGHTS.strength} nameOf={nameOf} proBadge />
        <TrendCard trend={SAMPLE_INSIGHTS.trend} period="month" proBadge />
        <WeekdayCard weekdays={SAMPLE_INSIGHTS.weekdays} proBadge />
        <View style={styles.watermark}>
          {Array.from({ length: WATERMARK_ROWS }, (_, r) => (
            <View key={r} style={[styles.watermarkRow, r % 2 === 1 && styles.watermarkRowShift]}>
              {Array.from({ length: WATERMARK_COLS }, (__, c) => (
                <View key={c} style={styles.watermarkItem}>
                  <Crown size={moderateScale(14)} color={palette.gold} />
                  <Text style={styles.watermarkText}>{t('stats.proBadge')}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>
        <View style={styles.scrim} />
        <LinearGradient
          colors={[withAlpha(palette.bg, 0), withAlpha(palette.bg, 0.85), palette.bg]}
          locations={[0, 0.6, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={styles.fade}
        />
      </View>

      <View style={styles.sampleRow}>
        <View style={styles.sampleChip} accessible accessibilityLabel={t('stats.insights.locked.sampleA11y')}>
          <Text style={styles.sampleText}>{t('stats.insights.locked.sample')}</Text>
        </View>
      </View>

      <View style={styles.center}>
        <View style={styles.panel}>
          <View style={styles.crown}>
            <Crown size={moderateScale(24)} color={palette.gold} />
          </View>
          <Text style={[text(typography.cardTitle), styles.centerText]} accessibilityRole="header">
            {headline}
          </Text>
          <View style={styles.benefits}>
            {BENEFITS.map(key => (
              <View key={key} style={styles.benefit}>
                <CheckCircle2 size={moderateScale(16)} color={palette.success} />
                <Text style={[text(typography.body, palette.textPrimary), styles.benefitText]}>
                  {t(`stats.insights.locked.${key}`)}
                </Text>
              </View>
            ))}
          </View>
          <AppButton
            title={t('stats.insights.locked.ctaPro')}
            onPress={unlock}
            style={styles.button}
            accessibilityLabel={t('stats.insights.locked.ctaA11y')}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { position: 'relative', minHeight: scaleHeight(560), overflow: 'hidden' },
  cards: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  watermark: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-around',
    opacity: 0.08,
    transform: [{ rotate: '-18deg' }, { scale: 1.3 }],
  },
  watermarkRow: { flexDirection: 'row', justifyContent: 'space-around' },
  watermarkRowShift: { paddingLeft: scaleWidth(60) },
  watermarkItem: { flexDirection: 'row', alignItems: 'center', gap: scaleWidth(4) },
  watermarkText: { fontSize: moderateScale(14), fontWeight: '900', letterSpacing: 1, color: palette.gold },
  scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: withAlpha(palette.bg, 0.35) },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '60%' },
  sampleRow: { flexDirection: 'row', justifyContent: 'flex-end', paddingTop: scaleHeight(spacing.xs) },
  sampleChip: {
    paddingHorizontal: scaleWidth(spacing.sm),
    paddingVertical: scaleHeight(3),
    borderRadius: radius.pill,
    backgroundColor: withAlpha(palette.bg, 0.8),
    borderWidth: 1,
    borderColor: palette.border,
  },
  sampleText: { fontSize: moderateScale(10), fontWeight: '700', letterSpacing: 0.3, color: palette.textSecondary },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: scaleWidth(spacing.md),
    paddingVertical: scaleHeight(spacing.xl),
  },
  panel: {
    width: '100%',
    maxWidth: scaleWidth(340),
    alignItems: 'center',
    gap: scaleHeight(spacing.sm),
    paddingVertical: scaleHeight(spacing.lg),
    paddingHorizontal: scaleWidth(spacing.lg),
    borderRadius: moderateScale(20),
    backgroundColor: withAlpha(palette.card, 0.94),
    borderWidth: 1,
    borderColor: palette.goldBorder,
  },
  crown: {
    width: moderateScale(48),
    height: moderateScale(48),
    borderRadius: moderateScale(24),
    backgroundColor: palette.goldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: { textAlign: 'center' },
  benefits: { alignSelf: 'stretch', gap: scaleHeight(spacing.xs), marginTop: scaleHeight(spacing.xs) },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: scaleWidth(spacing.sm) },
  benefitText: { flex: 1 },
  button: { alignSelf: 'stretch', marginTop: scaleHeight(spacing.sm) },
});

export default LockedInsights;
