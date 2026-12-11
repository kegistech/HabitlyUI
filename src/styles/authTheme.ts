// Shared look of the sign-in screens (Welcome, Login, Sign Up, Forgot Password) in the Today palette.
// Plain style objects: each screen spreads `authBaseStyles` into its own StyleSheet.create(...).
import { isTablet, moderateScale, scaleHeight, scaleWidth } from './responsive';
import { palette, radius, shadows, spacing, withAlpha } from './designTokens';

/** Navy background gradient (Today background → card end → bottom-bar navy). */
export const authGradient = {
  colors: [palette.bg, palette.cardGradientEnd, palette.tabBar],
  locations: [0, 0.55, 1],
};

export const authBaseStyles = {
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  ambientGlow: {
    position: 'absolute' as const,
    top: '15%' as const,
    alignSelf: 'center' as const,
    width: scaleWidth(280),
    height: scaleWidth(280),
    borderRadius: 1000,
    backgroundColor: withAlpha(palette.brandStart, 0.1),
    shadowColor: palette.brandStart,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 70,
    elevation: 20,
  },

  // Header
  tagBadge: {
    alignSelf: 'flex-start' as const,
    backgroundColor: palette.brandSoft,
    paddingHorizontal: scaleWidth(spacing.md),
    paddingVertical: scaleHeight(spacing.xxs + 1),
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.brandBorder,
    marginBottom: scaleHeight(spacing.card),
  },
  tagBadgeText: {
    color: palette.brandStart,
    fontSize: moderateScale(11),
    fontWeight: '900' as const,
    letterSpacing: 1.5,
  },
  welcomeText: {
    fontSize: moderateScale(isTablet ? 38 : 30),
    fontWeight: '900' as const,
    letterSpacing: -0.5,
    color: palette.textPrimary,
    marginBottom: scaleHeight(spacing.sm),
  },
  subText: {
    fontSize: moderateScale(isTablet ? 18 : 15),
    fontWeight: '500' as const,
    color: palette.textSecondary,
    lineHeight: moderateScale(22),
  },

  // Fields
  inputWrapper: {
    marginBottom: scaleHeight(spacing.lg + 2),
  },
  inputLabel: {
    color: palette.textMuted,
    fontSize: moderateScale(11),
    fontWeight: '700' as const,
    letterSpacing: 1.4,
    textTransform: 'uppercase' as const,
    marginBottom: scaleHeight(spacing.sm),
  },
  inputContainer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: palette.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: scaleWidth(spacing.lg),
    minHeight: moderateScale(52),
  },
  inputFocused: {
    borderColor: palette.brandStart,
    backgroundColor: withAlpha(palette.brandStart, 0.08),
  },
  inputErrorBorder: {
    borderColor: palette.danger,
  },
  textInput: {
    flex: 1,
    color: palette.textPrimary,
    fontSize: moderateScale(15),
    fontWeight: '600' as const,
    paddingVertical: scaleHeight(spacing.md),
  },
  eyeButton: {
    minHeight: moderateScale(40),
    justifyContent: 'center' as const,
    paddingLeft: scaleWidth(spacing.md),
  },
  eyeButtonText: {
    color: palette.brandStart,
    fontSize: moderateScale(11),
    fontWeight: '800' as const,
    letterSpacing: 1,
  },
  fieldErrorText: {
    color: palette.danger,
    fontSize: moderateScale(12),
    fontWeight: '600' as const,
    marginTop: scaleHeight(spacing.xs),
  },

  // Primary button (brand gradient with the FAB glow)
  primaryGlow: {
    borderRadius: moderateScale(radius.lg),
    ...shadows.glow,
  },
  primaryButton: {
    height: moderateScale(54),
    borderRadius: moderateScale(radius.lg),
  },

  // Footer link row
  footerContainer: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  footerText: {
    color: palette.textSecondary,
    fontSize: moderateScale(14),
    fontWeight: '500' as const,
  },
  footerLink: {
    color: palette.brandStart,
    fontSize: moderateScale(14),
    fontWeight: '800' as const,
  },
  linkHit: {
    minHeight: moderateScale(40),
    justifyContent: 'center' as const,
  },
};
