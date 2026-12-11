import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import ScalePressable from '../ui/ScalePressable';
import { palette, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';

interface Props {
  /** Already formatted month title, e.g. "March 2026". */
  title: string;
  onPrev: () => void;
  onNext: () => void;
}

/** Month title with round previous / next buttons, used by the Stats and Habit Details calendars. */
const MonthSwitcher: React.FC<Props> = ({ title, onPrev, onNext }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      <ScalePressable style={styles.arrow} onPress={onPrev} hitSlop={6} accessibilityLabel={t('common.previousMonth')}>
        <ChevronLeft size={moderateScale(20)} color={palette.textPrimary} />
      </ScalePressable>

      <Text style={[text(typography.cardTitle), styles.title]} numberOfLines={1} accessibilityRole="header">
        {title}
      </Text>

      <ScalePressable style={styles.arrow} onPress={onNext} hitSlop={6} accessibilityLabel={t('common.nextMonth')}>
        <ChevronRight size={moderateScale(20)} color={palette.textPrimary} />
      </ScalePressable>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: scaleHeight(spacing.lg),
  },
  arrow: {
    width: moderateScale(36),
    height: moderateScale(36),
    borderRadius: moderateScale(18),
    backgroundColor: palette.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    marginHorizontal: scaleWidth(spacing.sm),
  },
});

export default MonthSwitcher;
