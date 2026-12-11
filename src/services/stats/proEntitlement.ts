/**
 * Live RevenueCat 'Habitly Pro' entitlement for the Stats screens (read-only).
 * SubscriptionContext reads the entitlement only when the profile loads; this listens to
 * RevenueCat's own customer-info updates (the same source), so a purchase or restore unlocks
 * Stats at once and an expired entitlement locks it again, without a restart.
 * No purchase logic here, and SubscriptionContext is not changed.
 */
import Purchases from 'react-native-purchases';
import type { CustomerInfo } from 'react-native-purchases';

import { ENTITLEMENT_ID } from '../../constants/revenuecat';
import { notifyStatsEntitlement } from './statsPaywall';

type Listener = (isPro: boolean) => void;

let live: boolean | null = null;
let started = false;
const listeners = new Set<Listener>();

const onCustomerInfo = (info: CustomerInfo) => {
  const isPro = typeof info?.entitlements?.active?.[ENTITLEMENT_ID] !== 'undefined';
  if (isPro === live) {
    return;
  }
  live = isPro;
  notifyStatsEntitlement(isPro);
  listeners.forEach(l => l(isPro));
};

const start = () => {
  if (started) {
    return;
  }
  started = true;
  try {
    Purchases.addCustomerInfoUpdateListener(onCustomerInfo);
  } catch (e) {
    started = false;
    if (__DEV__) {
      console.warn('[stats] could not listen to RevenueCat updates', e);
    }
  }
};

/** Last entitlement value RevenueCat pushed, or null before the first update. */
export const getLiveProEntitlement = (): boolean | null => live;

/** Calls `listener` whenever the entitlement changes. Returns the unsubscribe function. */
export const subscribeProEntitlement = (listener: Listener): (() => void) => {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
