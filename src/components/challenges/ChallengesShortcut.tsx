import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Trophy } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import ScalePressable from '../ui/ScalePressable';
import { colors } from '../../styles/theme';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import { RootStackParamList } from '../../navigation/navigation';

/**
 * Small, low-key sticky pill on Today (bottom-left, opposite the add FAB)
 * that opens Challenges. Deliberately muted: Challenges is a secondary feature,
 * so no brand colour, glow or shadow.
 */
const ChallengesShortcut: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  return (
    <ScalePressable
      style={styles.pill}
      onPress={() => navigation.navigate('Challenges')}
      accessibilityLabel={t('challenges.title')}
      accessibilityHint={t('profile.challengesSubtitle')}
      hitSlop={8}
    >
      <Trophy size={moderateScale(15)} color={colors.textSecondary} />
      <Text style={styles.label} numberOfLines={1}>
        {t('challenges.title')}
      </Text>
    </ScalePressable>
  );
};

const styles = StyleSheet.create({
  pill: {
    position: 'absolute',
    left: scaleWidth(20),
    // Vertically centred on the 58 px FAB (bottom 24).
    bottom: scaleHeight(24) + (scaleWidth(58) - scaleHeight(36)) / 2,
    height: scaleHeight(36),
    maxWidth: scaleWidth(180),
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(6),
    paddingHorizontal: scaleWidth(14),
    borderRadius: 999,
    backgroundColor: 'rgba(30, 41, 59, 0.92)',
    borderWidth: 1,
    borderColor: colors.border,
  },
  label: {
    fontSize: moderateScale(12),
    fontWeight: '700',
    letterSpacing: 0.3,
    color: colors.textSecondary,
  },
});

export default ChallengesShortcut;
