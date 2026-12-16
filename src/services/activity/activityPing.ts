/**
 * Daily activity ping: POST api/activity/ping { platform, appVersion, today } once per local day per user,
 * when the app becomes active. The last pinged day is kept in AsyncStorage `activity_ping_last`
 * (`<userId>|<yyyy-MM-dd>`), so a new day or another account pings again. A failed ping is not saved and
 * is tried again next time. Never throws, never blocks the UI.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { postApi } from '../commonAPIs';
import { activityPingAPI } from '../apiendpoints';
import { dayKey } from '../stats/statsMath';
import { APP_VERSION } from '../../config/appVersion';

export const ACTIVITY_PING_KEY = 'activity_ping_last';

const send = (body: { platform: string; appVersion: string; today: string }): Promise<boolean> =>
  new Promise(resolve => {
    postApi(
      activityPingAPI,
      body,
      (res: any) => resolve(res?.ok !== false && res?.succeeded !== false),
      () => resolve(false),
    );
  });

let inFlight: Promise<void> | null = null;

const run = async (now: Date): Promise<void> => {
  try {
    const [token, id, last] = await Promise.all([
      AsyncStorage.getItem('Token'),
      AsyncStorage.getItem('id'),
      AsyncStorage.getItem(ACTIVITY_PING_KEY),
    ]);
    if (!token) {
      return;
    }
    const today = dayKey(now);
    const marker = `${id ?? ''}|${today}`;
    if (last === marker) {
      return;
    }
    if (await send({ platform: Platform.OS, appVersion: APP_VERSION, today })) {
      await AsyncStorage.setItem(ACTIVITY_PING_KEY, marker);
    }
  } catch (e) {
    if (__DEV__) {
      console.warn('[ActivityPing] failed', e);
    }
  }
};

/** Pings once per local day; concurrent calls share one request. */
export const pingActivityIfNeeded = (now: Date = new Date()): Promise<void> => {
  if (!inFlight) {
    inFlight = run(now).finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
};
