import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Lock } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Card, ScalePressable, Toggle } from '../common';
import { useStatsAccess } from '../../hooks/useStatsAccess';
import { isWeeklyReportEnabled, setWeeklyReportEnabled } from '../../services/stats/weeklyReport';
import { trackUserActivity } from '../../services/trackingService';
import { palette, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';

/**
 * Notifications screen card: weekly report push (Pro, default on). The server sends it; see weeklyReport.ts.
 * Free users see it locked; tapping opens the paywall.
 */
const WeeklyReportToggleCard: React.FC<{ onUnlock: () => void }> = ({ onUnlock }) => {
  const { t } = useTranslation();
  const { isPro, loading } = useStatsAccess();
  const [enabled, setEnabled] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    isWeeklyReportEnabled().then(setEnabled);
  }, []);

  const toggle = async () => {
    if (!isPro) {
      trackUserActivity('Stats_UnlockTap_WeeklyReport');
      onUnlock();
      return;
    }
    const next = !enabled;
    setEnabled(next);
    setBusy(true);
    trackUserActivity(next ? 'WeeklyReport_On' : 'WeeklyReport_Off');
    try {
      await setWeeklyReportEnabled(next, isPro);
    } catch {
      setEnabled(!next);
    } finally {
      setBusy(false);
    }
  };

  const title = t('notifications.weeklyReport.title');
  return (
    <Card>
      <View style={styles.row}>
        <Text style={styles.title}>{title}</Text>
        {loading ? null : isPro ? (
          <Toggle value={enabled} onValueChange={toggle} loading={busy} accessibilityLabel={title} />
        ) : (
          <ScalePressable onPress={toggle} style={styles.lock} accessibilityRole="button" accessibilityLabel={`${title}, ${t('stats.proOnly')}`}>
            <Lock size={moderateScale(14)} color={palette.gold} />
            <Text style={text(typography.pill, palette.gold)}>{t('notifications.weeklyReport.pro')}</Text>
          </ScalePressable>
        )}
      </View>
      <Text style={styles.description}>{t('notifications.weeklyReport.description')}</Text>
    </Card>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: scaleHeight(spacing.xs) },
  title: { ...text(typography.cardTitle), flex: 1, marginRight: scaleWidth(spacing.md) },
  description: { ...text(typography.body, palette.textSecondary), fontWeight: '500', lineHeight: moderateScale(19) },
  lock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(4),
    paddingHorizontal: scaleWidth(10),
    paddingVertical: scaleHeight(6),
    borderRadius: 999,
    backgroundColor: palette.goldSoft,
    borderWidth: 1,
    borderColor: palette.goldBorder,
  },
});

export default WeeklyReportToggleCard;
