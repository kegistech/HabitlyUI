/**
 * When to ask for a store rating (native popup, see inAppReview.ts).
 *
 * Rules:
 *  - Triggers (both on Today, after a short wait):
 *    - 'save': the user saved a habit (create or edit) and is back on Today;
 *    - 'allDone': today's habits (at least 2) just became all complete in this session
 *      (the happiest moment; detected in reviewMoments.ts).
 *  - Only after the user has known the app for MIN_DAYS_AFTER_FIRST days
 *    (first Today visit stored in `review_first_seen_day`).
 *  - Random: TRIGGER_CHANCE per eligible moment, so it never comes at a predictable moment.
 *  - At most MAX_PROMPTS times ever, at least MIN_DAYS_BETWEEN days apart.
 *  - Never in a session where the paywall opened, and the Day 2 widget promo stays away from
 *    a session where a review was asked (isReviewSessionBusy).
 *
 * Stored on the phone only (new AsyncStorage keys). No server call, no star screen of our own:
 * the stores do not allow apps to filter users before their review popup.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DevSettings } from 'react-native';

import { localDayKey } from '../widgets/widgetSnapshot';
import { requestInAppReview } from './inAppReview';

export const REVIEW_FIRST_DAY_KEY = 'review_first_seen_day';
export const REVIEW_COUNT_KEY = 'review_prompt_count';
export const REVIEW_LAST_DAY_KEY = 'review_last_prompt_day';

export const MIN_DAYS_AFTER_FIRST = 3;
export const MIN_DAYS_BETWEEN = 30;
export const MAX_PROMPTS = 2;
export type ReviewTrigger = 'save' | 'allDone';
/** Chance to ask at an eligible moment: higher at the happy "all done" moment. */
export const TRIGGER_CHANCE: Record<ReviewTrigger, number> = { save: 0.3, allDone: 0.6 };

/** Wait on Today before asking, so the screen has settled (and a paywall can show first). */
const SETTLE_DELAY_MS = 1500;
/** A moment that does not reach Today within this time is forgotten. */
const PENDING_TTL_MS = 60 * 1000;

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

export type ReviewDecision = 'too_early' | 'done' | 'skip' | 'ask';

/** Whole days from day key `from` to day key `to` (both `YYYY-MM-DD`, local days). */
export const daysBetween = (from: string, to: string): number => {
  const parse = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((parse(to) - parse(from)) / (24 * 60 * 60 * 1000));
};

/** Pure decision, unit-tested. `random` is a number in [0, 1). */
export const decideReview = (input: {
  today: string;
  firstDay: string | null;
  count: number;
  lastDay: string | null;
  random: number;
  trigger: ReviewTrigger;
}): ReviewDecision => {
  const { today, firstDay, count, lastDay, random, trigger } = input;
  if (count >= MAX_PROMPTS) {
    return 'done';
  }
  if (!firstDay || !DAY_KEY.test(firstDay) || daysBetween(firstDay, today) < MIN_DAYS_AFTER_FIRST) {
    return 'too_early';
  }
  if (lastDay && DAY_KEY.test(lastDay) && daysBetween(lastDay, today) < MIN_DAYS_BETWEEN) {
    return 'too_early';
  }
  return random < TRIGGER_CHANCE[trigger] ? 'ask' : 'skip';
};

/** The local day of a `list-by-date?date=<toISOString()>` request URL, or null. */
export const listRequestDayKey = (url: string): string | null => {
  const match = /[?&]date=([^&]+)/.exec(url);
  if (!match) {
    return null;
  }
  const date = new Date(decodeURIComponent(match[1]));
  return Number.isNaN(date.getTime()) ? null : localDayKey(date);
};

/** True when a list-by-date response has at least `min` habits and every one is completed. */
export const isAllDoneList = (habits: unknown, min = 2): boolean =>
  Array.isArray(habits) &&
  habits.length >= min &&
  habits.every(h => (h as { isCompleted?: unknown })?.isCompleted === true);

// region Session state (in memory only)

let pendingSince = 0;
let pendingTrigger: ReviewTrigger = 'save';
let currentRoute: string | undefined;
let timer: ReturnType<typeof setTimeout> | null = null;
let paywallThisSession = false;
let askedThisSession = false;
/** Development only: the next eligible save asks for sure (skips the random chance). */
let forceNextAsk = false;

const logDev = (message: string, error?: unknown) => {
  if (__DEV__) {
    console.warn(`[review] ${message}`, error ?? '');
  }
};

