import React, { forwardRef, useState } from 'react';
import { StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';

import { opacity, palette, radius, sizes, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';

interface Props extends TextInputProps {
  /** Uppercase section-style label above the field. */
  label?: string;
  /** Error message; also turns the border red. */
  error?: string;
  /** Neutral hint shown under the field when there is no error. */
  helperText?: string;
  disabled?: boolean;
  /** Element on the right inside the field (e.g. a SHOW/HIDE toggle or an icon). */
  right?: React.ReactNode;
  /** Element on the left inside the field (e.g. an icon). */
  left?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
}

/** Text input in the Today style: card surface, hairline border, brand border on focus, red on error. */
const TextField = forwardRef<TextInput, Props>(
  ({ label, error, helperText, disabled = false, right, left, containerStyle, style, onFocus, onBlur, ...inputProps }, ref) => {
    const [focused, setFocused] = useState(false);

    const borderColor = error ? palette.danger : focused ? palette.brandStart : palette.border;

    return (
      <View style={[styles.container, disabled && styles.disabled, containerStyle]}>
        {label ? <Text style={[text(typography.label, palette.textMuted), styles.label]}>{label}</Text> : null}

        <View style={[styles.field, { borderColor }, error ? styles.fieldError : null]}>
          {left}
          <TextInput
            ref={ref}
            editable={!disabled}
            placeholderTextColor={palette.textMuted}
            selectionColor={palette.brandStart}
            accessibilityLabel={inputProps.accessibilityLabel ?? label}
            accessibilityState={{ disabled }}
            {...inputProps}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            style={[styles.input, style]}
          />
          {right}
        </View>

        {error ? (
          <Text style={[text(typography.secondary, palette.danger), styles.message]}>{error}</Text>
        ) : helperText ? (
          <Text style={[text(typography.secondary, palette.textSecondary), styles.message]}>{helperText}</Text>
        ) : null}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    marginBottom: scaleHeight(spacing.lg),
  },
  label: {
    marginBottom: scaleHeight(spacing.sm),
    paddingHorizontal: scaleWidth(spacing.xxs),
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: moderateScale(sizes.button),
    borderRadius: moderateScale(radius.sm),
    borderWidth: 1,
    backgroundColor: palette.card,
    paddingHorizontal: scaleWidth(spacing.md),
    gap: scaleWidth(spacing.sm),
  },
  fieldError: {
    backgroundColor: palette.dangerSoft,
  },
  input: {
    flex: 1,
    color: palette.textPrimary,
    fontSize: moderateScale(15),
    fontWeight: '600',
    paddingVertical: scaleHeight(spacing.md),
  },
  message: {
    marginTop: scaleHeight(spacing.xs),
    paddingHorizontal: scaleWidth(spacing.xxs),
  },
  disabled: {
    opacity: opacity.disabled,
  },
});

export default TextField;
