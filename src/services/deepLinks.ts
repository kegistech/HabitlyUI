/**
 * Widget deep links: `habitly://today` (Today screen) and `habitly://subscription` (paywall).
 * Also `habitly://stats` (Stats tab), opened by the weekly report notification.
 *
 * Links are handled by hand instead of React Navigation's automatic `linking`, so the normal
 * start-up flow is never skipped: a link waits until Splash has finished its login check, and is
 * dropped if nobody is signed in. Navigation uses the same calls as the existing UI
 * (`navigate('Dashboard')` like the tab bar, `navigate('Subscription')` like "TRY PRO").
 */
import { Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

type LinkTarget = 'Dashboard' | 'Subscription' | 'Stats';

interface NavRef {
  isReady(): boolean;
  getCurrentRoute(): { name: string } | undefined;
  navigate(...args: any[]): void;
}

const TARGETS: Record<string, LinkTarget> = {
  today: 'Dashboard',
  subscription: 'Subscription',
  stats: 'Stats',
};
/** Screens shown only when nobody is signed in. */
const SIGNED_OUT_ROUTES = new Set(['Auth', 'Login', 'SignUp', 'ForgotPassword']);

let navRef: NavRef | null = null;
let pending: LinkTarget | null = null;
let started = false;

/** `habitly://today` -> 'Dashboard', `habitly://subscription` -> 'Subscription'; anything else -> null. */
export const parseWidgetLink = (url?: string | null): LinkTarget | null => {
  const match = /^habitly:\/\/([a-z-]+)/i.exec((url ?? '').trim());
  return match ? TARGETS[match[1].toLowerCase()] ?? null : null;
};

const tryOpenPending = async () => {
  if (!pending || !navRef?.isReady()) {
    return;
  }
  const current = navRef.getCurrentRoute()?.name;
  if (!current || current === 'Splash') {
    return; // wait for Splash's login check; we are called again on the next screen change
  }
  if (SIGNED_OUT_ROUTES.has(current) || !(await AsyncStorage.getItem('Token'))) {
    pending = null; // not signed in: keep the normal sign-in flow
    return;
  }
  const target = pending;
  pending = null;
  if (target && current !== target) {
    navRef.navigate(target);
  }
};

const handleUrl = (url?: string | null) => {
  const target = parseWidgetLink(url);
  if (target) {
    pending = target;
    tryOpenPending().catch(() => {});
  }
};

/** Opens a `habitly://` link from inside the app (e.g. a notification tap); waits for sign-in like widget links. */
export const openAppLink = (url?: string | null) => handleUrl(url);

/** Starts listening for widget links (cold start and while running). Call once. */
export const startDeepLinks = (ref: NavRef) => {
  if (started) {
    return;
  }
  started = true;
  navRef = ref;
  Linking.getInitialURL()
    .then(handleUrl)
    .catch(() => {});
  Linking.addEventListener('url', ({ url }) => handleUrl(url));
};

/** Call on every screen change so a waiting link opens once Splash is done. */
export const notifyDeepLinkRouteChange = () => {
  tryOpenPending().catch(() => {});
};
