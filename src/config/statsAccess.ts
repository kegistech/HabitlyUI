/**
 * Stats Pro access allowlist.
 * TODO(API): temporary. The server will return the access flag; until then these user IDs
 * get the Pro stats without a subscription (same IDs as the Today habit limit and widgets).
 */
export const STATS_ALLOWLIST_USER_IDS: readonly number[] = [1, 5];

export const isStatsAllowlisted = (id: unknown): boolean =>
  id !== null && id !== undefined && id !== '' && STATS_ALLOWLIST_USER_IDS.includes(Number(id));

/**
 * Challenges: admins are hard-coded by user id, the same list as the API (`ChallengeAdmins.UserIds`).
 * Admins approve or reject challenges, see the Pending and All tabs, participants and admin stats.
 */
export const CHALLENGE_ADMIN_USER_IDS: readonly number[] = [5];

export const isChallengeAdmin = (id: unknown): boolean =>
  id !== null && id !== undefined && id !== '' && CHALLENGE_ADMIN_USER_IDS.includes(Number(id));

/**
 * When true, a user who is not Pro (and not an admin) sees the paywall before the Create challenge form.
 * Viewing and joining are always free.
 */
export const CHALLENGE_CREATE_REQUIRES_PRO = false;

/**
 * Admin Stats (growth analytics): user ids that see the "Admin Stats" row on Profile.
 * Same list as the API (`AdminStatsAccess.UserIds`), which enforces it with 403; this only hides the entry.
 */
export const ADMIN_STATS_USER_IDS: readonly number[] = [5];

export const isAdminStatsUser = (id: unknown): boolean =>
  id !== null && id !== undefined && id !== '' && ADMIN_STATS_USER_IDS.includes(Number(id));
