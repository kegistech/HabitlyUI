/**
 * Shapes of GET api/admin/stats/overview (HabitlyAPI `AdminStatsViewModels.cs`).
 * Every date is a local yyyy-MM-dd for the `tzOffsetMinutes` the app sent.
 */
export type DayKey = string;

export interface AdminStatsSummary {
  totalUsers: number;
  /** Registrations in the range (7 days). */
  registeredInRange: number;
  /** Registrations in the 7 days before the range. */
  registeredPrevRange: number;
  /** One decimal; previous 0 counts as 1. */
  registeredGrowthPercent: number;
  activeToday: number;
  activeYesterday: number;
  /** One decimal. */
  avgDailyActive: number;
  /** Average daily active vs the previous range, one decimal. */
  activeGrowthPercent: number;
  habitsAddedInRange: number;
  trackingEntriesInRange: number;
}

export interface AdminDayCount {
  date: DayKey;
  count: number;
}

export interface AdminPlatformDay {
  date: DayKey;
  ios: number;
  android: number;
  unknown: number;
}

export interface AdminPlatformTotal {
  /** Registrations in the range. */
  registered: number;
  activeToday: number;
}

export interface AdminStatsPlatform {
  registrations: AdminPlatformDay[];
  active: AdminPlatformDay[];
  totals: { ios: AdminPlatformTotal; android: AdminPlatformTotal; unknown: AdminPlatformTotal };
}

export interface AdminHabitsDay {
  date: DayKey;
  habitsAdded: number;
  usersAddedHabit: number;
  trackingEntries: number;
  usersTracked: number;
  habitsTracked: number;
}

export interface AdminStatsOverview {
  from: DayKey;
  to: DayKey;
  days: number;
  summary: AdminStatsSummary;
  registrations: AdminDayCount[];
  activeUsers: AdminDayCount[];
  platform: AdminStatsPlatform;
  habits: AdminHabitsDay[];
}

/** forbidden = 403 (not an admin), offline = no response, server = any other failure. */
export type AdminStatsErrorKind = 'forbidden' | 'offline' | 'server';
