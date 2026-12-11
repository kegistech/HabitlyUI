import {
  addDays,
  badgesState,
  buildChart,
  computeMetrics,
  correlations,
  daysBetween,
  heatmapLevel,
  legendStatus,
  monthsInRange,
  motivationState,
  periodRange,
  previousRange,
  smartInsights,
  streakInfo,
  strengthSeries,
  strengthSummary,
  timeTotals,
  trendInfo,
  weekdayInsight,
} from '../src/services/stats/statsMath';
import type { DayStat, HabitSeries } from '../src/services/stats/types';

const day = (date: string, scheduled: number, completed: number): DayStat => ({
  date,
  scheduled,
  completed,
  status: scheduled === 0 ? 0 : completed >= scheduled ? 2 : completed > 0 ? 1 : 0,
});

const TODAY = '2026-12-09'; // Wednesday

describe('periods', () => {
  test('week runs Sunday to Saturday, offsets move by 7 days', () => {
    expect(periodRange('week', 0, TODAY, null)).toMatchObject({ start: '2026-12-06', end: '2026-12-12' });
    expect(periodRange('week', -1, TODAY, null)).toMatchObject({ start: '2026-11-29', end: '2026-12-05' });
  });
  test('month, year and all', () => {
    expect(periodRange('month', -1, TODAY, null)).toMatchObject({ start: '2026-11-01', end: '2026-11-30' });
    expect(periodRange('month', 2, TODAY, null)).toMatchObject({ start: '2027-02-01', end: '2027-02-28' });
    expect(periodRange('year', 0, TODAY, null)).toMatchObject({ start: '2026-01-01', end: '2026-12-31' });
    expect(periodRange('all', 0, TODAY, '2025-03-15')).toMatchObject({ start: '2025-03-15', end: TODAY });
  });
  test('previous period has the same elapsed length; none for all', () => {
    const week = periodRange('week', 0, TODAY, null);
    expect(previousRange(week, TODAY)).toEqual({ start: '2026-12-02', end: '2026-12-05' });
    expect(previousRange(periodRange('all', 0, TODAY, null), TODAY)).toBeNull();
  });
  test('day helpers cross months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(monthsInRange('2026-11-20', '2027-01-03')).toEqual([
      { year: 2026, month: 11 },
      { year: 2026, month: 12 },
      { year: 2027, month: 1 },
    ]);
  });
});

describe('metrics and chart', () => {
  const days = [day('2026-12-06', 2, 2), day('2026-12-07', 3, 1), day('2026-12-08', 0, 0), day('2026-12-09', 2, 0), day('2026-12-10', 2, 0)];
  test('formulas skip future days', () => {
    expect(computeMetrics(days, TODAY)).toMatchObject({
      perfectDays: 1,
      totalCompleted: 3,
      completionRate: 43, // 3 / 7
      dailyAverage: 1, // 3 completed / 3 active days
    });
  });
  test('year chart groups by month', () => {
    const bars = buildChart('year', [day('2026-11-30', 2, 1), day('2026-12-01', 2, 2)], TODAY);
    expect(bars).toEqual([
      { key: '2026-11', completed: 1, scheduled: 2 },
      { key: '2026-12', completed: 2, scheduled: 2 },
    ]);
  });
  test('legend: missed only for past days with nothing done', () => {
    const none = new Set<string>();
    expect(legendStatus(day('2026-12-07', 2, 0), '2026-12-07', TODAY, none)).toBe('missed');
    expect(legendStatus(day(TODAY, 2, 0), TODAY, TODAY, none)).toBe('none');
    expect(legendStatus(day('2026-12-07', 2, 1), '2026-12-07', TODAY, none)).toBe('partial');
    expect(legendStatus(undefined, '2026-12-20', TODAY, none)).toBe('future');
    expect(legendStatus(day('2026-12-07', 2, 0), '2026-12-07', TODAY, new Set(['2026-12-07']))).toBe('vacation');
  });
});

