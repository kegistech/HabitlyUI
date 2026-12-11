/**
 * Keeps the widget snapshot up to date, without touching the Today screen.
 *
 * Refreshes when:
 *  - the app starts, or comes back to the foreground
 *  - a habit is added, edited, archived (deleted), completed or undone: any successful
 *    POST/PUT to `Habit`, `Habit/track` or `Habit/archive/{id}` (seen through
 *    `addApiResponseListener`, so the screens themselves are unchanged)
 *  - the RevenueCat customer info changes (purchase, restore, expiry)
 *  - the user signs in; the snapshot is cleared when the user signs out
 *  - local midnight passes or the time zone changes while the app is open
 *
 * Data comes from the same endpoints and date format the Today and Stats screens use
 * (`list-by-date?date=<toISOString()>`, `stats?month=&year=`); no streak or progress maths
 * is repeated here. If a request fails, the previous snapshot is kept: the native widgets
 * treat a snapshot from another day (or another UTC offset) as out of date by themselves.
 */
import { AppState, AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Purchases from 'react-native-purchases';

import { addApiResponseListener, getApi } from '../commonAPIs';
import { habitsByDateAPI, habitStatsAPI } from '../apiendpoints';
import { ENTITLEMENT_ID } from '../../constants/revenuecat';
import { readWidgetExemptUser } from './widgetAccess';
import {
  clearWidgetSnapshot,
  isWidgetBridgeAvailable,
  writeWidgetSnapshot,
} from './widgetBridge';
import {
  ApiHabit,
  ApiMonthStats,
  buildSnapshot,
  localDayKey,
  monthsForWeek,
  WidgetSnapshot,
  withProStatus,
} from './widgetSnapshot';

/** Wait this long after a habit change, so several quick taps cause one refresh. */
const HABIT_CHANGE_DELAY_MS = 800;
/** Ignore repeated foreground events closer together than this (unless the day changed). */
const FOREGROUND_THROTTLE_MS = 15000;
/** Screens shown only when nobody is signed in. */
const SIGNED_OUT_ROUTES = new Set([
  'Auth',
  'Login',
  'SignUp',
  'ForgotPassword',
]);
/** Successful writes to these endpoints change today's habits. */
const HABIT_WRITE_URL = /^\/?Habit(\/(track|archive)(\/[^/?]*)?)?(\?.*)?$/i;

let started = false;
let refreshTimer: ReturnType<typeof setTimeout> | null = null;
let midnightTimer: ReturnType<typeof setTimeout> | null = null;
let generation = 0;
let lastSnapshot: WidgetSnapshot | null = null;
let lastKnownPro: boolean | null = null;
/** Signed-in user is exempt from Pro for widgets (user IDs 1 and 5, see widgetAccess.ts). */
let exemptUser = false;
let lastRefreshAt = 0;
let lastDayKey = '';
let lastOffset = 0;
let lastRoute: string | undefined;

const logDev = (message: string, error?: unknown) => {
  if (__DEV__) {
    console.warn(`[widgets] ${message}`, error ?? '');
  }
};

const isProFromInfo = (info: any): boolean =>
  typeof info?.entitlements?.active?.[ENTITLEMENT_ID] !== 'undefined';

/** Pro status from RevenueCat, read-only (same check as SubscriptionContext). `null` if unknown. */
const readPro = async (): Promise<boolean | null> => {
  try {
    const info = await Purchases.getCustomerInfo();
    return isProFromInfo(info);
  } catch (e) {
    logDev('could not read Pro status', e);
    return lastKnownPro;
  }
};

const fetchHabits = (requestDate: Date): Promise<ApiHabit[] | null> =>
  new Promise(resolve => {
    const endpoint = `${habitsByDateAPI}?date=${encodeURIComponent(
      requestDate.toISOString(),
    )}`;
    getApi(
      endpoint,
      (res: any) =>
        resolve(
          res?.succeeded ? (Array.isArray(res.data) ? res.data : []) : null,
        ),
      () => resolve(null),
    );
  });

const fetchMonthStats = (
  year: number,
  month: number,
): Promise<ApiMonthStats | null> =>
  new Promise(resolve => {
    getApi(
      `${habitStatsAPI}?month=${month}&year=${year}`,
      (res: any) =>
        resolve(
          res?.succeeded && res.data ? { ...res.data, month, year } : null,
        ),
      () => resolve(null),
    );
  });

const save = async (snapshot: WidgetSnapshot) => {
  if (await writeWidgetSnapshot(snapshot)) {
    lastSnapshot = snapshot;
  }
};

const clear = async () => {
  lastSnapshot = null;
  await clearWidgetSnapshot();
};

const refresh = async () => {
  const run = ++generation;
  lastRefreshAt = Date.now();

  const token = await AsyncStorage.getItem('Token');
  if (!token) {
    await clear();
    return;
  }

  const requestDate = new Date();
  lastDayKey = localDayKey(requestDate);
  lastOffset = requestDate.getTimezoneOffset();

  exemptUser = await readWidgetExemptUser();
  const entitled = await readPro();
  // Widget access: Pro entitlement, or one of the exempt accounts (user IDs 1 and 5).
  const isPro = exemptUser || entitled;
  if (isPro === null || run !== generation) {
    return;
  }
  lastKnownPro = isPro;

  if (!isPro) {
    // Locked widget: no habit requests needed and no habit data shared.
    await save(buildSnapshot({ requestDate, isPro, habits: [], stats: [] }));
    return;
  }

  const habits = await fetchHabits(requestDate);
  if (habits === null) {
    // Keep the old data; only carry over a Pro change so a lock/unlock is never missed.
    if (lastSnapshot && lastSnapshot.isPro !== isPro && run === generation) {
      await save(withProStatus(lastSnapshot, isPro));
    }
    return;
  }

  const stats = (
    await Promise.all(
      monthsForWeek(requestDate).map(m => fetchMonthStats(m.year, m.month)),
    )
  ).filter((s): s is ApiMonthStats => s !== null);

  if (run !== generation) {
    return; // a newer refresh has started
  }
  if (localDayKey(new Date()) !== localDayKey(requestDate)) {
    scheduleRefresh(0); // midnight passed while loading: these numbers belong to yesterday
    return;
  }

  await save(buildSnapshot({ requestDate, isPro, habits, stats }));
};

const scheduleRefresh = (delayMs: number) => {
  if (refreshTimer) {
    clearTimeout(refreshTimer);
  }
  refreshTimer = setTimeout(() => {
    refreshTimer = null;
    refresh().catch(e => logDev('refresh failed', e));
  }, delayMs);
};

/** Refresh just after the next local midnight while the app is open. */
const scheduleMidnight = () => {
  if (midnightTimer) {
    clearTimeout(midnightTimer);
  }
  const now = new Date();
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    2,
  );
  const delay = Math.min(
    Math.max(nextMidnight.getTime() - now.getTime(), 1000),
    24 * 60 * 60 * 1000,
  );
  midnightTimer = setTimeout(() => {
    scheduleRefresh(0);
    scheduleMidnight();
  }, delay);
};

