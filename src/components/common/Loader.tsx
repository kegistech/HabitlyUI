import React from 'react';
import { ActivityIndicator, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { palette, spacing, text, typography } from '../../styles/designTokens';
import { scaleHeight } from '../../styles/responsive';
import { fadeEntering } from '../../styles/animations';

interface Props {
  /**
   * inline     = in a list area (Today loader: 40 px vertical padding)
   * fullscreen = fills the screen on the navy background
   * overlay    = dims the content underneath (e.g. while saving)
   */
  variant?: 'inline' | 'fullscreen' | 'overlay';
  size?: 'small' | 'large';
  /** Optional text under the spinner. */
  label?: string;
  style?: StyleProp<ViewStyle>;
}

/** Loading indicator in the brand teal, as used on the Today screen. Fades in to avoid a flash. */
const Loader: React.FC<Props> = ({ variant = 'inline', size = 'large', label, style }) => (
  <Animated.View
    entering={fadeEntering()}
    style={[
      variant === 'inline' && styles.inline,
      variant === 'fullscreen' && styles.fullscreen,
      variant === 'overlay' && styles.overlay,
      style,
    ]}
    accessibilityRole="progressbar"
    accessibilityLabel={label}
    accessibilityState={{ busy: true }}
  >
    <ActivityIndicator size={size} color={palette.brandStart} />
    {label ? <Text style={[text(typography.secondary, palette.textSecondary), styles.label]}>{label}</Text> : null}
  </Animated.View>
);

const styles = StyleSheet.create({
  inline: {
    paddingVertical: scaleHeight(40),
    alignItems: 'center',
  },
  fullscreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.bg,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.scrim,
    zIndex: 10,
  },
  label: {
    marginTop: scaleHeight(spacing.sm),
  },
});

export default Loader;
