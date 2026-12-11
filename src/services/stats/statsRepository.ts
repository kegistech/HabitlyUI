/**
 * statsRepository: every number the Stats screens show comes from here.
 *   SOURCE: API       the `Stats/*` endpoints (and `Habit/list-by-date` for the day sheet), shown as returned
 *   SOURCE: COMPUTED  motivation state and badge list, from API numbers (statsMath.ts)
 * Every Stats call sends `today` = the user's local date. Pro is decided here in the app, not by the API.
 * Responses are cached in memory for a short time and saved for offline use (statsCache.ts).
 */
import { getApi } from '../commonAPIs';
import {
  habitsByDateAPI,
  statsBadgesAPI,
  statsCalendarAPI,
  statsExportAPI,
  statsHabitsAPI,
  statsHeatmapAPI,
  statsInsightsAPI,
  statsOverviewAPI,
  statsReportAPI,
} from '../apiendpoints';
import { cached } from './statsCache';
import { toStatsError } from './statsErrors';
import { addDays, badgesState, dayKey, motivationState, parseDayKey, periodRange, streakInfo } from './statsMath';
import type {
  BadgesState,
  DayHabit,
  DayKey,
  DayStat,
  HabitInsight,
  HabitRef,
  HeatmapDay,
  Insights,
  LifetimeTotals,
  Loaded,
  MonthStats,
  Motivation,
  Period,
  PeriodRange,
  PeriodStats,
  ReportCard,
  SmartInsightKind,
  StreakInfo,
  TrendDirection,
  WeekdayStat,
} from './types';

// region Plumbing

const CURRENT_TTL = 60 * 1000;
const PAST_TTL = 30 * 60 * 1000;
/** Longest range `Stats/overview` accepts. */
const MAX_OVERVIEW_DAYS = 3660;
/** Fallback colours when a habit has no colour. */
const FALLBACK_COLORS = ['#00C9A7', '#6366F1', '#A78BFA', '#F59E0B', '#F472B6', '#38BDF8'];

/** Promise wrapper around the callback-based getApi. Rejects on `succeeded: false`. */
const fetchData = <T>(url: string): Promise<T> =>
  new Promise((resolve, reject) => {
    getApi(
      url,
      (res: { succeeded?: boolean; data?: T; message?: string }) => {
        if (res?.succeeded && res.data !== undefined && res.data !== null) {
          resolve(res.data);
        } else {
          reject(toStatsError(res));
        }
      },
      (err: unknown) => reject(toStatsError(err)),
    );
  });

const todayKey = () => dayKey(new Date());

/** `url?a=1&b=2&today=yyyy-MM-dd` */
const withToday = (url: string, params: Record<string, string | number> = {}) =>
  `${url}?${Object.entries({ ...params, today: todayKey() })
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&')}`;

const earliest = (a: number | null, b: number | null) => (a === null ? b : b === null ? a : Math.min(a, b));

const colorFor = (id: number, color?: string | null) => color || FALLBACK_COLORS[Math.abs(id) % FALLBACK_COLORS.length];

/**
 * Same date format Today uses for a day: that local day at the current time of day,
 * sent as toISOString(). Keeps the server's day interpretation identical to Today.
 */
const requestDateFor = (key: DayKey) => {
  const now = new Date();
  const d = parseDayKey(key);
  d.setHours(now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds());
  return d.toISOString();
};

/** First local day of the account (profile `createdOn`), or null. */
export const accountFirstDay = (createdOn?: string | null): DayKey | null => {
  if (!createdOn) {
    return null;
  }
  const d = new Date(createdOn);
  return Number.isNaN(d.getTime()) ? null : dayKey(d);
};

// endregion

// region Account calendar

interface ApiMetrics {
  perfectDays: number;
  totalCompleted: number;
  completionRate: number;
  dailyAverage: number;
}

interface ApiOverview {
  days: DayStat[];
  metrics: ApiMetrics;
  chart: { key: string; completed: number; scheduled: number }[];
  streak: { current: number; longest: number };
  isEmpty: boolean;
}

