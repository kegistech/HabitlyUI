import React from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import ScalePressable from '../ui/ScalePressable';
import { radius, spacing, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleWidth } from '../../styles/responsive';

interface Props {
  label: string;
  accent: string;
  loading: boolean;
  onPress: () => void;
}

/** Header "Save" button of the habit forms: a pill tinted with the habit colour; shows a spinner while saving. */
const SavePill: React.FC<Props> = ({ label, accent, loading, onPress }) => (
  <ScalePressable
    onPress={onPress}
    disabled={loading}
    hitSlop={6}
    accessibilityLabel={label}
    accessibilityState={{ disabled: loading, busy: loading }}
    style={[styles.pill, { backgroundColor: withAlpha(accent, 0.18), borderColor: withAlpha(accent, 0.45) }]}
  >
    {loading ? (
      <ActivityIndicator size="small" color={accent} />
    ) : (
      <Text style={[styles.text, { color: accent }]} numberOfLines={1}>
        {label}
      </Text>
    )}
  </ScalePressable>
);

const styles = StyleSheet.create({
  pill: {
    minWidth: moderateScale(72),
    height: moderateScale(36),
    paddingHorizontal: scaleWidth(spacing.md),
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: moderateScale(13),
    fontWeight: '800',
    letterSpacing: 0.6,
  },
});

export default SavePill;
