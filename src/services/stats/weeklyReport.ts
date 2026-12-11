/**
 * Weekly report notification (Pro): a push sent by the server every Sunday evening that opens the
 * Stats tab (`habitly://stats`). The app only tells the server whether to send it
 * (`PUT Stats/weekly-report-settings`) and shows it when it arrives while the app is open.
 * - AsyncStorage `weekly_report_enabled`: 'false' = off; missing = on (default on).
 * - Sent to the server: enabled = Pro AND the toggle, plus the phone's time zone; at every app
 *   start (WeeklyReportHost) and when the toggle or Pro access changes.
 * - Older builds scheduled a local notification (`weekly_report`); it is cancelled here.
 */
import notifee, { EventType } from '@notifee/react-native';
import type { Event, Notification } from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import i18n from '../../localization/i18n';
import { getAuthToken, putApi } from '../commonAPIs';
import { statsWeeklyReportSettingsAPI } from '../apiendpoints';
import { openAppLink } from '../deepLinks';

export const WEEKLY_REPORT_KEY = 'weekly_report_enabled';
export const WEEKLY_REPORT_ID = 'weekly_report';

export const isWeeklyReportEnabled = async (): Promise<boolean> => {
  try {
    return (await AsyncStorage.getItem(WEEKLY_REPORT_KEY)) !== 'false';
  } catch {
    return true;
  }
};

const deviceTimeZone = (): string | null => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
};

const sendSettings = (enabled: boolean): Promise<void> =>
  new Promise((resolve, reject) => {
    putApi(
      statsWeeklyReportSettingsAPI,
      { enabled, timeZoneId: deviceTimeZone() },
      () => resolve(),
      (error: unknown) => reject(error),
    );
  });

/** Cancels the old local notification and sends the setting to the server. Never throws. */
export const syncWeeklyReport = async (isPro: boolean): Promise<void> => {
  try {
    await notifee.cancelTriggerNotification(WEEKLY_REPORT_ID);
  } catch (e) {
    if (__DEV__) {
      console.warn('[WeeklyReport] cancel failed', e);
    }
  }
  try {
    if (!(await getAuthToken())) {
      return; // signed out: sent at the next start
    }
    await sendSettings(isPro && (await isWeeklyReportEnabled()));
  } catch (e) {
    if (__DEV__) {
      console.warn('[WeeklyReport] sync failed', e);
    }
  }
};

/**
 * Title and body of the server's weekly report push in the app language (used while the app is
 * open; otherwise the system shows the text the server sent). Null for other pushes.
 */
export const weeklyReportPushText = (data?: { [key: string]: unknown }): { title: string; body: string } | null => {
  if (data?.type !== 'weekly_report' || typeof data.titleKey !== 'string' || typeof data.bodyKey !== 'string') {
    return null;
  }
  if (!i18n.exists(data.titleKey) || !i18n.exists(data.bodyKey)) {
    return null;
  }
  let args: Record<string, unknown> = {};
  try {
    args = JSON.parse(String(data.args ?? '{}')) ?? {};
  } catch {
    // keep the text without numbers
  }
  return { title: String(i18n.t(data.titleKey)), body: String(i18n.t(data.bodyKey, args)) };
};

export const setWeeklyReportEnabled = async (enabled: boolean, isPro: boolean): Promise<void> => {
  await AsyncStorage.setItem(WEEKLY_REPORT_KEY, enabled ? 'true' : 'false');
  await syncWeeklyReport(isPro);
};

/** Opens the link carried by a pressed notification (weekly report). */
export const openNotificationLink = (notification?: Pick<Notification, 'data'>) => {
  const link = notification?.data?.link;
  if (typeof link === 'string' && link.startsWith('habitly://')) {
    openAppLink(link);
  }
};

/** Notifee event handler (foreground and background): only presses with a link do anything. */
export const handleNotifeeEvent = async ({ type, detail }: Event) => {
  if (type === EventType.PRESS) {
    openNotificationLink(detail.notification);
  }
};

/** Cold start from a notification tap. Call once, after deep links have started. */
export const openInitialNotificationLink = async () => {
  try {
    const initial = await notifee.getInitialNotification();
    openNotificationLink(initial?.notification);
  } catch {
    // ignore
  }
};