interface ApiBadges {
  perfectDays: number;
  completions: number;
  daysTracked: number;
  longestStreak: number;
  firstDay: DayKey;
}

const getOverview = (from: DayKey, to: DayKey, group: 'day' | 'month', cacheKey = `overview:${from}:${to}:${group}`) =>
  cached(cacheKey, to >= todayKey() ? CURRENT_TTL : PAST_TTL, () =>
    fetchData<ApiOverview>(withToday(statsOverviewAPI, { from, to, group })),
  );

const getAccountBadges = () => cached('badges', CURRENT_TTL, () => fetchData<ApiBadges>(withToday(statsBadgesAPI)));

/**
 * A full calendar month is shown exactly as the API returns it (the same numbers as before).
 * Other ranges are shown as whole percents, as before.
 */
const rateFor = (period: Period, rate: number) => (period === 'month' ? rate : Math.round(rate));

/** SOURCE: API — `Stats/calendar`: the month's days (up to today) and its vacation days. */
export const getMonth = async (year: number, month: number): Promise<Loaded<MonthStats>> => {
  const now = new Date();
  const current = now.getFullYear() === year && now.getMonth() + 1 === month;
  const { value, offlineSince } = await cached(`calendar:${year}-${month}`, current ? CURRENT_TTL : PAST_TTL, () =>
    fetchData<{ days: DayStat[]; vacationDays: DayKey[] }>(withToday(statsCalendarAPI, { year, month })),
  );
  return { data: { month, year, days: value.days ?? [], vacationDays: value.vacationDays ?? [] }, offlineSince };
};

/** SOURCE: API — `Stats/overview`: days, metrics and chart of the period. */
export const getPeriodStats = async (
  period: Period,
  offset: number,
  firstDay: DayKey | null,
): Promise<Loaded<PeriodStats>> => {
  const today = todayKey();
  const base = periodRange(period, offset, today, firstDay);
  const oldest = addDays(base.end, -(MAX_OVERVIEW_DAYS - 1));
  const range: PeriodRange = base.start < oldest ? { ...base, start: oldest } : base;
  const { value, offlineSince } = await getOverview(
    range.start,
    range.end,
    period === 'year' || period === 'all' ? 'month' : 'day',
  );
  return {
    data: {
      range,
      days: value.days,
      metrics: {
        perfectDays: value.metrics.perfectDays,
        totalCompleted: value.metrics.totalCompleted,
        completionRate: rateFor(period, value.metrics.completionRate),
        dailyAverage: value.metrics.dailyAverage,
        source: 'api',
      },
      // All time shows the last 12 months, as before.
      chart: period === 'all' ? value.chart.slice(-12) : value.chart,
      isEmpty: value.isEmpty,
    },
    offlineSince,
  };
};

/** SOURCE: API — current and longest streak from this month's `Stats/overview`. */
export const getStreak = async (): Promise<Loaded<StreakInfo>> => {
  const range = periodRange('month', 0, todayKey(), null);
  const { value, offlineSince } = await getOverview(range.start, range.end, 'day');
  return { data: streakInfo(value.streak.current, value.streak.longest), offlineSince };
};

/** SOURCE: API — all-time totals (`Stats/badges`); `lookup` holds yesterday and today for motivation. */
export const getLifetime = async (
  _firstDay: DayKey | null,
): Promise<Loaded<{ totals: LifetimeTotals; lookup: Map<DayKey, DayStat> }>> => {
  const today = todayKey();
  const [badges, recent] = await Promise.all([
    getAccountBadges(),
    getOverview(addDays(today, -1), today, 'day', 'recent-days'),
  ]);
  const { perfectDays, completions, daysTracked } = badges.value;
  return {
    data: {
      totals: { perfectDays, completions, daysTracked, source: 'api' },
      lookup: new Map(recent.value.days.map(d => [d.date, d])),
    },
    offlineSince: earliest(badges.offlineSince, recent.offlineSince),
  };
};

