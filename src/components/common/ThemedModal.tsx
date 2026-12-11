import React, { useEffect } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react-native';

import AppButton from './AppButton';
import { palette, radius, spacing, Status, statusColor, text, typography, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import { modalTiming } from '../../styles/animations';

interface Props {
  visible: boolean;
  type?: Status;
  title: string;
  message?: string;
  /** Main button label. Pass a translated string; there is no hard-coded default. */
  primaryLabel: string;
  onPrimary: () => void;
  /** Optional second button (e.g. Cancel), shown to the left. */
  secondaryLabel?: string;
  onSecondary?: () => void;
  /** Use the red button for destructive confirmations. */
  destructive?: boolean;
  /** Spinner on the main button while it is working. */
  loading?: boolean;
  /** Android back / iOS swipe-down. Defaults to `onSecondary`, then `onPrimary`. */
  onRequestClose?: () => void;
  /** Extra content between the message and the buttons (e.g. star rating). */
  children?: React.ReactNode;
}

const ICONS = { success: CheckCircle2, warning: AlertTriangle, error: AlertCircle, info: Info };

/**
 * Dialog in the Today style (same surface as the Dashboard rating modal). A separate
 * variant of `AppModal`, which stays unchanged because the Today screen uses it.
 */
const ThemedModal: React.FC<Props> = ({
  visible,
  type = 'info',
  title,
  message,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
  destructive = false,
  loading = false,
  onRequestClose,
  children,
}) => {
  const Icon = ICONS[type];
  const tint = statusColor[type];

  // Card pops in (slight scale-up) while the backdrop fades, like a short version of the Today toast.
  const appear = useSharedValue(0);
  useEffect(() => {
    appear.value = visible ? withTiming(1, modalTiming) : 0;
  }, [appear, visible]);
  const cardStyle = useAnimatedStyle(() => ({
    opacity: 0.4 + appear.value * 0.6,
    transform: [{ scale: 0.94 + appear.value * 0.06 }],
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onRequestClose ?? onSecondary ?? onPrimary}
    >
      <View style={styles.overlay}>
        <Animated.View style={[styles.card, cardStyle]} accessibilityViewIsModal>
          <View style={[styles.iconCircle, { backgroundColor: withAlpha(tint, 0.16) }]}>
            <Icon size={34} color={tint} />
          </View>

          <Text style={[text(typography.modalTitle), styles.title]} accessibilityRole="header">
            {title}
          </Text>
          {message ? <Text style={[text(typography.body, palette.textSecondary), styles.message]}>{message}</Text> : null}

          {children}

          <View style={styles.actions}>
            {secondaryLabel && onSecondary ? (
              <AppButton title={secondaryLabel} onPress={onSecondary} variant="secondary" style={styles.action} disabled={loading} />
            ) : null}
            <AppButton
              title={primaryLabel}
              onPress={onPrimary}
              variant={destructive ? 'danger' : 'primary'}
              loading={loading}
              style={styles.action}
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: palette.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: scaleWidth(spacing.xl),
  },
  card: {
    width: '100%',
    backgroundColor: palette.card,
    borderRadius: moderateScale(radius.xxl),
    padding: scaleWidth(spacing.xxl),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: palette.modalBorder,
  },
  iconCircle: {
    width: moderateScale(64),
    height: moderateScale(64),
    borderRadius: moderateScale(32),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: scaleHeight(spacing.lg),
  },
  title: {
    textAlign: 'center',
    marginBottom: scaleHeight(spacing.sm),
  },
  message: {
    textAlign: 'center',
    marginBottom: scaleHeight(spacing.xl),
  },
  actions: {
    flexDirection: 'row',
    gap: scaleWidth(spacing.md),
    width: '100%',
  },
  action: {
    flex: 1,
  },
});

export default ThemedModal;
