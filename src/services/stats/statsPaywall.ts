/**
 * Opening the existing paywall (Subscription screen) from a locked Stats place, with analytics.
 * - `Paywall_Open_stats_locked` when the paywall opens (source = stats_locked).
 * - `Stats_Purchase_stats_locked` when the 'Habitly Pro' entitlement turns on (purchase or
 *   restore) within 60 minutes of a paywall opened from Stats.
 * The Subscription screen and the purchase flow are not changed.
 */
import { trackUserActivity } from '../trackingService';

export const STATS_PAYWALL_SOURCE = 'stats_locked';
const PURCHASE_WINDOW_MS = 60 * 60 * 1000;

let openedAt: number | null = null;

/** Tracks the paywall open and calls `navigate` (which opens the Subscription screen). */
export const openStatsPaywall = (navigate: () => void) => {
  openedAt = Date.now();
  trackUserActivity(`Paywall_Open_${STATS_PAYWALL_SOURCE}`);
  navigate();
};

/** Called by proEntitlement.ts on every entitlement change. */
export const notifyStatsEntitlement = (isPro: boolean, now: number = Date.now()) => {
  if (isPro && openedAt !== null && now - openedAt <= PURCHASE_WINDOW_MS) {
    trackUserActivity(`Stats_Purchase_${STATS_PAYWALL_SOURCE}`);
  }
  if (isPro) {
    openedAt = null;
  }
};

/** Test helper. */
export const resetStatsPaywallForTests = () => {
  openedAt = null;
};
