import { useEffect, useState } from 'react';

import { useSubscription } from '../context/SubscriptionContext';
import { accountFirstDay, getFirstDay } from '../services/stats/statsRepository';
import type { DayKey } from '../services/stats/types';

/** First day of the account, from `Stats/badges`; the profile's `createdOn` until it answers or when offline. */
export const useStatsFirstDay = (): DayKey | null => {
  const subscription = useSubscription();
  const createdOn = subscription?.userData?.createdOn;
  const [firstDay, setFirstDay] = useState<DayKey | null>(null);
  useEffect(() => {
    let active = true;
    getFirstDay()
      .then(day => {
        if (active && day) {
          setFirstDay(day);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [createdOn]);
  return firstDay ?? accountFirstDay(createdOn);
};