describe('streak, motivation, badges', () => {
  test('days to beat the record', () => {
    expect(streakInfo(4, 5)).toMatchObject({ daysToBeatRecord: 2, isRecord: false });
    expect(streakInfo(5, 5)).toMatchObject({ daysToBeatRecord: 0, isRecord: true });
    expect(streakInfo(0, 0)).toMatchObject({ isRecord: false, daysToBeatRecord: 1 });
  });
  test('motivation priority', () => {
    const base = { today: day(TODAY, 2, 1), yesterday: day('2026-12-08', 2, 1), daysTracked: 30 };
    expect(motivationState({ ...base, today: day(TODAY, 2, 2), streak: streakInfo(9, 9) }).state).toBe('allDoneToday');
    expect(motivationState({ ...base, streak: streakInfo(9, 9) })).toEqual({ state: 'newRecord', days: 9 });
    expect(motivationState({ ...base, streak: streakInfo(8, 9) })).toEqual({ state: 'nearRecord', days: 2 });
    expect(motivationState({ ...base, streak: streakInfo(7, 20) })).toEqual({ state: 'milestone', days: 7 });
    expect(motivationState({ ...base, yesterday: day('2026-12-08', 2, 0), streak: streakInfo(1, 20) }).state).toBe('comeback');
    expect(motivationState({ ...base, daysTracked: 1, streak: streakInfo(1, 20) }).state).toBe('newUser');
    expect(motivationState({ ...base, streak: streakInfo(5, 20) }).state).toBe('default');
  });
  test('badges: earned list and the closest next badge', () => {
    const b = badgesState({ streak: 8, perfectDays: 45, completions: 60 });
    expect(b.earned.map(x => x.id)).toEqual(['streak-3', 'streak-7', 'perfectDays-10', 'completions-50']);
    expect(b.next?.id).toBe('perfectDays-50');
    expect(badgesState({ streak: 100, perfectDays: 100, completions: 1000 }).next).toBeNull();
  });
});

const series = (id: number, pattern: boolean[], start = '2026-11-01'): HabitSeries => ({
  habit: { id, name: `H${id}`, color: '#000', valueTypeName: '', isTimeBased: false },
  days: pattern.map((done, i) => ({ date: addDays(start, i), scheduled: true, done, progress: done ? 1 : 0 })),
  currentStreak: 0,
  longestStreak: 0,
});

describe('insights', () => {
  test('strength follows 0.9 x previous + 0.1 x progress on scheduled days only', () => {
    const s = strengthSeries([
      { date: '2026-12-01', scheduled: true, progress: 1, done: true },
      { date: '2026-12-02', scheduled: false, progress: 0, done: false },
      { date: '2026-12-03', scheduled: true, progress: 1, done: true },
    ]);
    expect(s.map(x => x.score)).toEqual([10, 10, 19]);
  });
  test('strength summary sorts strongest first', () => {
    const sum = strengthSummary([series(1, Array(39).fill(true)), series(2, Array(39).fill(false))], TODAY);
    expect(sum.habits[0].habit.id).toBe(1);
    expect(sum.habits[0].score).toBeGreaterThan(90);
    expect(sum.overall).toBe(Math.round((sum.habits[0].score + 0) / 2));
  });
  test('trend compares completion rates', () => {
    expect(trendInfo([day('2026-12-07', 4, 3)], [day('2026-11-30', 4, 2)], TODAY)).toMatchObject({ current: 75, previous: 50, delta: 25 });
    expect(trendInfo([day('2026-12-07', 4, 3)], null, TODAY).delta).toBeNull();
  });
  test('weekday best and worst', () => {
    const w = weekdayInsight([day('2026-12-06', 2, 2), day('2026-12-07', 2, 0)], TODAY);
    expect(w.best).toBe(0);
    expect(w.worst).toBe(1);
  });
  test('time totals', () => {
    const t = timeTotals(new Map([['2026-12-01', 30], ['2026-12-02', 0], ['2026-12-03', 50]]));
    expect(t).toMatchObject({ totalMinutes: 80, avgPerActiveDay: 40, bestDay: { date: '2026-12-03', minutes: 50 } });
  });
  test('smart insights stay locked before 7 tracked days', () => {
    const strength = strengthSummary([series(1, Array(10).fill(true))], TODAY);
    const weekdays = weekdayInsight([], TODAY);
    const trend = trendInfo([], null, TODAY);
    expect(smartInsights({ daysTracked: 4, strength, weekdays, trend })).toMatchObject({ unlocked: false, items: [] });
    expect(smartInsights({ daysTracked: 9, strength, weekdays, trend }).items[0].kind).toBe('strongest');
  });
  test('correlations find habits done together', () => {
    const a = Array.from({ length: 20 }, (_, i) => i % 2 === 0);
    const b = a.slice();
    const r = correlations([series(1, a), series(2, b)], '2026-11-01', TODAY);
    expect(r[0]).toMatchObject({ withA: 100, withoutA: 0 });
  });
  test('heatmap levels', () => {
    expect([heatmapLevel(0, 0), heatmapLevel(0, 3), heatmapLevel(1, 3), heatmapLevel(2, 3), heatmapLevel(3, 3)]).toEqual([0, 1, 2, 3, 4]);
  });
});
