import React from 'react';
import { ActivityIndicator, StyleSheet, Switch, View } from 'react-native';

import { opacity, palette } from '../../styles/designTokens';

interface Props {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  /** Shows a small spinner next to the switch while a change is being saved. */
  loading?: boolean;
  /** "On" track colour; defaults to the brand teal. Pass a habit accent to tint it. */
  activeColor?: string;
  accessibilityLabel: string;
}

/** Native switch in the Today palette (elevated track when off, brand teal when on). */
const Toggle: React.FC<Props> = ({
  value,
  onValueChange,
  disabled = false,
  loading = false,
  activeColor = palette.brandStart,
  accessibilityLabel,
}) => (
  <View style={[styles.row, (disabled || loading) && styles.disabled]}>
    {loading ? <ActivityIndicator size="small" color={palette.brandStart} style={styles.spinner} /> : null}
    <Switch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled || loading}
      trackColor={{ false: palette.elevated, true: activeColor }}
      thumbColor={value ? palette.white : palette.textSecondary}
      ios_backgroundColor={palette.elevated}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled: disabled || loading, busy: loading }}
    />
  </View>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spinner: {
    marginRight: 8,
  },
  disabled: {
    opacity: opacity.disabled,
  },
});

export default Toggle;
