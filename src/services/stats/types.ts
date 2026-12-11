/**
 * Shapes used by the Stats screens. statsRepository fills them; the UI only renders them.
 * Every value that is not from the API says so through `DataSource` (see STATS_UI_HANDOFF.md).
 */

/** Where a number comes from. `mock` values are shown with a "Preview data" chip. */
export type DataSource = 'api' | 'computed' | 'mock';

export type Period = 'week' | 'month' | 'year' | 'all';

/** Local calendar day, `YYYY-MM-DD`. */
export type DayKey = string;

/** One day of the account-wide calendar. */
export interface DayStat {
  date: DayKey;
  scheduled: number;
  completed: number;
  /** 0 none, 1 some, 2 all scheduled habits complete (as returned by the API). */
  status: 0 | 1 | 2;
}

/** One month of `Stats/calendar`. */
export interface MonthStats {
  month: number; // 1-12
  year: number;
  /** Up to today. */
  days: DayStat[];
  vacationDays: DayKey[];
}

/** A period on screen. `start` / `end` are inclusive local days. */
export interface PeriodRange {
  period: Period;
  /** 0 = current week / month / year; -1 = the one before. Always 0 for `all`. */
  offset: number;
  start: DayKey;
  end: DayKey;
}

export interface PeriodMetrics {
  perfectDays: number;
  totalCompleted: number;
  /** Whole percent, 0-100. */
  completionRate: number;
  /** Completed habits per day that had at least one habit scheduled (one decimal on screen). */
  dailyAverage: number;
  source: DataSource;
}

export interface ChartBar {
  /** Day key (week / month) or `YYYY-MM` (year / all). */
  key: string;
  completed: number;
  scheduled: number;
}

export interface PeriodStats {
  range: PeriodRange;
  /** Days of the range, today and earlier filled; later days have scheduled = 0. */
  days: DayStat[];
  metrics: PeriodMetrics;
  chart: ChartBar[];
  /** True when nothing was scheduled in the whole range. */
  isEmpty: boolean;
}

export interface StreakInfo {
  current: number;
  longest: number;
  /** Days still needed to beat the record (longest - current + 1); 0 while holding the record. */
  daysToBeatRecord: number;
  /** current >= longest and current > 0. */
  isRecord: boolean;
  source: DataSource;
}

export type MotivationState =
  | 'allDoneToday'
  | 'newRecord'
  | 'nearRecord'
  | 'milestone'
  | 'comeback'
  | 'newUser'
  | 'default';

export interface Motivation {
  state: MotivationState;
  /** Days for newRecord / nearRecord / milestone. */
  days?: number;
}

export type BadgeKind = 'streak' | 'perfectDays' | 'completions';

export interface Badge {
  id: string;
  kind: BadgeKind;
  threshold: number;
  earned: boolean;
  /** Current value of the measure (longest streak, perfect days or completions, all time). */
  value: number;
}

export interface BadgesState {
  earned: Badge[];
  /** Closest unearned badge (smallest remaining share), or null when all are earned. */
  next: Badge | null;
  source: DataSource;
}

/** All-time totals (sum of every month since the account started). */
export interface LifetimeTotals {
  perfectDays: number;
  completions: number;
  /** Days with at least one habit scheduled, up to today. */
  daysTracked: number;
  source: DataSource;
}

export type LegendStatus = 'complete' | 'partial' | 'missed' | 'vacation' | 'none' | 'future';

/** A habit as listed by `Habit/upcoming`. */
export interface HabitRef {
  id: number;
  name: string;
  color: string;
  valueTypeName: string;
  /** Measured in minutes (value type "Time in minutes"). */
  isTimeBased: boolean;
}

/** One habit's habits-by-date row, for the day sheet. */
export interface DayHabit {
  id: number;
  name: string;
  color: string;
  completedValue: number;
  targetValue: number;
  valueTypeName: string;
  isCompleted: boolean;
}