const dayOrZoneChanged = () => {
  const now = new Date();
  return (
    localDayKey(now) !== lastDayKey || now.getTimezoneOffset() !== lastOffset
  );
};

const onAppStateChange = (state: AppStateStatus) => {
  if (state !== 'active') {
    return;
  }
  scheduleMidnight(); // timers may have been paused or the time zone changed
  if (
    dayOrZoneChanged() ||
    Date.now() - lastRefreshAt > FOREGROUND_THROTTLE_MS
  ) {
    scheduleRefresh(0);
  }
};

/**
 * Starts widget syncing once. Call after RevenueCat is configured.
 * Does nothing (and makes no extra API calls) while the native widget module is not installed.
 */
export const startWidgetSync = () => {
  if (started) {
    return;
  }
  if (!isWidgetBridgeAvailable()) {
    logDev('native widget bridge not installed; widget sync is off');
    return;
  }
  started = true;

  addApiResponseListener(
    ({ method, url, data }: { method: string; url: string; data: any }) => {
      if (
        method === 'get' ||
        !HABIT_WRITE_URL.test(url) ||
        data?.succeeded === false
      ) {
        return;
      }
      scheduleRefresh(HABIT_CHANGE_DELAY_MS);
    },
  );

  try {
    Purchases.addCustomerInfoUpdateListener(info => {
      const isPro = exemptUser || isProFromInfo(info);
      if (isPro !== lastKnownPro) {
        scheduleRefresh(0);
      }
    });
  } catch (e) {
    logDev('could not listen for Pro changes', e);
  }

  AppState.addEventListener('change', onAppStateChange);
  scheduleMidnight();
  scheduleRefresh(0);
};

/** Call on every screen change: clears widgets on sign-out, refreshes right after sign-in. */
export const notifyWidgetRouteChange = (routeName?: string) => {
  if (!started || !routeName || routeName === lastRoute) {
    return;
  }
  const wasSignedOut =
    lastRoute !== undefined && SIGNED_OUT_ROUTES.has(lastRoute);
  lastRoute = routeName;

  if (SIGNED_OUT_ROUTES.has(routeName)) {
    generation++; // cancel any refresh still running for the old user
    lastKnownPro = null;
    exemptUser = false;
    clear().catch(e => logDev('clear failed', e));
  } else if (wasSignedOut) {
    scheduleRefresh(0);
  }
};

/**
 * Refreshes the widgets right away (for example when the widget screen opens, or after Pro status
 * changes). Reads the Pro status again, so a purchase, restore or expiry is reflected at once.
 */
export const refreshWidgetsNow = () => {
  if (started) {
    scheduleRefresh(0);
  }
};
