/**
 * Pure calculations for the Stats screens (no API, no storage; unit-tested in
 * __tests__/statsMath.test.ts). Everything works on local calendar days (`YYYY-MM-DD`).
 *
 * Formulas (same for every period that is not read straight from the API):
 *  - perfect days    = days with status 2 (all scheduled habits complete)
 *  - total completed = sum of completed habits
 *  - completion rate = round(completed / scheduled × 100)
 *  - daily average   = completed / days that had at least one habit scheduled (today and earlier)
 */
import type {
  Badge,
  BadgeKind,
  BadgesState,
  ChartBar,
  Correlation,
  DayKey,
  DayStat,
  HabitDay,
  HabitInsight,
  HabitSeries,
  HabitStrength,
  HeatmapDay,
  LegendStatus,
  LifetimeTotals,
  Motivation,
  Period,
  PeriodMetrics,
  PeriodRange,
  SmartInsight,
  SmartInsightsState,
  StrengthSummary,
  StreakInfo,
  TimeTotals,
  TrendInfo,
  WeekdayInsight,
  WeekdayStat,
} from './types';

// region Days

const pad = (n: number) => String(n).padStart(2, '0');

export const dayKey = (d: Date): DayKey =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Local noon of a day key (noon keeps day maths safe across DST changes). */
export const parseDayKey = (key: DayKey): Date => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};

