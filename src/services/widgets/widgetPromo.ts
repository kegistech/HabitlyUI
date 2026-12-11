/**
 * Day 2 widget promo: when to show the "Add Habitly to your home screen" sheet.
 *
 * Rules:
 *  - Day 1 is the first local calendar day the signed-in user reaches the Today screen on this
 *    phone (stored in `widget_first_open_day`). This also covers existing users who update the
 *    app: their Day 1 is their first open of this version (see WIDGET_PLAN.md, decision D3).
 *  - The sheet shows on any later calendar day (Day 2, or the next visit if Day 2 was missed).
 *  - It shows once (`widget_promo_shown`), and never when a widget is already placed.
 *
 * New AsyncStorage keys only; no existing key is read or written.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { localDayKey } from './widgetSnapshot';

export const PROMO_FIRST_DAY_KEY = 'widget_first_open_day';
export const PROMO_SHOWN_KEY = 'widget_promo_shown';

/** Values stored under PROMO_SHOWN_KEY. */
export type PromoShownValue = 'shown' | 'widget_installed';

export type PromoDecision = 'record_day1' | 'wait' | 'done' | 'show';

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** Pure decision, unit-tested. `firstDay` / `shown` are the stored values (null when missing). */
export const decidePromo = (
  today: string,
  firstDay: string | null,
  shown: string | null,
): PromoDecision => {
  if (shown) {
    return 'done';
  }
  if (!firstDay || !DAY_KEY.test(firstDay)) {
    return 'record_day1';
  }
  // Day keys compare correctly as strings. A clock or time zone moved backwards just waits.
  return today > firstDay ? 'show' : 'wait';
};

/** Reads storage and returns what to do now; records Day 1 when it is missing. */
export const checkPromo = async (
  now: Date = new Date(),
): Promise<PromoDecision> => {
  const today = localDayKey(now);
  const firstDay = await AsyncStorage.getItem(PROMO_FIRST_DAY_KEY);
  const shown = await AsyncStorage.getItem(PROMO_SHOWN_KEY);
  const decision = decidePromo(today, firstDay, shown);
  if (decision === 'record_day1') {
    await AsyncStorage.setItem(PROMO_FIRST_DAY_KEY, today);
  }
  return decision;
};

/**
 * Records Day 1 the first time the signed-in user reaches Today, whatever else happens in that
 * session (for example a rating modal or the paywall). Does nothing once Day 1 is stored.
 */
export const recordPromoDay1 = async (now: Date = new Date()) => {
  const stored = await AsyncStorage.getItem(PROMO_FIRST_DAY_KEY);
  if (!stored || !DAY_KEY.test(stored)) {
    await AsyncStorage.setItem(PROMO_FIRST_DAY_KEY, localDayKey(now));
  }
};

export const markPromo = (value: PromoShownValue) =>
  AsyncStorage.setItem(PROMO_SHOWN_KEY, value);

/** Lets the promo show again on a later visit (used when the sheet was interrupted at once). */
export const unmarkPromo = () => AsyncStorage.removeItem(PROMO_SHOWN_KEY);

/** Development only: makes today "Day 2" (Day 1 = yesterday) and clears the shown flag. */
export const devSimulatePromoDay2 = async (now: Date = new Date()) => {
  const yesterday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 1,
    12,
  );
  await AsyncStorage.setItem(PROMO_FIRST_DAY_KEY, localDayKey(yesterday));
  await AsyncStorage.removeItem(PROMO_SHOWN_KEY);
};

/** Development only: back to a fresh install (Day 1 is recorded again on the next Today visit). */
export const devResetPromo = async () => {
  await AsyncStorage.removeItem(PROMO_FIRST_DAY_KEY);
  await AsyncStorage.removeItem(PROMO_SHOWN_KEY);
};
