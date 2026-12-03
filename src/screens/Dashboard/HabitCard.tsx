import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import { Activity, CheckCircle2, Minus, Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import AnimatedCheckButton from '../../components/ui/AnimatedCheckButton';
import ScalePressable from '../../components/ui/ScalePressable';
import { accentOf, cardGradient, colors, withAlpha } from '../../styles/theme';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { HabitListResponse } from './index';

interface Props {
  item: HabitListResponse;
  index: number;
  isFutureDate: boolean;
  isTracking: boolean;
  onPressCard: () => void;
  onToggleDone: () => void;
  onIncrement: () => void;
  onDecrement: () => void;
}

const HabitCard: React.FC<Props> = ({
  item,
  index,
  isFutureDate,
  isTracking,
  onPressCard,
  onToggleDone,
  onIncrement,
  onDecrement,
}) => {
  const { t } = useTranslation();
  const accent = accentOf(item.colorCode);
  const isCountBased = item.targetValue > 1;
  const progressPercent = Math.min(
    100,
    Math.round((item.completedValue / Math.max(1, item.targetValue)) * 100)
  );
  const isDecrementDisabled = item.completedValue <= 0 || isFutureDate || isTracking;
  const isIncrementDisabled =
    item.completedValue >= item.targetValue || isFutureDate || isTracking;

  // Green glow when the habit becomes completed (not on first render).
  const glow = useSharedValue(0);
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (item.isCompleted) {
      glow.value = withSequence(
        withTiming(1, { duration: 180 }),
        withTiming(0, { duration: 900 })
      );
    }
  }, [item.isCompleted, glow]);

  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value }));

  let statusText: string;
  if (isFutureDate) {
    statusText = t('dashboard.tracking.disabledFuture');
  } else if (isCountBased) {
    statusText = t('dashboard.card.progressToday', {
      done: item.completedValue,
      target: item.targetValue,
    });
  } else {
    statusText = item.isCompleted ? t('dashboard.card.doneToday') : t('dashboard.card.notDone');
  }

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 50).duration(320)}
      layout={LinearTransition.springify().damping(16)}
      style={styles.wrapper}
    >
      <LinearGradient
        colors={cardGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, item.isCompleted && styles.cardCompleted]}
      >
        <Animated.View pointerEvents="none" style={[styles.glow, glowStyle]} />

        <View style={styles.row}>
          <Pressable
            style={styles.mainArea}
            onPress={onPressCard}
            accessibilityRole="button"
            accessibilityLabel={t('dashboard.card.openDetails', { name: item.name })}
          >
            <View style={[styles.iconCircle, { backgroundColor: withAlpha(accent, 0.2) }]}>
              {item.isCompleted ? (
                <CheckCircle2 size={22} color={colors.success} />
              ) : (
                <Activity size={22} color={accent} />
              )}
            </View>

            <View style={styles.info}>
              <Text style={styles.title} numberOfLines={1}>
                {item.name}
              </Text>
              <View style={styles.metaRow}>
                <View style={[styles.pill, { backgroundColor: withAlpha(accent, 0.16) }]}>
                  <Text style={[styles.pillText, { color: accent }]}>
                    {item.goalTypeName || t('dashboard.defaults.goalType')}
                  </Text>
                </View>
                <Text
                  style={[styles.status, item.isCompleted && styles.statusDone]}
                  numberOfLines={1}
                >
                  {statusText}
                </Text>
              </View>
            </View>
          </Pressable>

          <AnimatedCheckButton
            checked={item.isCompleted}
            disabled={isFutureDate || isTracking}
            onPress={onToggleDone}
            accessibilityLabel={
              item.isCompleted
                ? t('dashboard.card.undoA11y', { name: item.name })
                : t('dashboard.card.doneA11y', { name: item.name })
            }
          />
        </View>

        {isCountBased && (
          <View style={styles.countRow}>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${progressPercent}%`, backgroundColor: item.isCompleted ? colors.success : accent },
                ]}
              />
            </View>
            <ScalePressable
              style={[styles.stepBtn, isDecrementDisabled && styles.stepBtnDisabled]}
              disabled={isDecrementDisabled}
              onPress={onDecrement}
              accessibilityLabel={t('dashboard.card.decrementA11y', { name: item.name })}
            >
              <Minus size={14} color={colors.textPrimary} />
            </ScalePressable>
            <ScalePressable
              style={[
                styles.stepBtn,
                { backgroundColor: accent },
                isIncrementDisabled && styles.stepBtnDisabled,
              ]}
              disabled={isIncrementDisabled}
              onPress={onIncrement}
              accessibilityLabel={t('dashboard.card.incrementA11y', { name: item.name })}
            >
              {isTracking ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Plus size={14} color="#FFFFFF" />
              )}
            </ScalePressable>
          </View>
        )}
      </LinearGradient>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: scaleHeight(12),
  },
  card: {
    borderRadius: moderateScale(18),
    paddingHorizontal: scaleWidth(14),
    paddingVertical: scaleHeight(14),
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  cardCompleted: {
    borderColor: 'rgba(74, 222, 128, 0.25)',
  },
  glow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: moderateScale(18),
    borderWidth: 2,
    borderColor: colors.success,
    backgroundColor: 'rgba(74, 222, 128, 0.10)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mainArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: scaleWidth(10),
  },
  iconCircle: {
    width: scaleWidth(44),
    height: scaleWidth(44),
    borderRadius: scaleWidth(22),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scaleWidth(12),
  },
  info: {
    flex: 1,
  },
  title: {
    fontSize: moderateScale(17),
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.2,
    marginBottom: scaleHeight(6),
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(8),
  },
  pill: {
    paddingHorizontal: scaleWidth(8),
    paddingVertical: 3,
    borderRadius: 999,
  },
  pillText: {
    fontSize: moderateScale(11),
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  status: {
    flexShrink: 1,
    fontSize: moderateScale(12),
    fontWeight: '600',
    color: colors.textSecondary,
  },
  statusDone: {
    color: colors.success,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: scaleHeight(12),
    gap: scaleWidth(8),
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(51, 65, 85, 0.7)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  stepBtn: {
    width: scaleWidth(30),
    height: scaleWidth(30),
    borderRadius: scaleWidth(15),
    backgroundColor: colors.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: {
    opacity: 0.35,
  },
});

export default HabitCard;
