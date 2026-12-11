import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { AlertCircle } from 'lucide-react-native';

import { palette, radius, spacing } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';

interface Props {
  message: string;
  style?: StyleProp<ViewStyle>;
}

/** Red error banner of the sign-in screens: soft red surface, icon, message; announced by screen readers. */
const AuthErrorBanner: React.FC<Props> = ({ message, style }) => (
  <View style={[styles.banner, style]} accessibilityRole="alert" accessibilityLiveRegion="polite">
    <AlertCircle size={moderateScale(18)} color={palette.danger} />
    <Text style={styles.text}>{message}</Text>
  </View>
);

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(spacing.sm),
    backgroundColor: palette.dangerSoft,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.dangerBorder,
    paddingHorizontal: scaleWidth(spacing.md),
    paddingVertical: scaleHeight(spacing.md),
    marginBottom: scaleHeight(spacing.xl),
  },
  text: {
    flex: 1,
    color: palette.danger,
    fontSize: moderateScale(13),
    fontWeight: '600',
    lineHeight: moderateScale(18),
  },
});

export default AuthErrorBanner;
