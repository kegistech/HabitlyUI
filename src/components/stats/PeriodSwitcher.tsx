import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import ScalePressable from '../ui/ScalePressable';
import { opacity, palette, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';

interface Props {
  title: string;
  /** Hidden arrows when undefined (All time). */
  onPrev?: () => void;
  onNext?: () => void;
  canGoNext?: boolean;
}

/** Period title with previous / next arrows (same look as MonthSwitcher, period labels). */
const PeriodSwitcher: React.FC<Props> = ({ title, onPrev, onNext, canGoNext = true }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      {onPrev ? (
        <ScalePressable style={styles.arrow} onPress={onPrev} hitSlop={6} accessibilityLabel={t('stats.prevPeriod')}>
          <ChevronLeft size={moderateScale(18)} color={palette.textPrimary} />
        </ScalePressable>
      ) : (
        <View style={styles.spacer} />
      )}
      <Text style={[text(typography.bodyStrong), styles.title]} numberOfLines={1} accessibilityRole="header">
        {title}
      </Text>
      {onNext ? (
        <ScalePressable
          style={[styles.arrow, !canGoNext && styles.disabled]}
          onPress={onNext}
          disabled={!canGoNext}
          hitSlop={6}
          accessibilityLabel={t('stats.nextPeriod')}
          accessibilityState={{ disabled: !canGoNext }}
        >
          <ChevronRight size={moderateScale(18)} color={palette.textPrimary} />
        </ScalePressable>
      ) : (
        <View style={styles.spacer} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: scaleHeight(spacing.md),
  },
  arrow: {
    width: moderateScale(32),
    height: moderateScale(32),
    borderRadius: moderateScale(16),
    backgroundColor: palette.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: opacity.disabled },
  spacer: { width: moderateScale(32) },
  title: { flex: 1, textAlign: 'center', marginHorizontal: scaleWidth(spacing.sm) },
});

export default PeriodSwitcher;