/** SOURCE: API — the account's first day (`Stats/badges`). */
export const getFirstDay = async (): Promise<DayKey> => (await getAccountBadges()).value.firstDay;

/** SOURCE: COMPUTED — motivation state from today, yesterday, streak and tracked days. */
export const getMotivation = (lookup: Map<DayKey, DayStat>, streak: StreakInfo, daysTracked: number): Motivation => {
  const today = todayKey();
  return motivationState({
    today: lookup.get(today),
    yesterday: lookup.get(addDays(today, -1)),
    streak,
    daysTracked,
  });
};

/** SOURCE: COMPUTED — badges from the longest streak (API) and all-time totals. Free for all. */
export const getBadges = (longestStreak: number, totals: LifetimeTotals): BadgesState =>
  badgesState({ streak: longestStreak, perfectDays: totals.perfectDays, completions: totals.completions });

/** SOURCE: API — vacation days of one month (`Stats/calendar`). */
export const getVacationDays = async (
  year: number = new Date().getFullYear(),
  month: number = new Date().getMonth() + 1,
): Promise<{ days: Set<DayKey>; source: 'api' }> => ({
  days: new Set((await getMonth(year, month)).data.vacationDays),
  source: 'api',
});

// endregion

// region Habits

interface ApiDayHabit {
  id: number;
  name: string;
  colorCode?: string;
  targetValue: number;
  completedValue: number;
  valueTypeName?: string;
  isCompleted: boolean;
}

/** SOURCE: API — `Habit/list-by-date` for one day (the same call Today makes). */
export const getDayHabits = async (date: DayKey): Promise<Loaded<DayHabit[]>> => {
  const { value, offlineSince } = await cached(
    `day:${date}`,
    date >= todayKey() ? CURRENT_TTL : PAST_TTL,
    () => fetchData<ApiDayHabit[]>(`${habitsByDateAPI}?date=${encodeURIComponent(requestDateFor(date))}`),
  );
  return {
    data: (Array.isArray(value) ? value : []).map(h => ({
      id: h.id,
      name: h.name,
      color: h.colorCode || FALLBACK_COLORS[Math.abs(h.id) % FALLBACK_COLORS.length],
      completedValue: Number(h.completedValue) || 0,
      targetValue: Number(h.targetValue) || 0,
      valueTypeName: h.valueTypeName ?? '',
      isCompleted: !!h.isCompleted,
    })),
    offlineSince,
  };
};

// endregion

// region Pro insights

interface ApiHabitRef {
  id: number;
  name: string;
  color: string | null;
  valueTypeName: string;
  isTimeBased: boolean;
}

interface ApiInsights {
  strength: { overall: number; habits: { habit: ApiHabitRef; score: number; change7d: number; trend: TrendDirection }[] };
  trend: { current: number; previous: number | null; delta: number | null };
  weekdays: { days: WeekdayStat[]; best: number | null; worst: number | null };
  time: { totalMinutes: number; avgPerActiveDay: number; bestDay: { date: DayKey; minutes: number } | null } | null;
  smart: {
    unlocked: boolean;
    daysTracked: number;
    required: number;
    items: { kind: SmartInsightKind; args: { habit?: string; day?: number; n?: number } }[];
  };
  correlations: { items: { a: ApiHabitRef; b: ApiHabitRef; withA: number; withoutA: number }[] };
}

const toHabit = (h: ApiHabitRef): HabitRef => ({ ...h, color: colorFor(h.id, h.color) });

