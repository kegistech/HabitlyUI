import { useEffect } from 'react';
import { AppState } from 'react-native';
import type { NavigationContainerRefWithCurrent, ParamListBase } from '@react-navigation/native';

import { pingActivityIfNeeded } from '../services/activity/activityPing';

/**
 * App-level: sends the daily activity ping on start, whenever the app becomes active, and on route
 * changes (so a user who just signed in is counted without reopening the app). The ping itself
 * runs at most once per local day; everything here is fire-and-forget.
 */
export const useActivityPing = (navigationRef?: NavigationContainerRefWithCurrent<ParamListBase>) => {
  useEffect(() => {
    pingActivityIfNeeded();
    const appState = AppState.addEventListener('change', state => {
      if (state === 'active') {
        pingActivityIfNeeded();
      }
    });
    const unsubscribe = navigationRef?.addListener('state', () => {
      pingActivityIfNeeded();
    });
    return () => {
      appState.remove();
      unsubscribe?.();
    };
  }, [navigationRef]);
};
