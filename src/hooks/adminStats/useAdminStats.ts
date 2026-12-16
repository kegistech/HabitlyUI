import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useResource } from '../challenges/useResource';
import { ADMIN_STATS_DAYS, getAdminStatsOverview, toAdminStatsError } from '../../services/adminStats/adminStatsRepository';
import type { AdminStatsErrorKind, AdminStatsOverview } from '../../services/adminStats/types';
import { isAdminStatsUser } from '../../config/statsAccess';

export interface AdminStatsState {
  data: AdminStatsOverview | null;
  /** null while there is no error. */
  errorKind: AdminStatsErrorKind | null;
  loading: boolean;
  refreshing: boolean;
  /** `pull` shows the pull-to-refresh spinner instead of the skeleton. */
  reload: (pull?: boolean) => Promise<void>;
}

/** Last 7 days of growth numbers. Keeps the old data on screen while a refresh fails. */
export const useAdminStats = (days: number = ADMIN_STATS_DAYS): AdminStatsState => {
  const res = useResource(() => getAdminStatsOverview(days), [days]);
  return {
    data: res.data,
    errorKind: res.error ? toAdminStatsError(res.error).kind : null,
    loading: res.loading,
    refreshing: res.refreshing,
    reload: res.reload,
  };
};

/** Whether the signed-in user may see the Admin Stats entry (stored `id` in ADMIN_STATS_USER_IDS). */
export const useIsAdminStatsUser = (): boolean => {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('id')
      .then(id => active && setAllowed(isAdminStatsUser(id)))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  return allowed;
};
