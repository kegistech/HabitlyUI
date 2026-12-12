// src/components/ui/LinearGradientCompat.tsx
//
// iOS layout fix for react-native-linear-gradient 2.8.3 on React Native 0.86.
//
// The library's iOS view is an old-style (Paper) native view. React Native's
// New Architecture hosts it through the legacy interop layer, which places it
// inside its box minus padding and border (`getContentFrame()`), while the
// children keep positions computed for the full box. The view also draws the
// border and corner radius a second time. Result on iOS: any gradient with
// padding or a border shows a second, inner border and its content is shifted
// right/down by the padding and cut off (Today cards, week strip, Stats cards).
//
// Fix: a plain View takes the whole style (padding, border, radius, margins,
// shadows), and the gradient only fills it from behind, with no padding or
// border of its own. Colours, sizes and layout stay what each screen asks for.
//
// metro.config.js points every `import ... from 'react-native-linear-gradient'`
// here, so no screen file changes. Android is unaffected: it gets the original.
import React from 'react';
import { Platform, StyleSheet, View, ViewStyle } from 'react-native';
import type { LinearGradientProps } from 'react-native-linear-gradient';

// Explicit file path: metro.config.js only redirects the bare package name, so
// this reaches the real library (and cannot loop back to this file).
type OriginalLinearGradientType = typeof import('react-native-linear-gradient').default;
const OriginalLinearGradient: OriginalLinearGradientType =
  require('react-native-linear-gradient/index.js').default;

const RADIUS_KEYS = [
  'borderRadius',
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomLeftRadius',
  'borderBottomRightRadius',
  'borderTopStartRadius',
  'borderTopEndRadius',
  'borderBottomStartRadius',
  'borderBottomEndRadius',
] as const;

class LinearGradientIOS extends React.Component<LinearGradientProps> {
  render() {
    const {
      colors,
      start,
      end,
      locations,
      useAngle,
      angleCenter,
      angle,
      style,
      children,
      ...viewProps
    } = this.props;

    // The gradient sits inside the border, so its corners are the outer
    // radius minus the border width (keeps rounded corners without clipping,
    // which would also clip shadows such as the FAB glow).
    const flat = (StyleSheet.flatten(style) || {}) as ViewStyle;
    const borderWidth = typeof flat.borderWidth === 'number' ? flat.borderWidth : 0;
    const fillRadius: ViewStyle = {};
    RADIUS_KEYS.forEach(key => {
      const value = flat[key];
      if (typeof value === 'number') {
        fillRadius[key] = Math.max(0, value - borderWidth);
      }
    });

    return (
      <View {...viewProps} style={style}>
        <OriginalLinearGradient
          colors={colors}
          start={start}
          end={end}
          locations={locations}
          useAngle={useAngle}
          angleCenter={angleCenter}
          angle={angle}
          pointerEvents="none"
          style={[styles.fill, fillRadius]}
        />
        {children}
      </View>
    );
  }
}

const styles = StyleSheet.create({
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});

const LinearGradient = (Platform.OS === 'ios'
  ? LinearGradientIOS
  : OriginalLinearGradient) as typeof OriginalLinearGradient;

export { LinearGradient };
export default LinearGradient;