const cancelTimer = () => {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
};

/** True while a review may be asked or was asked in this session (used by the widget promo). */
export const isReviewSessionBusy = (): boolean =>
  askedThisSession || timer !== null || (pendingSince > 0 && Date.now() - pendingSince < PENDING_TTL_MS);

let onAsked: ((trigger: ReviewTrigger) => void) | null = null;

/** Lets reviewMoments.ts report each request to analytics (keeps this file free of API code). */
export const setReviewAskedListener = (listener: (trigger: ReviewTrigger) => void) => {
  onAsked = listener;
};

const schedule = (trigger: ReviewTrigger) => {
  cancelTimer();
  timer = setTimeout(() => {
    timer = null;
    askIfAllowed(trigger).catch(e => logDev('check failed', e));
  }, SETTLE_DELAY_MS);
};

/** Call right after a habit was saved, before going back to Today. */
export const queueReviewAfterSave = () => {
  pendingSince = Date.now();
  pendingTrigger = 'save';
};

/** Today's habits just became all complete (reviewMoments.ts). Asks only while on Today. */
export const notifyAllDoneMoment = () => {
  if (askedThisSession || paywallThisSession || currentRoute !== 'Dashboard') {
    return;
  }
  schedule('allDone');
};

const recordFirstDay = async () => {
  const stored = await AsyncStorage.getItem(REVIEW_FIRST_DAY_KEY);
  if (!stored || !DAY_KEY.test(stored)) {
    await AsyncStorage.setItem(REVIEW_FIRST_DAY_KEY, localDayKey(new Date()));
  }
};

const askIfAllowed = async (trigger: ReviewTrigger) => {
  if (askedThisSession || paywallThisSession || currentRoute !== 'Dashboard') {
    return;
  }
  const today = localDayKey(new Date());
  const firstDay = await AsyncStorage.getItem(REVIEW_FIRST_DAY_KEY);
  const count = Number(await AsyncStorage.getItem(REVIEW_COUNT_KEY)) || 0;
  const lastDay = await AsyncStorage.getItem(REVIEW_LAST_DAY_KEY);
  const decision = decideReview({
    today,
    firstDay,
    count,
    lastDay,
    random: forceNextAsk ? 0 : Math.random(),
    trigger,
  });
  if (decision !== 'ask' || currentRoute !== 'Dashboard' || paywallThisSession) {
    return;
  }
  // Count it before asking: the stores never report whether the popup appeared.
  askedThisSession = true;
  forceNextAsk = false;
  await AsyncStorage.setItem(REVIEW_COUNT_KEY, String(count + 1));
  await AsyncStorage.setItem(REVIEW_LAST_DAY_KEY, today);
  await requestInAppReview();
  onAsked?.(trigger);
};

/** Called by App.tsx on every route change. */
export const notifyReviewRouteChange = (routeName: string | undefined) => {
  currentRoute = routeName;
  if (routeName === 'Subscription') {
    paywallThisSession = true;
    cancelTimer();
    return;
  }
  if (routeName !== 'Dashboard') {
    cancelTimer();
    return;
  }
  recordFirstDay().catch(e => logDev('record first day failed', e));
  const fresh = pendingSince > 0 && Date.now() - pendingSince < PENDING_TTL_MS;
  pendingSince = 0;
  if (!fresh || askedThisSession || paywallThisSession) {
    return;
  }
  schedule(pendingTrigger);
};

/** Development only: the next save or "all done" moment asks (Day 1 moved back, counters cleared). */
export const devMakeReviewDue = async () => {
  const past = new Date();
  past.setDate(past.getDate() - MIN_DAYS_AFTER_FIRST);
  await AsyncStorage.setItem(REVIEW_FIRST_DAY_KEY, localDayKey(past));
  await AsyncStorage.removeItem(REVIEW_COUNT_KEY);
  await AsyncStorage.removeItem(REVIEW_LAST_DAY_KEY);
  askedThisSession = false;
  paywallThisSession = false;
  forceNextAsk = true;
};

let devMenuAdded = false;

/** Development only: Dev Menu item to test the review popup on the next habit save. */
export const registerReviewDevMenu = () => {
  if (!__DEV__ || devMenuAdded) {
    return;
  }
  devMenuAdded = true;
  DevSettings.addMenuItem('Review: ask on next save / all done', () => {
    devMakeReviewDue().catch(e => logDev('dev reset failed', e));
  });
};

// endregion
