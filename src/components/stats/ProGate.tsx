import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Crown } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { AppButton, Card } from '../common';
import { palette, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight } from '../../styles/responsive';
import { trackUserActivity } from '../../services/trackingService';

interface Props {
  /** Analytics name of the locked place, e.g. "YearHeatmap". */
  place: string;
  onUnlock: () => void;
  message?: string;
}

/** Locked card for Pro-only screens: crown, "Unlock your insights", button to the paywall (source stats_locked). */
const ProGate: React.FC<Props> = ({ place, onUnlock, message }) => {
  const { t } = useTranslation();
  useEffect(() => {
    trackUserActivity(`Stats_ProLocked_${place}`);
  }, [place]);
  return (
    <Card style={styles.card}>
      <View style={styles.inner}>
        <View style={styles.lock}>
          <Crown size={moderateScale(22)} color={palette.gold} />
        </View>
        <Text style={[text(typography.cardTitle), styles.center]} accessibilityRole="header">
          {t('stats.insights.locked.headline')}
        </Text>
        <Text style={[text(typography.secondary, palette.textSecondary), styles.center]}>{message ?? t('stats.insights.locked.message')}</Text>
        <AppButton
          title={t('stats.insights.locked.ctaPro')}
          accessibilityLabel={t('stats.insights.locked.ctaA11y')}
          fullWidth={false}
          onPress={() => {
            trackUserActivity(`Stats_UnlockTap_${place}`);
            onUnlock();
          }}
        />
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md), borderColor: palette.goldBorder },
  inner: { alignItems: 'center', gap: scaleHeight(spacing.sm), paddingVertical: scaleHeight(spacing.sm) },
  lock: {
    width: moderateScale(44),
    height: moderateScale(44),
    borderRadius: moderateScale(22),
    backgroundColor: palette.goldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { textAlign: 'center' },
});

export default ProGate;
