import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import type { LucideIcon } from 'lucide-react-native';

import AppButton from './AppButton';
import { palette, spacing, Status, statusColor, text, typography, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import { listItemEntering } from '../../styles/animations';

interface Props {
  /** Lucide icon component, e.g. `Target` (as on the Today screen). */
  icon?: LucideIcon;
  title?: string;
  message: string;
  /** Optional call to action. */
  actionLabel?: string;
  onAction?: () => void;
  /** `error` / `warning` tint the icon (e.g. a failed load); default is the muted Today style. */
  tone?: 'neutral' | Exclude<Status, 'success' | 'info'>;
  style?: StyleProp<ViewStyle>;
}

/** Empty / error placeholder in the Today style (muted icon, secondary text, centred). Fades in like a Today card. */
const EmptyState: React.FC<Props> = ({ icon: Icon, title, message, actionLabel, onAction, tone = 'neutral', style }) => {
  const iconColor = tone === 'neutral' ? palette.textMuted : statusColor[tone];

  return (
    <Animated.View entering={listItemEntering(0)} style={[styles.container, style]} accessibilityRole="summary">
      {Icon ? (
        tone === 'neutral' ? (
          <Icon size={42} color={iconColor} />
        ) : (
          <View style={[styles.iconCircle, { backgroundColor: withAlpha(iconColor, 0.16) }]}>
            <Icon size={30} color={iconColor} />
          </View>
        )
      ) : null}
      {title ? <Text style={[text(typography.bodyStrong), styles.center]}>{title}</Text> : null}
      <Text style={[text(typography.body, palette.textSecondary), styles.center]}>{message}</Text>
      {actionLabel && onAction ? (
        <AppButton title={actionLabel} onPress={onAction} variant="outline" size="sm" style={styles.action} />
      ) : null}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: scaleHeight(28),
    paddingHorizontal: scaleWidth(spacing.xxl),
    alignItems: 'center',
    gap: scaleHeight(10),
  },
  iconCircle: {
    width: moderateScale(56),
    height: moderateScale(56),
    borderRadius: moderateScale(28),
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    textAlign: 'center',
  },
  action: {
    alignSelf: 'center',
    marginTop: scaleHeight(spacing.xs),
  },
});

export default EmptyState;
