import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import ScalePressable from '../ui/ScalePressable';
import { palette, sizes, spacing, text, typography } from '../../styles/designTokens';
import { scaleWidth } from '../../styles/responsive';

interface Props {
  title: string;
  /** Shows the leading button when provided. */
  onBack?: () => void;
  /** Leading icon: arrow (sub-screens) or X (modal-style screens). */
  backIcon?: 'back' | 'close';
  /** Screen-reader label for the leading button (defaults to the translated "Go back"). */
  backAccessibilityLabel?: string;
  /** Element on the right (e.g. a Save button or icon actions). */
  right?: React.ReactNode;
}

/**
 * Header for sub-screens, matching the AppLayout header (60 px, navy, hairline bottom border,
 * 22/900 title). AppLayout itself stays as it is for the tab screens.
 */
const ScreenHeader: React.FC<Props> = ({ title, onBack, backIcon = 'back', backAccessibilityLabel, right }) => {
  const { t } = useTranslation();
  const Icon = backIcon === 'close' ? X : ArrowLeft;

  return (
    <View style={styles.header}>
      <View style={styles.left}>
        {onBack ? (
          <ScalePressable
            onPress={onBack}
            style={styles.iconButton}
            hitSlop={8}
            accessibilityLabel={backAccessibilityLabel ?? t('common.goBack')}
          >
            <Icon size={22} color={palette.textPrimary} />
          </ScalePressable>
        ) : null}
        <Text style={[text(typography.screenTitle), styles.title]} numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    height: sizes.header,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
    backgroundColor: palette.bg,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: spacing.sm,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scaleWidth(spacing.sm),
    marginLeft: -spacing.xs,
  },
  title: {
    flexShrink: 1,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});

export default ScreenHeader;
