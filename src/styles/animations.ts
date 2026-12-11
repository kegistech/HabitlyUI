/**
 * Shared entrance animations for screens outside the protected Today area.
 *
 * They copy the Today screen's motion: HabitCard enters with
 * `FadeInDown.delay(index * 50).duration(320)` and SuggestedHabits fades in.
 * Entrance animations never block touches, and Reanimated skips them when the
 * phone's "reduce motion" setting is on.
 */
import { Easing, FadeIn, FadeInDown } from 'react-native-reanimated';

import { motion } from './designTokens';

/** Items after this index appear together, so long lists never wait. */
const MAX_STAGGERED_ITEMS = 8;

/** Staggered fade-and-rise for list items and cards (same as HabitCard on Today). */
export const listItemEntering = (index: number) =>
  FadeInDown.delay(Math.min(Math.max(index, 0), MAX_STAGGERED_ITEMS) * motion.staggerMs).duration(motion.enterMs);

/** Simple fade for a single block (same as SuggestedHabits on Today). */
export const fadeEntering = (delayMs = 0) => FadeIn.delay(delayMs).duration(motion.enterMs);

/** Progress fills: short and eased, so they feel smooth without delaying anything. */
export const progressTiming = { duration: 420, easing: Easing.out(Easing.cubic) };

/** Modal card pop-in, timed to the native fade of the backdrop. */
export const modalTiming = { duration: 200, easing: Easing.out(Easing.quad) };
