import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Lock } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import ScalePressable from '../ui/ScalePressable';
import { palette, radius, spacing } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { Period } from '../../services/stats/types';

const PERIODS: Period[] = ['week', 'month', 'year', 'all'];

interface Props {
  value: Period;
  onChange: (p: Period) => void;
  /** Periods that need Pro (shown with a lock; the screen opens the paywall). */
  locked: Period[];
}

/** Segmented Week | Month | Year | All control in the Today chip style. */
const PeriodTabs: React.FC<Props> = ({ value, onChange, locked }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.container} accessibilityRole="tablist">
      {PERIODS.map(p => {
        const selected = p === value;
        const isLocked = locked.includes(p);
        return (
          <ScalePressable
            key={p}
            onPress={() => onChange(p)}
            style={[styles.tab, selected && styles.selected]}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={isLocked ? `${t(`stats.periods.${p}`)}, ${t('stats.proOnly')}` : t(`stats.periods.${p}`)}
          >
            {isLocked ? <Lock size={moderateScale(11)} color={palette.gold} style={styles.lock} /> : null}
            <Text style={[styles.text, selected && styles.selectedText]} numberOfLines={1}>
              {t(`stats.periods.${p}`)}
            </Text>
          </ScalePressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: palette.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: palette.border,
    padding: scaleWidth(4),
    marginBottom: scaleHeight(spacing.md),
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: scaleHeight(9),
    borderRadius: radius.md,
  },
  selected: { backgroundColor: palette.brandSoft },
  lock: { marginRight: scaleWidth(4) },
  text: { fontSize: moderateScale(13), fontWeight: '700', color: palette.textSecondary },
  selectedText: { color: palette.brandStart, fontWeight: '800' },
});

export default PeriodTabs;