/** One habit on one day (from `Habit/stats?habitId=`). */
export interface HabitDay {
  date: DayKey;
  scheduled: boolean;
  /** 0-1. Done = 1, partial = 0.5 (the API gives a status, not the value). */
  progress: number;
  done: boolean;
}

export interface HabitSeries {
  habit: HabitRef;
  days: HabitDay[];
  currentStreak: number;
  longestStreak: number;
}

export type TrendDirection = 'up' | 'down' | 'flat';

export interface HabitStrength {
  habit: HabitRef;
  /** 0-100. */
  score: number;
  /** Score now minus score 7 days ago. */
  change7d: number;
  trend: TrendDirection;
}

export interface StrengthSummary {
  /** Average of the habits' scores, 0-100. */
  overall: number;
  habits: HabitStrength[];
  source: DataSource;
}

export interface TrendInfo {
  /** Completion rate (0-100) of the current period. */
  current: number;
  /** Completion rate of the previous period of the same length; null when there is none. */
  previous: number | null;
  /** current - previous in percentage points; null when there is no previous period. */
  delta: number | null;
  source: DataSource;
}

export interface WeekdayStat {
  /** 0 Sunday … 6 Saturday. */
  weekday: number;
  scheduled: number;
  completed: number;
  /** 0-100. */
  rate: number;
}

export interface WeekdayInsight {
  days: WeekdayStat[];
  best: number | null;
  worst: number | null;
  source: DataSource;
}

export interface TimeTotals {
  totalMinutes: number;
  avgPerActiveDay: number;
  bestDay: { date: DayKey; minutes: number } | null;
  source: DataSource;
}

export type SmartInsightKind = 'strongest' | 'slipping' | 'weakWeekday' | 'improving' | 'improvingHabit';

export interface SmartInsight {
  kind: SmartInsightKind;
  habitName?: string;
  weekday?: number;
  value?: number;
}

export interface SmartInsightsState {
  unlocked: boolean;
  daysTracked: number;
  required: number;
  items: SmartInsight[];
  source: DataSource;
}

export interface Correlation {
  a: HabitRef;
  b: HabitRef;
  /** % of A-done days on which B was done too. */
  withA: number;
  /** % of days without A on which B was done. */
  withoutA: number;
}

export interface CorrelationsState {
  items: Correlation[];
  source: DataSource;
}

export interface Insights {
  strength: StrengthSummary;
  trend: TrendInfo;
  weekdays: WeekdayInsight;
  /** null when the user has no time-based habit (the card is hidden). */
  time: TimeTotals | null;
  smart: SmartInsightsState;
  correlations: CorrelationsState;
}

export interface HabitInsight {
  habit: HabitRef;
  currentStreak: number;
  longestStreak: number;
  /** Last 90 days, 0-100. */
  completionRate: number;
  strength: number;
  weekdays: WeekdayStat[];
  /** Last 90 days, oldest first. */
  heatmap: { date: DayKey; level: 0 | 1 | 2 | 3 | 4 }[];
  /** Times completed in the last 90 days. */
  totalCount: number;
  /** Minutes in the last 90 days (time-based habits only). */
  totalMinutes: number | null;
  sources: { streak: DataSource; computed: DataSource; minutes: DataSource | null };
}

export interface HeatmapDay {
  date: DayKey;
  /** 0 nothing scheduled / future, 1 none done, 2 under half, 3 half or more, 4 all done. */
  level: 0 | 1 | 2 | 3 | 4;
  completed: number;
  scheduled: number;
}

export interface ReportCard {
  period: 'week' | 'month';
  range: PeriodRange;
  completionRate: number;
  totalCompleted: number;
  perfectDays: number;
  currentStreak: number;
  /** Pro part. */
  pro: {
    strength: number;
    bestWeekday: number | null;
    topHabit: string | null;
    trendDelta: number | null;
  };
}

/** Result wrapper: data plus whether it came from the offline copy. */
export interface Loaded<T> {
  data: T;
  /** Set when the network failed and saved data is shown. Milliseconds since epoch. */
  offlineSince: number | null;
}
