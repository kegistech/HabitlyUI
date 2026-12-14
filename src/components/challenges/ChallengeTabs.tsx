import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Chip } from '../common';
import { palette, radius, spacing } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { ChallengeTab } from '../../services/challenges/types';

interface Props {
  tabs: ChallengeTab[];
  value: ChallengeTab;
  onChange: (tab: ChallengeTab) => void;
  /** Count badge on the Pending tab (admin). */
  pendingCount?: number | null;
}

/** Tab chips of the Challenges list (Live | Joined | Mine, plus Pending and All for admins). */
const ChallengeTabs: React.FC<Props> = ({ tabs, value, onChange, pendingCount }) => {
  const { t } = useTranslation();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} accessibilityRole="tablist">
      {tabs.map(tab => {
        const badge = tab === 'pending' && pendingCount ? pendingCount : 0;
        const label = String(t(`challenges.tabs.${tab}`));
        return (
          <View key={tab}>
            <Chip
              label={label}
              selected={tab === value}
              onPress={() => onChange(tab)}
              style={styles.chip}
              accessibilityLabel={badge ? `${label}, ${t('challenges.tabs.pendingA11y', { count: badge })}` : label}
            />
            {badge ? (
              <View style={styles.badge} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
              </View>
            ) : null}
          </View>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  row: { gap: scaleWidth(spacing.sm), paddingHorizontal: scaleWidth(spacing.lg), paddingVertical: scaleHeight(spacing.sm) },
  chip: { paddingHorizontal: scaleWidth(14), paddingVertical: scaleHeight(7) },
  badge: {
    position: 'absolute',
    top: -scaleHeight(5),
    right: -scaleWidth(5),
    minWidth: moderateScale(18),
    height: moderateScale(18),
    paddingHorizontal: 4,
    borderRadius: radius.pill,
    backgroundColor: palette.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: palette.white, fontSize: moderateScale(10), fontWeight: '800' },
});

export default ChallengeTabs;