/** SOURCE: API — `Stats/insights` for the period on screen (Pro). */
export const getInsights = async (
  stats: PeriodStats,
  _firstDay: DayKey | null,
  _daysTracked: number,
): Promise<Loaded<Insights>> => {
  const { start, end, period } = stats.range;
  const { value, offlineSince } = await cached(`insights:${period}:${start}`, CURRENT_TTL, () =>
    fetchData<ApiInsights>(withToday(statsInsightsAPI, { from: start, to: end, period })),
  );
  return {
    data: {
      strength: {
        overall: value.strength.overall,
        habits: value.strength.habits.map(h => ({ ...h, habit: toHabit(h.habit) })),
        source: 'api',
      },
      trend: { ...value.trend, source: 'api' },
      weekdays: { ...value.weekdays, source: 'api' },
      time: value.time ? { ...value.time, source: 'api' } : null,
      smart: {
        unlocked: value.smart.unlocked,
        daysTracked: Math.min(value.smart.daysTracked, value.smart.required),
        required: value.smart.required,
        items: value.smart.items.map(i => ({ kind: i.kind, habitName: i.args.habit, weekday: i.args.day, value: i.args.n })),
        source: 'api',
      },
      correlations: {
        items: value.correlations.items.map(c => ({ ...c, a: toHabit(c.a), b: toHabit(c.b) })),
        source: 'api',
      },
    },
    offlineSince,
  };
};

/** SOURCE: API — `Stats/habits/{id}` (Pro). */
export const getHabitInsight = async (habit: HabitRef, _firstDay: DayKey | null): Promise<Loaded<HabitInsight>> => {
  const { value, offlineSince } = await cached(`habit-detail:${habit.id}`, CURRENT_TTL, () =>
    fetchData<Omit<HabitInsight, 'habit' | 'sources'>>(withToday(`${statsHabitsAPI}/${habit.id}`)),
  );
  return {
    data: {
      habit,
      currentStreak: value.currentStreak,
      longestStreak: value.longestStreak,
      completionRate: value.completionRate,
      strength: value.strength,
      weekdays: value.weekdays,
      heatmap: value.heatmap,
      totalCount: value.totalCount,
      totalMinutes: value.totalMinutes ?? null,
      sources: { streak: 'api', computed: 'api', minutes: value.totalMinutes == null ? null : 'api' },
    },
    offlineSince,
  };
};

/** SOURCE: API — `Stats/heatmap` (Pro). */
export const getYearHeatmap = async (year: number): Promise<Loaded<HeatmapDay[]>> => {
  const { value, offlineSince } = await cached(
    `heatmap:${year}`,
    year >= new Date().getFullYear() ? CURRENT_TTL : PAST_TTL,
    () => fetchData<{ days: HeatmapDay[] }>(withToday(statsHeatmapAPI, { year })),
  );
  return { data: value.days, offlineSince };
};

/** SOURCE: API — `Stats/report` for the current week or month. The Pro part is hidden from free users. */
export const getReportCard = async (
  period: 'week' | 'month',
  firstDay: DayKey | null,
  isPro: boolean,
  _daysTracked: number,
): Promise<Loaded<ReportCard>> => {
  const range = periodRange(period, 0, todayKey(), firstDay);
  const { value, offlineSince } = await cached(`report:${period}:${range.start}`, CURRENT_TTL, () =>
    fetchData<Omit<ReportCard, 'range'>>(withToday(statsReportAPI, { period })),
  );
  return {
    data: {
      period,
      range,
      completionRate: rateFor(period, value.completionRate),
      totalCompleted: value.totalCompleted,
      perfectDays: value.perfectDays,
      currentStreak: value.currentStreak,
      pro: isPro ? value.pro : { strength: 0, bestWeekday: null, topHabit: null, trendDelta: null },
    },
    offlineSince,
  };
};

export interface ExportRow {
  date: DayKey;
  habit: string;
  scheduled: boolean;
  status: 'done' | 'partial' | 'missed' | 'not_scheduled';
  value: number;
  goal: number;
  unit: string;
}

/** SOURCE: API — `Stats/export` (Pro). Not cached: always the current data. */
export const getExportRows = async (start: DayKey, end: DayKey): Promise<ExportRow[]> => {
  const today = todayKey();
  const last = end < today ? end : today;
  if (start > last) {
    return [];
  }
  return (await fetchData<{ rows: ExportRow[] }>(withToday(statsExportAPI, { from: start, to: last }))).rows;
};

// endregion
