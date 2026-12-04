import React from 'react';
import { StyleSheet } from 'react-native';
import { Check } from 'lucide-react-native';

import ScalePressable from '../ui/ScalePressable';
import { palette } from '../../styles/designTokens';
import { moderateScale } from '../../styles/responsive';

interface Props {
  hex: string;
  selected: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
}

/** Round colour choice for the habit forms; the selected one gets a white ring and a check. */
const ColorSwatch: React.FC<Props> = ({ hex, selected, onPress, accessibilityLabel }) => (
  <ScalePressable
    onPress={onPress}
    accessibilityRole="radio"
    accessibilityState={{ selected }}
    accessibilityLabel={accessibilityLabel}
    style={[styles.swatch, { backgroundColor: hex }, selected && styles.selected]}
  >
    {selected ? <Check size={moderateScale(16)} color={palette.white} strokeWidth={3} /> : null}
  </ScalePressable>
);

const styles = StyleSheet.create({
  swatch: {
    width: moderateScale(38),
    height: moderateScale(38),
    borderRadius: moderateScale(19),
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    borderWidth: 3,
    borderColor: palette.white,
  },
});

export default ColorSwatch;
