/**
 * Pro access for the Stats screens: the existing Pro status (SubscriptionContext,
 * `userData.isProUser`, which includes the RevenueCat 'Habitly Pro' entitlement) OR the
 * temporary allowlist in config/statsAccess.ts. Read-only: no purchase logic here.
 * RevenueCat customer-info updates (services/stats/proEntitlement.ts) override the value read at
 * profile load, so a purchase or restore unlocks at once and an expiry locks again.
 */
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useSubscription } from '../context/SubscriptionContext';
import { isStatsAllowlisted } from '../config/statsAccess';
import { getLiveProEntitlement, subscribeProEntitlement } from '../services/stats/proEntitlement';

export interface StatsAccess {
  isPro: boolean;
  /** True until the profile and the stored user id have been read. */
  loading: boolean;
}

export const useStatsAccess = (): StatsAccess => {
  const subscription = useSubscription();
  const [allowlisted, setAllowlisted] = useState<boolean | null>(null);
  const [liveEntitlement, setLiveEntitlement] = useState<boolean | null>(getLiveProEntitlement());

  useEffect(() => {
    setLiveEntitlement(getLiveProEntitlement());
    return subscribeProEntitlement(setLiveEntitlement);
  }, []);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('id')
      .then(id => active && setAllowlisted(isStatsAllowlisted(id)))
      .catch(() => active && setAllowlisted(false));
    return () => {
      active = false;
    };
  }, []);

  const entitled = liveEntitlement ?? Boolean(subscription?.userData?.isProUser);
  const isPro = entitled || allowlisted === true;
  return { isPro, loading: allowlisted === null || (Boolean(subscription?.loading) && !isPro) };
};
