/**
 * Design tokens for screens outside the protected Today area.
 *
 * Every value is taken from the Today screen / recent UI changes (Dashboard, HabitCard,
 * SuggestedHabits, AnimatedCheckButton, Toast, AppLayout). Colours come straight from the
 * protected `theme.ts`, which is imported read-only and must not be edited from here.
 * State colours (error/warning/disabled) reuse the existing danger/warning/success tokens
 * at the same tint strengths Today already uses (16–20% fills, 0.4 disabled opacity).
 *
 * The app is dark-only (no light-mode support exists), so there is a single palette.
 */
import type { TextStyle } from 'react-native';
import { accents, brandGradient, cardGradient, colors, withAlpha, accentOf } from './theme';
import { moderateScale } from './responsive';

export { accents, brandGradient, cardGradient, colors, withAlpha, accentOf };

// ---------------------------------------------------------------------------
// Colours (aliases + derived states). Base values live in theme.ts.
// ---------------------------------------------------------------------------
export const palette = {
  ...colors,

  /** Bottom tab bar background (AppLayout). */
  tabBar: '#0B1222',
  /** Selected chip / day background (Dashboard selected day). */
  brandSoft: 'rgba(0, 201, 167, 0.16)',
  /** Brand outline (SuggestedHabits "Add" button). */
  brandBorder: withAlpha(colors.brandStart, 0.5),
  /** Active tab pill (AppLayout). */
  successSoft: 'rgba(74, 222, 128, 0.14)',
  /** Completed card border (HabitCard). */
  successBorder: 'rgba(74, 222, 128, 0.25)',
  /** Error tint, same strength as the success/brand tints. */
  dangerSoft: withAlpha(colors.danger, 0.14),
  dangerBorder: withAlpha(colors.danger, 0.4),
  /** Warning tint, same strength as the success/brand tints. */
  warningSoft: withAlpha(colors.warning, 0.14),
  warningBorder: withAlpha(colors.warning, 0.4),
  /** Pro / gold badge (AppLayout "TRY PRO"). */
  goldSoft: 'rgba(255, 215, 0, 0.12)',
  goldBorder: 'rgba(255, 215, 0, 0.4)',

  /** Progress / stepper track (HabitCard). */
  track: 'rgba(51, 65, 85, 0.7)',
  /** Unchecked control background (AnimatedCheckButton). */
  controlBg: 'rgba(51, 65, 85, 0.35)',
  /** Dimmed template card (SuggestedHabits). */
  ghostCard: 'rgba(30, 41, 59, 0.45)',
  ghostBorder: 'rgba(148, 163, 184, 0.25)',

  /** Dim layer over content while busy (navy background at 60%). */
  scrim: withAlpha(colors.bg, 0.6),
  /** Modal backdrop (Dashboard rating modal). */
  overlay: 'rgba(0, 0, 0, 0.75)',
  /** Modal card border (Dashboard rating modal). */
  modalBorder: 'rgba(255, 255, 255, 0.1)',
  /** Toast background + border (Toast). */
  toastBg: 'rgba(2, 6, 23, 0.88)',
  toastBorder: 'rgba(248, 250, 252, 0.12)',

  white: '#FFFFFF',
};

// ---------------------------------------------------------------------------
// Typography (raw sizes; components apply moderateScale like Today does).
// ---------------------------------------------------------------------------
type FontWeight = '600' | '700' | '800' | '900';
export interface TextStyleToken {
  fontSize: number;
  fontWeight: FontWeight;
  letterSpacing?: number;
  textTransform?: 'uppercase';
  lineHeight?: number;
}

export const typography: Record<
  'screenTitle' | 'modalTitle' | 'cardTitle' | 'body' | 'bodyStrong' | 'secondary' | 'label' | 'pill' | 'button' | 'counter',
  TextStyleToken
