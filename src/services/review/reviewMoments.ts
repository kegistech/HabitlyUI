/**
 * Finds the "all done" moment for the store rating prompt and reports rating requests to
 * analytics, without touching the Today screen:
 *  - watches the existing `Habit/list-by-date` responses (read-only, through
 *    `addApiResponseListener`); Today reloads that list after every tick;
 *  - when today's list (at least 2 habits) goes from "not all done" to "all done" in this
 *    session, calls notifyAllDoneMoment(). Opening the app on an already-complete day never
 *    counts, because the "not done" state must have been seen first;
 *  - each request is sent as `ReviewPromptRequested_<trigger>` through trackUserActivity.
 */
import { addApiResponseListener } from '../commonAPIs';
import { habitsByDateAPI } from '../apiendpoints';
import { trackUserActivity } from '../trackingService';
import { localDayKey } from '../widgets/widgetSnapshot';
import {
  isAllDoneList,
  listRequestDayKey,
  notifyAllDoneMoment,
  setReviewAskedListener,
} from './reviewPrompt';

let started = false;
/** Today's day key and whether its list was last seen complete. */
let seenDay: string | null = null;
let seenAllDone: boolean | null = null;

export const startReviewMoments = () => {
  if (started) {
    return;
  }
  started = true;

  setReviewAskedListener(trigger => {
    trackUserActivity(`ReviewPromptRequested_${trigger}`);
  });

  addApiResponseListener(
    ({ method, url, data }: { method: string; url: string; data: any }) => {
      if (method !== 'get' || !url.includes(habitsByDateAPI) || data?.succeeded !== true) {
        return;
      }
      const day = listRequestDayKey(url);
      const today = localDayKey(new Date());
      if (day !== today || !Array.isArray(data?.data)) {
        return;
      }
      const allDone = isAllDoneList(data.data);
      if (seenDay !== today) {
        seenDay = today;
        seenAllDone = null;
      }
      const wasNotDone = seenAllDone === false;
      seenAllDone = allDone;
      if (allDone && wasNotDone) {
        notifyAllDoneMoment();
      }
    },
  );
};
