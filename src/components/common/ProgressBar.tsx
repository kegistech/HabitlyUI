import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { palette, sizes } from '../../styles/designTokens';
import { progressTiming } from '../../styles/animations';

interface Props {
  /** Progress from 0 to 1 (values outside are clamped). */
  progress: number;
  /** Fill colour; defaults to the brand teal. Pass a habit accent to match a card. */
  color?: string;
  /** Use the success green, as a completed HabitCard does. */
  completed?: boolean;
  height?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Thin progress bar in the HabitCard style (6 px, rounded, slate track).
 * The fill grows smoothly to its value when it first appears and whenever the value changes.
 */
const ProgressBar: React.FC<Props> = ({ progress, color = palette.brandStart, completed = false, height = sizes.progress, style, accessibilityLabel }) => {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const percent = Math.round(clamped * 100);

  const [trackWidth, setTrackWidth] = useState(0);
  const animated = useSharedValue(0);

  useEffect(() => {
    animated.value = withTiming(clamped, progressTiming);
  }, [animated, clamped]);

  const fillStyle = useAnimatedStyle(() => ({ width: trackWidth * animated.value }));

  const onLayout = (e: LayoutChangeEvent) => setTrackWidth(e.nativeEvent.layout.width);

  return (
    <View
      style={[styles.track, { height, borderRadius: height / 2 }, style]}
      onLayout={onLayout}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
    >
      <Animated.View
        style={[
          styles.fill,
          { borderRadius: height / 2, backgroundColor: completed ? palette.success : color },
          fillStyle,
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    backgroundColor: palette.track,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});

export default ProgressBar;
