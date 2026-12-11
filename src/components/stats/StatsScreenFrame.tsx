import React from 'react';
import { RefreshControl, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CloudOff } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { ScreenHeader } from '../common';
import { formatTime } from './statsFormat';
import { palette, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';

interface Props {
  title: string;
  onBack: () => void;
  children: React.ReactNode;
  right?: React.ReactNode;
  /** Shows the offline banner ("showing data from …"). */
  offlineSince?: number | null;
  refreshing?: boolean;
  onRefresh?: () => void;
  scroll?: boolean;
}

/** Sub-screen frame for the Stats Pro screens: header, offline banner, scroll with pull-to-refresh. */
const StatsScreenFrame: React.FC<Props> = ({ title, onBack, children, right, offlineSince, refreshing = false, onRefresh, scroll = true }) => {
  const { t } = useTranslation();
  const content = (
    <>
      {offlineSince ? <OfflineBanner since={offlineSince} /> : null}
      {children}
    </>
  );
  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor={palette.bg} />
      <ScreenHeader title={title} onBack={onBack} backAccessibilityLabel={t('common.goBack')} right={right} />
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.brandStart} colors={[palette.brandStart]} /> : undefined}
        >
          {content}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.flex]}>{content}</View>
      )}
    </SafeAreaView>
  );
};

/** "Offline · showing data from 14:05". */
export const OfflineBanner: React.FC<{ since: number }> = ({ since }) => {
  const { t, i18n } = useTranslation();
  const label = t('stats.states.offline', { time: formatTime(since, i18n.language || 'en') });
  return (
    <View style={styles.banner} accessible accessibilityRole="alert" accessibilityLabel={label}>
      <CloudOff size={moderateScale(16)} color={palette.warning} />
      <Text style={[text(typography.secondary, palette.warning), styles.flex]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.bg },
  flex: { flex: 1 },
  content: { paddingHorizontal: scaleWidth(spacing.lg), paddingTop: scaleHeight(spacing.md), paddingBottom: scaleHeight(40) },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(spacing.sm),
    paddingHorizontal: scaleWidth(spacing.md),
    paddingVertical: scaleHeight(spacing.sm),
    borderRadius: moderateScale(14),
    backgroundColor: palette.warningSoft,
    borderWidth: 1,
    borderColor: palette.warningBorder,
    marginBottom: scaleHeight(spacing.md),
  },
});

export default StatsScreenFrame;
