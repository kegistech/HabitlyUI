import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { palette } from '../../../styles/designTokens';
import { moderateScale } from '../../../styles/responsive';

interface Props {
  /** 0-100. */
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  label?: string;
}

/** Ring gauge 0-100 with the value in the middle (SVG). */
const Gauge: React.FC<Props> = ({ value, size = 96, stroke = 10, color = palette.brandStart, label }) => {
  const s = moderateScale(size);
  const r = (s - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <View style={{ width: s, height: s }} importantForAccessibility="no-hide-descendants">
      <Svg width={s} height={s}>
        <Circle cx={s / 2} cy={s / 2} r={r} stroke={palette.track} strokeWidth={stroke} fill="none" />
        <Circle
          cx={s / 2}
          cy={s / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${(c * v) / 100} ${c}`}
          transform={`rotate(-90 ${s / 2} ${s / 2})`}
        />
      </Svg>
      <View style={styles.center}>
        <Text style={[styles.value, { fontSize: s * 0.28 }]}>{Math.round(v)}</Text>
        {label ? <Text style={styles.label}>{label}</Text> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  value: { fontWeight: '900', color: palette.textPrimary, letterSpacing: -0.5 },
  label: { fontSize: moderateScale(10), fontWeight: '700', color: palette.textMuted },
});

export default Gauge;
