import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  interpolate,
  interpolateColor,
  Extrapolation,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { brandGradient, colors } from '../../styles/theme';
import { lightHaptic } from '../../utils/haptics';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// Checkmark in a 24x24 viewBox; CHECK_LENGTH is slightly over the path's real length.
const CHECK_PATH = 'M6 12.5 L10.2 16.5 L18 8';
const CHECK_LENGTH = 18;

const PARTICLE_COUNT = 8;
const PARTICLE_COLORS = [colors.brandStart, colors.brandEnd, colors.warning, colors.success];

interface ParticleProps {
  index: number;
  burst: SharedValue<number>;
  distance: number;
}

const Particle: React.FC<ParticleProps> = ({ index, burst, distance }) => {
  const angle = (index / PARTICLE_COUNT) * Math.PI * 2;
  const animatedStyle = useAnimatedStyle(() => {
    const travel = distance * burst.value;
    return {
      opacity: interpolate(burst.value, [0, 0.05, 1], [0, 1, 0], Extrapolation.CLAMP),
      transform: [
        { translateX: Math.cos(angle) * travel },
        { translateY: Math.sin(angle) * travel },
        { scale: interpolate(burst.value, [0, 1], [1, 0.4]) },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.particle,
        { backgroundColor: PARTICLE_COLORS[index % PARTICLE_COLORS.length] },
        animatedStyle,
      ]}
    />
  );
};

interface Props {
  checked: boolean;
  disabled?: boolean;
  onPress: () => void;
  size?: number;
  accessibilityLabel: string;
}

/**
 * Round check button. Animates whenever `checked` changes (including server reverts):
 * gradient fill + checkmark stroke draw on check, reverse on uncheck, particle burst on check.
 */
const AnimatedCheckButton: React.FC<Props> = ({
  checked,
  disabled = false,
  onPress,
  size = 44,
  accessibilityLabel,
}) => {
  const progress = useSharedValue(checked ? 1 : 0);
  const scale = useSharedValue(1);
  const burst = useSharedValue(0);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    progress.value = withTiming(checked ? 1 : 0, {
      duration: checked ? 420 : 240,
      easing: Easing.out(Easing.cubic),
    });
    if (checked) {
      burst.value = withSequence(
        withTiming(0, { duration: 0 }),
        withTiming(1, { duration: 560, easing: Easing.out(Easing.quad) })
      );
    }
  }, [checked, progress, burst]);

  const handlePress = () => {
    scale.value = withSequence(
      withTiming(0.85, { duration: 90 }),
      withSpring(1, { damping: 7, stiffness: 320 })
    );
    lightHaptic();
    onPress();
  };

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    borderColor: interpolateColor(progress.value, [0, 1], [colors.elevated, colors.brandEnd]),
  }));

  const fillStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const checkProps = useAnimatedProps(() => {
    // Fill leads; the stroke draws during the last 70% of the progress.
    const drawn = interpolate(progress.value, [0.3, 1], [0, 1], Extrapolation.CLAMP);
    return { strokeDashoffset: CHECK_LENGTH * (1 - drawn) };
  });

  const radius = size / 2;

  return (
    <View style={{ width: size, height: size }}>
      <View style={styles.particleOrigin} pointerEvents="none">
        {Array.from({ length: PARTICLE_COUNT }).map((_, i) => (
          <Particle key={i} index={i} burst={burst} distance={size * 0.85} />
        ))}
      </View>

      <Pressable
        onPress={handlePress}
        disabled={disabled}
        hitSlop={8}
        accessibilityRole="checkbox"
        accessibilityState={{ checked, disabled }}
        accessibilityLabel={accessibilityLabel}
      >
        <Animated.View
          style={[
            styles.button,
            { width: size, height: size, borderRadius: radius },
            disabled && styles.disabled,
            buttonStyle,
          ]}
        >
          <Animated.View style={[StyleSheet.absoluteFill, fillStyle]}>
            <LinearGradient
              colors={brandGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
            />
          </Animated.View>
          <Svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24">
            <AnimatedPath
              d={CHECK_PATH}
              stroke="#FFFFFF"
              strokeWidth={2.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              strokeDasharray={CHECK_LENGTH}
              animatedProps={checkProps}
            />
          </Svg>
        </Animated.View>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: colors.elevated,
    backgroundColor: 'rgba(51, 65, 85, 0.35)',
  },
  disabled: {
    opacity: 0.4,
  },
  particleOrigin: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  particle: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});

export default AnimatedCheckButton;
