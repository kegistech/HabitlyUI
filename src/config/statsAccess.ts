/**
 * Stats Pro access allowlist.
 * TODO(API): temporary. The server will return the access flag; until then these user IDs
 * get the Pro stats without a subscription (same IDs as the Today habit limit and widgets).
 */
export const STATS_ALLOWLIST_USER_IDS: readonly number[] = [1, 5];

export const isStatsAllowlisted = (id: unknown): boolean =>
  id !== null && id !== undefined && id !== '' && STATS_ALLOWLIST_USER_IDS.includes(Number(id));
