/**
 * adminStatsRepository: API calls only, for the admin growth screen.
 * Always sends `today` (local yyyy-MM-dd) and `tzOffsetMinutes` (minutes ahead of UTC, 330 for India).
 * The API answers with the overview object itself (no `{ succeeded, data }` wrapper); errors use the
 * usual envelope with a `messageKey` (FORBIDDEN, INVALID_RANGE, INVALID_TZ_OFFSET, INVALID_TODAY).
 */
import { getApi } from '../commonAPIs';
import { adminStatsOverviewAPI } from '../apiendpoints';
import { dayKey } from '../stats/statsMath';
import type { AdminStatsErrorKind, AdminStatsOverview } from './types';

/** Days shown on the screen (the API allows 1..30, default 7). */
export const ADMIN_STATS_DAYS = 7;
/** The API accepts UTC-14..UTC+14. */
const MAX_TZ_OFFSET = 840;

export class AdminStatsError extends Error {
  constructor(public kind: AdminStatsErrorKind, public status?: number, public messageKey?: string) {
    super(messageKey || kind);
    this.name = 'AdminStatsError';
  }
}

/** Minutes ahead of UTC for this phone, right now (getTimezoneOffset is minutes behind). */
export const tzOffsetMinutes = (now: Date = new Date()): number =>
  Math.max(-MAX_TZ_OFFSET, Math.min(MAX_TZ_OFFSET, -now.getTimezoneOffset()));

export const toAdminStatsError = (err: any): AdminStatsError => {
  if (err instanceof AdminStatsError) {
    return err;
  }
  const status: number | undefined = err?.response?.status;
  if (status === undefined) {
    return new AdminStatsError('offline');
  }
  const key: string | undefined = err?.response?.data?.messageKey || err?.response?.data?.message;
  return new AdminStatsError(status === 403 ? 'forbidden' : 'server', status, key);
};

const isOverview = (v: any): v is AdminStatsOverview =>
  Boolean(v && v.summary && Array.isArray(v.registrations) && Array.isArray(v.activeUsers) && v.platform && Array.isArray(v.habits));

/** GET admin/stats/overview?days&today&tzOffsetMinutes */
export const getAdminStatsOverview = (days: number = ADMIN_STATS_DAYS, now: Date = new Date()): Promise<AdminStatsOverview> =>
  new Promise((resolve, reject) => {
    getApi(
      adminStatsOverviewAPI,
      (res: any) => {
        // Also accept the usual envelope, in case the API wraps it later.
        const value = isOverview(res) ? res : res?.data;
        if (isOverview(value)) {
          resolve(value);
        } else {
          reject(new AdminStatsError(res?.status === 403 ? 'forbidden' : 'server', res?.status, res?.messageKey));
        }
      },
      (err: unknown) => reject(toAdminStatsError(err)),
      { days, today: dayKey(now), tzOffsetMinutes: tzOffsetMinutes(now) },
    );
  });
