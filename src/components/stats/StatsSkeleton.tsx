import React, { useEffect } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { palette, radius, spacing } from '../../styles/designTokens';
import { scaleHeight, scaleWidth } from '../../styles/responsive';

/** One pulsing placeholder block. */
export const SkeletonBlock: React.FC<{ style?: ViewStyle }> = ({ style }) => {
  const opacity = useSharedValue(0.45);
  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 750 }), -1, true);
  }, [opacity]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[styles.block, style, animated]} />;
};

/** Loading placeholder shaped like the Stats screen (streak card, 2x2 tiles, chart, calendar). */
const StatsSkeleton: React.FC = () => (
  <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <SkeletonBlock style={styles.streak} />
    <View style={styles.row}>
      <SkeletonBlock style={styles.tile} />
      <SkeletonBlock style={styles.tile} />
    </View>
    <View style={styles.row}>
      <SkeletonBlock style={styles.tile} />
      <SkeletonBlock style={styles.tile} />
    </View>
    <SkeletonBlock style={styles.chart} />
    <SkeletonBlock style={styles.calendar} />
  </View>
);

const styles = StyleSheet.create({
  block: {
    backgroundColor: palette.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: palette.border,
  },
  streak: { height: scaleHeight(150), marginBottom: scaleHeight(spacing.md) },
  row: { flexDirection: 'row', gap: scaleWidth(spacing.md), marginBottom: scaleHeight(spacing.md) },
  tile: { flex: 1, height: scaleHeight(120) },
  chart: { height: scaleHeight(200), marginBottom: scaleHeight(spacing.md) },
  calendar: { height: scaleHeight(320) },
});

export default StatsSkeleton;