> = {
  /** AppLayout header title. */
  screenTitle: { fontSize: 22, fontWeight: '900', letterSpacing: -0.3 },
  /** Dashboard rating modal title. */
  modalTitle: { fontSize: 20, fontWeight: '800' },
  /** HabitCard title. */
  cardTitle: { fontSize: 17, fontWeight: '800', letterSpacing: -0.2 },
  /** Empty-state text / modal subtitle. */
  body: { fontSize: 14, fontWeight: '600', lineHeight: 20 },
  /** Toast text / suggestion name. */
  bodyStrong: { fontSize: 15, fontWeight: '700' },
  /** HabitCard status line. */
  secondary: { fontSize: 12, fontWeight: '600' },
  /** Section header ("TASKS & HABITS", "SUGGESTED HABITS"). */
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 1.4, textTransform: 'uppercase' },
  /** Goal-type pill. */
  pill: { fontSize: 11, fontWeight: '700', letterSpacing: 0.3 },
  /** Rating modal buttons. */
  button: { fontSize: 14, fontWeight: '700' },
  /** Stepper count display. */
  counter: { fontSize: 14, fontWeight: '800' },
};

/** Turns a typography token into a TextStyle with responsive font size (as Today does). */
export const text = (token: TextStyleToken, color: string = colors.textPrimary): TextStyle => ({
  fontSize: moderateScale(token.fontSize),
  fontWeight: token.fontWeight,
  letterSpacing: token.letterSpacing,
  textTransform: token.textTransform,
  lineHeight: token.lineHeight ? moderateScale(token.lineHeight) : undefined,
  color,
});

// ---------------------------------------------------------------------------
// Spacing, radius, sizes (raw; components apply scaleWidth/scaleHeight/moderateScale).
// ---------------------------------------------------------------------------
export const spacing = {
  xxs: 4,
  xs: 6,
  sm: 8,
  md: 12,
  /** Card inner padding. */
  card: 14,
  /** Screen horizontal padding. */
  lg: 16,
  xl: 20,
  xxl: 24,
  /** Bottom padding on screens with a floating button. */
  fabClearance: 110,
};

export const radius = {
  /** Modal buttons. */
  sm: 12,
  /** Day chips. */
  md: 14,
  /** Toast. */
  lg: 16,
  /** Cards, week strip. */
  xl: 18,
  /** Modal card. */
  xxl: 20,
  pill: 999,
};

export const sizes = {
  /** Icon circle + check button. */
  iconCircle: 44,
  /** Stepper buttons. */
  stepper: 30,
  /** Floating action button. */
  fab: 58,
  /** Standard button height (rating modal buttons). */
  button: 46,
  /** Compact button height (stepper scale). */
  buttonSmall: 34,
  /** Progress bar height. */
  progress: 6,
  /** AppLayout header height. */
  header: 60,
  /** Minimum touch target. */
  touch: 44,
};

export const opacity = {
  /** Disabled controls (AnimatedCheckButton). */
  disabled: 0.4,
  /** Disabled stepper buttons (HabitCard). */
  disabledSoft: 0.35,
  /** Template / ghost cards (SuggestedHabits). */
  ghost: 0.75,
  /** Pressed state (ScalePressable). */
  pressed: 0.8,
};

// ---------------------------------------------------------------------------
// Shadows (from the FAB and the Toast). Cards use a hairline border instead.
// ---------------------------------------------------------------------------
export const shadows = {
  /** Brand-coloured glow (FAB). */
  glow: {
    shadowColor: colors.brandStart,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 8,
  },
  /** Floating surface (Toast). */
  floating: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  none: {},
};

// ---------------------------------------------------------------------------
// Motion (ScalePressable, HabitCard entrance, Toast).
// ---------------------------------------------------------------------------
export const motion = {
  pressedScale: 0.96,
  staggerMs: 50,
  enterMs: 320,
  toastVisibleMs: 2000,
};

/** Tint colour for a status, used by Chip / Modal / Input. */
export type Status = 'success' | 'warning' | 'error' | 'info';
export const statusColor: Record<Status, string> = {
  success: colors.success,
  warning: colors.warning,
  error: colors.danger,
  info: colors.defaultAccent,
};
