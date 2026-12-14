/**
 * Shapes of the `api/challenges` endpoints (camelCase JSON, dates `yyyy-MM-dd`).
 * The repository returns these as sent; the UI derives labels from them.
 */

/** Local calendar day, `yyyy-MM-dd`. */
export type DayKey = string;

/** 1 Daily, 2 Weekly, 3 Monthly. */
export type ChallengeFrequency = 1 | 2 | 3;

/** 1 Pending, 2 Approved, 3 Rejected, 4 Cancelled. */
export type ChallengeStatus = 1 | 2 | 3 | 4;

export type ChallengePhase = 'upcoming' | 'live' | 'ended';

/** List tabs the API accepts. `pending` and `all` are for admins only. */
export type ChallengeTab = 'live' | 'upcoming' | 'joined' | 'mine' | 'pending' | 'all';

/** Value type of a task: 1 times, 2 minutes (same ids as habits). */
export type TaskValueType = 1 | 2;

export const FREQUENCY = { daily: 1, weekly: 2, monthly: 3 } as const;
export const STATUS = { pending: 1, approved: 2, rejected: 3, cancelled: 4 } as const;
export const VALUE_TYPE = { times: 1, minutes: 2 } as const;

export interface ChallengeListItem {
  id: number;
  name: string;
  startDate: DayKey;
  endDate: DayKey;
  frequency: ChallengeFrequency;
  /** Weekdays of a Daily challenge, 0 = Sunday. Empty for Weekly / Monthly. */
  days: number[];
  status: ChallengeStatus;
  phase: ChallengePhase;
  daysLeft: number;
  daysToStart: number;
  taskCount: number;
  joinedCount: number;
  trackingTodayCount: number;
  isJoined: boolean;
  /** Display name only (never an email). "HabitZest" for admin challenges. */
  createdByName: string;
  isCreatedByAdmin: boolean;
  /** Only for the creator and admins. */
  rejectionReason: string | null;
}

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface ChallengeTask {
  id: number;
  name: string;
  valueOfTask: number;
  valueTypeId: TaskValueType;
}

export interface ChallengeTaskProgress {
  taskId: number;
  /** Sum tracked in the period. */
  tracked: number;
  target: number;
  isDone: boolean;
  /**
   * Value saved for `today` alone (POST /track replaces one date's value).
   * TODO(API): requested from the API; until it is sent, Weekly / Monthly tasks cannot be tracked safely.
   * For Daily challenges the period is one day, so `tracked` is today's value.
   */
  todayValue?: number | null;
}

export interface ChallengeMyProgress {
  isJoined: boolean;
  joinedOn: DayKey;
  currentPeriodTasks: ChallengeTaskProgress[];
  completedPeriods: number;
  eligiblePeriods: number;
  completionRate: number;
  currentStreak: number;
  rank: number | null;
  isRanked: boolean;
  periodsToQualify: number;
}

export interface ChallengeDetail extends ChallengeListItem {
  description: string | null;
  tasks: ChallengeTask[];
  /** Null when today is outside the challenge or a rest day (Daily). */
  currentPeriod: { start: DayKey; end: DayKey; label: string } | null;
  /** Null when the caller has not joined. */
  myProgress: ChallengeMyProgress | null;
}

export interface ChallengeTaskInput {
  name: string;
  valueOfTask: number;
  valueTypeId: TaskValueType;
}

export interface ChallengeInput {
  name: string;
  description: string;
  startDate: DayKey;
  endDate: DayKey;
  frequency: ChallengeFrequency;
  days: number[];
  tasks: ChallengeTaskInput[];
}

export interface ChallengeSaved {
  id: number;
  status: ChallengeStatus;
  /** `CHALLENGE_CREATED` or `CHALLENGE_SUBMITTED_FOR_APPROVAL` on create, null on edit. */
  message: string | null;
}

export interface ChallengeStatusResult {
  id: number;
  status: ChallengeStatus;
}

export interface JoinResult {
  joined: boolean;
  joinedOn: DayKey | null;
  joinedCount: number;
}

export interface TrackResult {
  taskId: number;
  date: DayKey;
  tracked: number;
  target: number;
  isDone: boolean;
  periodComplete: boolean;
  completedPeriods: number;
  currentStreak: number;
  /** TODO(API): see ChallengeTaskProgress.todayValue. */
  todayValue?: number | null;
}

export interface PeriodProgress {
  start: DayKey;
  end: DayKey;
  isEligible: boolean;
  isBonus: boolean;
  isComplete: boolean;
  isOpen: boolean;
  tasks: ChallengeTaskProgress[];
}

export interface LeaderboardEntry {
  rank: number;
  userId: number;
  displayName: string;
  avatarUrl: string | null;
  completionRate: number;
  completedPeriods: number;
  currentStreak: number;
  isMe: boolean;
}

export interface Leaderboard {
  top: LeaderboardEntry[];
  me: {
    rank: number | null;
    completionRate: number;
    completedPeriods: number;
    isRanked: boolean;
    periodsToQualify: number;
  } | null;
  rankedCount: number;
  unrankedCount: number;
}

export interface Participant {
  userId: number;
  displayName: string;
  joinedOn: DayKey;
  isActive: boolean;
  completedPeriods: number;
  completionRate: number;
  lastTrackedOn: DayKey | null;
}

export interface ChallengeStats {
  joinedCount: number;
  activeTodayCount: number;
  activeThisPeriodCount: number;
  averageCompletionRate: number;
  completedAllCount: number;
  /** Last days of the challenge up to today, oldest first. */
  dailyTrend: { date: DayKey; trackers: number; completers: number }[];
  taskStats: { taskId: number; name: string; completionRate: number }[];
  /** Admins only. */
  admin: {
    leftCount: number;
    dropOffRate: number;
    newJoinsLast7Days: number;
    pendingApprovalCount: number;
  } | null;
}
