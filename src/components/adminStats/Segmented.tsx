import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Chip } from '../common';
import { spacing } from '../../styles/designTokens';
import { scaleHeight, scaleWidth } from '../../styles/responsive';

interface Props<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Row of selectable chips used as a segmented switch (Registered | Active, chart metric). */
const Segmented = <T extends string>({ options, value, onChange }: Props<T>) => (
  <View style={styles.row} accessibilityRole="tablist">
    {options.map(o => (
      <Chip key={o.value} label={o.label} selected={o.value === value} onPress={() => onChange(o.value)} style={styles.item} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: scaleWidth(spacing.xs), marginBottom: scaleHeight(spacing.sm) },
  item: { justifyContent: 'center' },
});

export default Segmented;