export const addDays = (key: DayKey, n: number): DayKey => {
  const d = parseDayKey(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
};

export const daysBetween = (from: DayKey, to: DayKey): number => {
  const a = parseDayKey(from);
  const b = parseDayKey(to);
  return Math.round(
    (Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
      Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) /
      86400000,
  );
};

export const minKey = (a: DayKey, b: DayKey) => (a < b ? a : b);
export const maxKey = (a: DayKey, b: DayKey) => (a > b ? a : b);

/** Day keys from start to end, inclusive. */
export const eachDay = (start: DayKey, end: DayKey): DayKey[] => {
  const out: DayKey[] = [];
  for (let k = start; k <= end; k = addDays(k, 1)) {
    out.push(k);
  }
  return out;
};

export const weekdayOf = (key: DayKey) => parseDayKey(key).getDay();

/** Month key `YYYY-MM`. */
export const monthKeyOf = (key: DayKey) => key.slice(0, 7);

/** The months (1-12) touched by a range, oldest first. */
export const monthsInRange = (start: DayKey, end: DayKey): { year: number; month: number }[] => {
  const out: { year: number; month: number }[] = [];
  let y = Number(start.slice(0, 4));
  let m = Number(start.slice(5, 7));
  const endY = Number(end.slice(0, 4));
  const endM = Number(end.slice(5, 7));
  while (y < endY || (y === endY && m <= endM)) {
    out.push({ year: y, month: m });
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
};

// endregion

// region Periods

/**
 * The range shown for a period. Weeks run Sunday to Saturday like the Today week strip.
 * `all` starts at `firstDay` (account start) and ends today.
 */
export const periodRange = (
  period: Period,
  offset: number,
  today: DayKey,
  firstDay: DayKey | null,
): PeriodRange => {
  const t = parseDayKey(today);
  if (period === 'week') {
    const sunday = addDays(today, -t.getDay() + offset * 7);
    return { period, offset, start: sunday, end: addDays(sunday, 6) };
  }
  if (period === 'month') {
    const first = new Date(t.getFullYear(), t.getMonth() + offset, 1, 12);
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0, 12);
    return { period, offset, start: dayKey(first), end: dayKey(last) };
  }
  if (period === 'year') {
    const y = t.getFullYear() + offset;
    return { period, offset, start: `${y}-01-01`, end: `${y}-12-31` };
  }
  const start = firstDay && firstDay <= today ? firstDay : `${t.getFullYear()}-01-01`;
  return { period, offset: 0, start, end: today };
};

/** The period of the same length just before `range` (null for `all`). */
export const previousRange = (range: PeriodRange, today: DayKey): { start: DayKey; end: DayKey } | null => {
  if (range.period === 'all') {
    return null;
  }
  // Compare only the elapsed part: this week so far vs the same number of days before it.
  const end = minKey(range.end, today);
  const length = daysBetween(range.start, end) + 1;
  if (length <= 0) {
    return null;
  }
  return { start: addDays(range.start, -length), end: addDays(range.start, -1) };
};

// endregion

// region Account calendar

/** API calendar days of one month -> DayStat (day keys built from year/month/dayNumber). */
export const monthDaysFromApi = (
  year: number,
  month: number,
  calendarDays: { dayNumber: number; completionStatus: number; totalScheduledHabits: number; completedHabitsCount: number }[] | undefined,
): DayStat[] =>
  (calendarDays ?? []).map(c => ({
    date: `${year}-${pad(month)}-${pad(c.dayNumber)}`,
    scheduled: Math.max(0, Number(c.totalScheduledHabits) || 0),
    completed: Math.max(0, Number(c.completedHabitsCount) || 0),
    status: (c.completionStatus === 2 ? 2 : c.completionStatus === 1 ? 1 : 0) as 0 | 1 | 2,
  }));

/** Days of a range from a day lookup; missing and future days count as nothing scheduled. */
export const rangeDays = (lookup: Map<DayKey, DayStat>, start: DayKey, end: DayKey, today: DayKey): DayStat[] =>
  eachDay(start, end).map(date => {
    const found = date <= today ? lookup.get(date) : undefined;
    return found ?? { date, scheduled: 0, completed: 0, status: 0 };
  });

export const computeMetrics = (days: DayStat[], today: DayKey): PeriodMetrics => {
  let perfectDays = 0;
  let totalCompleted = 0;
  let scheduled = 0;
  let activeDays = 0;
  for (const d of days) {
    if (d.date > today) {
      continue;
    }
    totalCompleted += d.completed;
    scheduled += d.scheduled;
    if (d.scheduled > 0) {
      activeDays += 1;
    }
    if (d.status === 2) {
      perfectDays += 1;
    }
  }
  return {
    perfectDays,
    totalCompleted,
    completionRate: scheduled > 0 ? Math.round((totalCompleted / scheduled) * 100) : 0,
    dailyAverage: activeDays > 0 ? totalCompleted / activeDays : 0,
    source: 'computed',
  };
};

/** Chart bars: one per day for week / month, one per month for year / all (last 12 months). */
export const buildChart = (period: Period, days: DayStat[], today: DayKey): ChartBar[] => {
  if (period === 'week' || period === 'month') {
    return days.map(d => ({
      key: d.date,
      completed: d.date <= today ? d.completed : 0,
      scheduled: d.date <= today ? d.scheduled : 0,
    }));
  }
  const byMonth = new Map<string, ChartBar>();
  for (const d of days) {
    const key = monthKeyOf(d.date);
    const bar = byMonth.get(key) ?? { key, completed: 0, scheduled: 0 };
    if (d.date <= today) {
      bar.completed += d.completed;
      bar.scheduled += d.scheduled;
    }
    byMonth.set(key, bar);
  }
  const bars = [...byMonth.values()].sort((a, b) => (a.key < b.key ? -1 : 1));
  return period === 'all' ? bars.slice(-12) : bars;
};

export const legendStatus = (day: DayStat | undefined, date: DayKey, today: DayKey, vacation: Set<DayKey>): LegendStatus => {
  if (vacation.has(date)) {
    return 'vacation';
  }
  if (date > today) {
    return 'future';
  }
  if (!day || day.scheduled === 0) {
    return 'none';
  }
  if (day.status === 2) {
    return 'complete';
  }
  if (day.status === 1 || day.completed > 0) {
    return 'partial';
  }
  return date < today ? 'missed' : 'none';
};

export const lifetimeTotals = (days: DayStat[], today: DayKey): LifetimeTotals => {
  let perfectDays = 0;
  let completions = 0;
  let daysTracked = 0;
  for (const d of days) {
    if (d.date > today) {
      continue;
    }
    completions += d.completed;
    if (d.scheduled > 0) {
      daysTracked += 1;
    }
    if (d.status === 2) {
      perfectDays += 1;
    }
  }
  return { perfectDays, completions, daysTracked, source: 'computed' };
};

// endregion

// region Streak, motivation, badges

export const streakInfo = (current: number, longest: number): StreakInfo => {
  const c = Math.max(0, current || 0);
  const l = Math.max(c, longest || 0);
  const isRecord = c > 0 && c >= l;
  return { current: c, longest: l, isRecord, daysToBeatRecord: isRecord ? 0 : l - c + 1, source: 'api' };
};

export const MILESTONES = [3, 7, 14, 30, 60, 100];

/**
 * Motivation card state, first match wins:
 * all done today -> new record -> near record -> milestone -> comeback -> new user -> default.
 */
export const motivationState = (input: {
  today: DayStat | undefined;
  yesterday: DayStat | undefined;
  streak: StreakInfo;
  daysTracked: number;
}): Motivation => {
  const { today, yesterday, streak, daysTracked } = input;
  if (today && today.scheduled > 0 && today.status === 2) {
    return { state: 'allDoneToday' };
  }
  if (streak.isRecord && streak.current >= 2) {
    return { state: 'newRecord', days: streak.current };
  }
  if (streak.current > 0 && !streak.isRecord && streak.daysToBeatRecord <= 2) {
    return { state: 'nearRecord', days: streak.daysToBeatRecord };
  }
  if (MILESTONES.includes(streak.current)) {
    return { state: 'milestone', days: streak.current };
  }
  const missedYesterday = !!yesterday && yesterday.scheduled > 0 && yesterday.completed === 0;
  if (missedYesterday && today && today.completed > 0) {
    return { state: 'comeback' };
  }
  if (daysTracked < 3) {
    return { state: 'newUser' };
  }
  return { state: 'default' };
};

export const BADGE_THRESHOLDS: Record<BadgeKind, number[]> = {
  streak: [3, 7, 14, 30, 60, 100],
  perfectDays: [10, 50, 100],
  completions: [50, 250, 1000],
};

/** Earned badges, plus the unearned badge closest to being earned (smallest remaining share). */
export const badgesState = (values: Record<BadgeKind, number>): BadgesState => {
  const all: Badge[] = [];
  (Object.keys(BADGE_THRESHOLDS) as BadgeKind[]).forEach(kind => {
    for (const threshold of BADGE_THRESHOLDS[kind]) {
      const value = Math.max(0, values[kind] || 0);
      all.push({ id: `${kind}-${threshold}`, kind, threshold, value, earned: value >= threshold });
    }
  });
  const earned = all.filter(b => b.earned);
  const candidates = (Object.keys(BADGE_THRESHOLDS) as BadgeKind[])
    .map(kind => all.find(b => b.kind === kind && !b.earned))
    .filter((b): b is Badge => !!b);
  const next =
    candidates.sort((a, b) => (a.threshold - a.value) / a.threshold - (b.threshold - b.value) / b.threshold)[0] ?? null;
  return { earned, next, source: 'computed' };
};

// endregion

// region Habit strength, trend, weekdays

/** Strength over time: s = 0.9 × s + 0.1 × progress on scheduled days. Returns 0-100 per day. */
export const strengthSeries = (days: HabitDay[]): { date: DayKey; score: number }[] => {
  let s = 0;
  return [...days]
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map(d => {
      if (d.scheduled) {
        s = 0.9 * s + 0.1 * Math.min(1, Math.max(0, d.progress));
      }
      return { date: d.date, score: Math.round(s * 100) };
    });
};

const trendOf = (change: number) => (change >= 2 ? 'up' : change <= -2 ? 'down' : 'flat');

export const habitStrength = (series: HabitSeries, today: DayKey): HabitStrength => {
  const scores = strengthSeries(series.days.filter(d => d.date <= today));
  const now = scores[scores.length - 1]?.score ?? 0;
  const weekAgoKey = addDays(today, -7);
  const before = [...scores].reverse().find(s => s.date <= weekAgoKey)?.score ?? 0;
  const change7d = now - before;
  return { habit: series.habit, score: now, change7d, trend: trendOf(change7d) };
};

export const strengthSummary = (all: HabitSeries[], today: DayKey): StrengthSummary => {
  const habits = all
    .filter(s => s.days.some(d => d.scheduled && d.date <= today))
    .map(s => habitStrength(s, today))
    .sort((a, b) => b.score - a.score);
  const overall = habits.length ? Math.round(habits.reduce((n, h) => n + h.score, 0) / habits.length) : 0;
  return { overall, habits, source: 'computed' };
};

const rateOf = (days: DayStat[], today: DayKey) => {
  let completed = 0;
  let scheduled = 0;
  for (const d of days) {
    if (d.date <= today) {
      completed += d.completed;
      scheduled += d.scheduled;
    }
  }
  return scheduled > 0 ? Math.round((completed / scheduled) * 100) : null;
};

export const trendInfo = (current: DayStat[], previous: DayStat[] | null, today: DayKey): TrendInfo => {
  const cur = rateOf(current, today) ?? 0;
  const prev = previous ? rateOf(previous, today) : null;
  return { current: cur, previous: prev, delta: prev === null ? null : cur - prev, source: 'computed' };
};

export const weekdayStats = (
  entries: { date: DayKey; scheduled: number; completed: number }[],
  today: DayKey,
): WeekdayStat[] => {
  const stats: WeekdayStat[] = Array.from({ length: 7 }, (_, weekday) => ({ weekday, scheduled: 0, completed: 0, rate: 0 }));
  for (const e of entries) {
    if (e.date > today || e.scheduled <= 0) {
      continue;
    }
    const w = stats[weekdayOf(e.date)];
    w.scheduled += e.scheduled;
    w.completed += e.completed;
  }
  stats.forEach(w => {
    w.rate = w.scheduled > 0 ? Math.round((w.completed / w.scheduled) * 100) : 0;
  });
  return stats;
};

export const weekdayInsight = (days: DayStat[], today: DayKey): WeekdayInsight => {
  const stats = weekdayStats(days, today);
  const used = stats.filter(w => w.scheduled > 0);
  if (used.length < 2) {
    return { days: stats, best: null, worst: null, source: 'computed' };
  }
  const best = used.reduce((a, b) => (b.rate > a.rate ? b : a)).weekday;
  const worst = used.reduce((a, b) => (b.rate < a.rate ? b : a)).weekday;
  return { days: stats, best, worst: worst === best ? null : worst, source: 'computed' };
};

// endregion

// region Time, smart insights, correlations

/** Minutes per day of time-based habits -> totals (days with minutes > 0 are "active"). */
export const timeTotals = (minutesByDay: Map<DayKey, number>): TimeTotals => {
  let totalMinutes = 0;
  let activeDays = 0;
  let bestDay: TimeTotals['bestDay'] = null;
  minutesByDay.forEach((minutes, date) => {
    if (minutes <= 0) {
      return;
    }
    totalMinutes += minutes;
    activeDays += 1;
    if (!bestDay || minutes > bestDay.minutes) {
      bestDay = { date, minutes };
    }
  });
  return {
    totalMinutes: Math.round(totalMinutes),
    avgPerActiveDay: activeDays > 0 ? Math.round(totalMinutes / activeDays) : 0,
    bestDay,
    source: 'computed',
  };
};

export const INSIGHTS_REQUIRED_DAYS = 7;

/** Up to 4 short insights; locked until 7 days with habits scheduled have been tracked. */
export const smartInsights = (input: {
  daysTracked: number;
  strength: StrengthSummary;
  weekdays: WeekdayInsight;
  trend: TrendInfo;
}): SmartInsightsState => {
  const { daysTracked, strength, weekdays, trend } = input;
  const unlocked = daysTracked >= INSIGHTS_REQUIRED_DAYS;
  const items: SmartInsight[] = [];
  if (unlocked) {
    const strongest = strength.habits[0];
    if (strongest && strongest.score > 0) {
      items.push({ kind: 'strongest', habitName: strongest.habit.name, value: strongest.score });
    }
    const slipping = [...strength.habits].sort((a, b) => a.change7d - b.change7d)[0];
    if (slipping && slipping.change7d <= -3 && slipping !== strongest) {
      items.push({ kind: 'slipping', habitName: slipping.habit.name, value: slipping.change7d });
    }
    if (weekdays.worst !== null) {
      items.push({ kind: 'weakWeekday', weekday: weekdays.worst });
    }
    if (trend.delta !== null && trend.delta >= 5) {
      items.push({ kind: 'improving', value: trend.delta });
    } else {
      const rising = [...strength.habits].sort((a, b) => b.change7d - a.change7d)[0];
      if (rising && rising.change7d >= 3) {
        items.push({ kind: 'improvingHabit', habitName: rising.habit.name, value: rising.change7d });
      }
    }
  }
  return {
    unlocked,
    daysTracked: Math.min(daysTracked, INSIGHTS_REQUIRED_DAYS),
    required: INSIGHTS_REQUIRED_DAYS,
    items: items.slice(0, 4),
    source: 'computed',
  };
};

/**
 * "When you do A, you do B more often": over the days both habits were scheduled, the share of
 * days B was done when A was done vs when A was not. Needs 5+ days with A and 3+ without;
 * keeps differences of 15 points or more; top 3. These are patterns, not causes.
 */
export const correlations = (all: HabitSeries[], from: DayKey, today: DayKey): Correlation[] => {
  const maps = all.map(s => ({
    habit: s.habit,
    days: new Map(s.days.filter(d => d.date >= from && d.date <= today && d.scheduled).map(d => [d.date, d.done])),
  }));
  const found: (Correlation & { lift: number })[] = [];
  for (const a of maps) {
    for (const b of maps) {
      if (a === b) {
        continue;
      }
      let withA = 0;
      let bWithA = 0;
      let withoutA = 0;
      let bWithoutA = 0;
      a.days.forEach((aDone, date) => {
        const bDone = b.days.get(date);
        if (bDone === undefined) {
          return;
        }
        if (aDone) {
          withA += 1;
          bWithA += bDone ? 1 : 0;
        } else {
          withoutA += 1;
          bWithoutA += bDone ? 1 : 0;
        }
      });
      if (withA < 5 || withoutA < 3) {
        continue;
      }
      const pWith = bWithA / withA;
      const pWithout = bWithoutA / withoutA;
      const lift = pWith - pWithout;
      if (lift >= 0.15) {
        found.push({ a: a.habit, b: b.habit, withA: Math.round(pWith * 100), withoutA: Math.round(pWithout * 100), lift });
      }
    }
  }
  return found
    .sort((x, y) => y.lift - x.lift)
    .slice(0, 3)
    .map(({ lift: _lift, ...c }) => c);
};

// endregion

// region Heatmaps, habit detail

export const heatmapLevel = (completed: number, scheduled: number): 0 | 1 | 2 | 3 | 4 => {
  if (scheduled <= 0) {
    return 0;
  }
  const ratio = completed / scheduled;
  if (ratio <= 0) {
    return 1;
  }
  if (ratio < 0.5) {
    return 2;
  }
  return ratio < 1 ? 3 : 4;
};

export const yearHeatmap = (lookup: Map<DayKey, DayStat>, year: number, today: DayKey): HeatmapDay[] =>
  eachDay(`${year}-01-01`, `${year}-12-31`).map(date => {
    const d = date <= today ? lookup.get(date) : undefined;
    const completed = d?.completed ?? 0;
    const scheduled = d?.scheduled ?? 0;
    return { date, completed, scheduled, level: heatmapLevel(completed, scheduled) };
  });

export const HABIT_WINDOW_DAYS = 90;

export const habitInsight = (series: HabitSeries, today: DayKey, minutes: number | null): HabitInsight => {
  const from = addDays(today, -(HABIT_WINDOW_DAYS - 1));
  const window = series.days.filter(d => d.date >= from && d.date <= today);
  const byDate = new Map(window.map(d => [d.date, d]));
  const scheduledDays = window.filter(d => d.scheduled);
  const doneDays = scheduledDays.filter(d => d.done).length;
  const heatmap = eachDay(from, today).map(date => {
    const d = byDate.get(date);
    const level: 0 | 1 | 2 | 3 | 4 = !d || !d.scheduled ? 0 : d.done ? 4 : d.progress > 0 ? 3 : 1;
    return { date, level };
  });
  return {
    habit: series.habit,
    currentStreak: series.currentStreak,
    longestStreak: series.longestStreak,
    completionRate: scheduledDays.length ? Math.round((doneDays / scheduledDays.length) * 100) : 0,
    strength: habitStrength(series, today).score,
    weekdays: weekdayStats(
      window.map(d => ({ date: d.date, scheduled: d.scheduled ? 1 : 0, completed: d.done ? 1 : 0 })),
      today,
    ),
    heatmap,
    totalCount: doneDays,
    totalMinutes: minutes,
    sources: { streak: 'api', computed: 'computed', minutes: minutes === null ? null : 'mock' },
  };
};

/** Per-habit API calendar days -> HabitDay (done = status 2, partial = 0.5). */
export const habitDaysFromApi = (
  year: number,
  month: number,
  calendarDays: { dayNumber: number; completionStatus: number; totalScheduledHabits: number }[] | undefined,
): HabitDay[] =>
  (calendarDays ?? []).map(c => {
    const status = Number(c.completionStatus) || 0;
    return {
      date: `${year}-${pad(month)}-${pad(c.dayNumber)}`,
      scheduled: (Number(c.totalScheduledHabits) || 0) > 0,
      done: status === 2,
      progress: status === 2 ? 1 : status === 1 ? 0.5 : 0,
    };
  });

/** Time-based habit: value type "Time in minutes" (the API sends a name, not the id). */
export const isTimeBasedValueType = (name: string | undefined | null) => /min/i.test(name ?? '');

// endregion
