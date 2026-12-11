/**
 * Static sample data. Used for:
 *  - the locked Pro preview only (free users see these cards blurred, never their real data);
 * Habit names are translation keys so the preview follows the app language.
 */
import type { Correlation, HabitRef, Insights } from './types';

const sampleHabit = (id: number, nameKey: string, color: string): HabitRef => ({
  id,
  name: nameKey,
  color,
  valueTypeName: '',
  isTimeBased: false,
});

/** Names are translation keys (`stats.sample.*`); the UI translates them. */
export const SAMPLE_HABITS = {
  water: sampleHabit(-1, 'stats.sample.water', '#00C9A7'),
  read: sampleHabit(-2, 'stats.sample.read', '#6366F1'),
  meditate: sampleHabit(-3, 'stats.sample.meditate', '#A78BFA'),
  walk: sampleHabit(-4, 'stats.sample.walk', '#F472B6'),
};

const sampleCorrelation: Correlation = {
  a: SAMPLE_HABITS.walk,
  b: SAMPLE_HABITS.meditate,
  withA: 82,
  withoutA: 41,
};

export const SAMPLE_INSIGHTS: Insights = {
  strength: {
    overall: 68,
    habits: [
      { habit: SAMPLE_HABITS.water, score: 86, change7d: 4, trend: 'up' },
      { habit: SAMPLE_HABITS.read, score: 71, change7d: 0, trend: 'flat' },
      { habit: SAMPLE_HABITS.meditate, score: 47, change7d: -5, trend: 'down' },
    ],
    source: 'mock',
  },
  trend: { current: 78, previous: 64, delta: 14, source: 'mock' },
  weekdays: {
    days: [62, 88, 84, 79, 75, 58, 49].map((rate, weekday) => ({ weekday, rate, scheduled: 10, completed: Math.round(rate / 10) })),
    best: 1,
    worst: 6,
    source: 'mock',
  },
  time: { totalMinutes: 315, avgPerActiveDay: 45, bestDay: { date: '2026-01-14', minutes: 70 }, source: 'mock' },
  smart: { unlocked: true, daysTracked: 7, required: 7, items: [], source: 'mock' },
  correlations: { items: [sampleCorrelation], source: 'mock' },
};
