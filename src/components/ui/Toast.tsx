import React, { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../../styles/theme';
import { moderateScale, scaleWidth } from '../../styles/responsive';

interface Props {
  message: string | null;
  /** Change this (e.g. increment a counter) to show the toast again, even with the same message. */
  showKey: number;
  bottom?: number;
}

const VISIBLE_MS = 2000;

/** Floating toast: slides up from the bottom, stays 2 s, then fades out. */
const Toast: React.FC<Props> = ({ message, showKey, bottom = 24 }) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!message || showKey === 0) return;
    progress.value = withSequence(
      withTiming(0, { duration: 0 }),
      withTiming(1, { duration: 260, easing: Easing.out(Easing.back(1.4)) }),
      withDelay(VISIBLE_MS, withTiming(0, { duration: 300 }))
    );
  }, [showKey, message, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 40 }],
  }));

  if (!message) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.toast, { bottom }, animatedStyle]}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
    >
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: scaleWidth(24),
    right: scaleWidth(24),
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 16,
    // Semi-transparent dark "glass" (real blur would need a native module).
    backgroundColor: 'rgba(2, 6, 23, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(248, 250, 252, 0.12)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  text: {
    color: colors.textPrimary,
    fontSize: moderateScale(15),
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default Toast;
