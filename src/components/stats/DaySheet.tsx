import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, Circle, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { AppButton, EmptyState, Loader } from '../common';
import ScalePressable from '../ui/ScalePressable';
import { formatLongDay } from './statsFormat';
import { palette, radius, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { DayHabit, DayKey } from '../../services/stats/types';

interface Props {
  date: DayKey | null;
  habits: DayHabit[] | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  onClose: () => void;
}

/** Bottom sheet with one day's habits (Habit/list-by-date, the same call Today makes). */
const DaySheet: React.FC<Props> = ({ date, habits, loading, error, onRetry, onClose }) => {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const locale = i18n.language || 'en';
  return (
    <Modal visible={!!date} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('stats.daySheet.close')} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + scaleHeight(spacing.lg) }]}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={[text(typography.modalTitle), styles.title]} accessibilityRole="header">
            {date ? formatLongDay(date, locale) : ''}
          </Text>
          <ScalePressable onPress={onClose} style={styles.close} accessibilityLabel={t('stats.daySheet.close')} hitSlop={8}>
            <X size={moderateScale(18)} color={palette.textSecondary} />
          </ScalePressable>
        </View>
        {loading ? (
          <Loader size="small" style={styles.loader} />
        ) : error ? (
          <EmptyState tone="error" message={t('stats.daySheet.error')} actionLabel={t('stats.retry')} onAction={onRetry} />
        ) : !habits || habits.length === 0 ? (
          <EmptyState message={t('stats.daySheet.empty')} />
        ) : (
          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {habits.map(h => {
              const Icon = h.isCompleted ? CheckCircle2 : Circle;
              const status = h.isCompleted
                ? t('stats.daySheet.done')
                : t('stats.daySheet.progress', { done: h.completedValue, target: h.targetValue, unit: h.valueTypeName });
              return (
                <View key={h.id} style={styles.row} accessible accessibilityLabel={`${h.name}, ${status}`}>
                  <View style={[styles.dot, { backgroundColor: withAlpha(h.color, 0.18) }]}>
                    <Icon size={moderateScale(18)} color={h.isCompleted ? palette.success : h.color} />
                  </View>
                  <Text style={[text(typography.bodyStrong), styles.name]} numberOfLines={1}>
                    {h.name}
                  </Text>
                  <Text style={[text(typography.secondary, h.isCompleted ? palette.success : palette.textSecondary)]}>{status}</Text>
                </View>
              );
            })}
          </ScrollView>
        )}
        <AppButton title={t('stats.daySheet.close')} variant="secondary" onPress={onClose} />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: palette.overlay },
  sheet: {
    backgroundColor: palette.card,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    borderWidth: 1,
    borderColor: palette.modalBorder,
    paddingHorizontal: scaleWidth(spacing.lg),
    paddingTop: scaleHeight(spacing.sm),
    maxHeight: '75%',
  },
  handle: {
    alignSelf: 'center',
    width: scaleWidth(40),
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.elevated,
    marginBottom: scaleHeight(spacing.md),
  },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: scaleHeight(spacing.md) },
  title: { flex: 1 },
  close: {
    width: moderateScale(32),
    height: moderateScale(32),
    borderRadius: moderateScale(16),
    backgroundColor: palette.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loader: { paddingVertical: scaleHeight(30) },
  list: { marginBottom: scaleHeight(spacing.md) },
  listContent: { gap: scaleHeight(spacing.sm) },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(spacing.md),
    paddingVertical: scaleHeight(spacing.xs),
  },
  dot: {
    width: moderateScale(36),
    height: moderateScale(36),
    borderRadius: moderateScale(18),
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { flex: 1 },
});

export default DaySheet;
