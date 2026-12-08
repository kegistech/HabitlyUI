jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

import {
  MAX_PROMPTS,
  TRIGGER_CHANCE,
  daysBetween,
  decideReview,
  isAllDoneList,
  listRequestDayKey,
} from '../src/services/review/reviewPrompt';

const base = {
  today: '2026-12-10',
  firstDay: '2026-12-01',
  count: 0,
  lastDay: null,
  random: 0,
  trigger: 'save' as const,
};

describe('review prompt rules', () => {
  test('counts whole local days, across months and years', () => {
    expect(daysBetween('2026-12-01', '2026-12-04')).toBe(3);
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
  });

  test('waits until the user has known the app for 3 days', () => {
    expect(decideReview({ ...base, firstDay: null })).toBe('too_early');
    expect(decideReview({ ...base, firstDay: '2026-12-08' })).toBe('too_early');
    expect(decideReview({ ...base, firstDay: '2026-12-07' })).toBe('ask');
  });

  test('random chance depends on the moment: higher when all habits are done', () => {
    expect(TRIGGER_CHANCE.allDone).toBeGreaterThan(TRIGGER_CHANCE.save);
    expect(decideReview({ ...base, random: TRIGGER_CHANCE.save - 0.01 })).toBe('ask');
    expect(decideReview({ ...base, random: TRIGGER_CHANCE.save })).toBe('skip');
    expect(decideReview({ ...base, trigger: 'allDone', random: TRIGGER_CHANCE.save })).toBe('ask');
    expect(decideReview({ ...base, trigger: 'allDone', random: TRIGGER_CHANCE.allDone })).toBe('skip');
  });

  test('at most twice, 30 days apart, whatever the moment', () => {
    expect(decideReview({ ...base, count: 1, lastDay: '2026-11-20' })).toBe('too_early');
    expect(decideReview({ ...base, count: 1, lastDay: '2026-11-10' })).toBe('ask');
    expect(decideReview({ ...base, trigger: 'allDone', count: MAX_PROMPTS, lastDay: '2025-01-01' })).toBe('done');
  });
});

describe('all done moment detection helpers', () => {
  test('reads the local day of a list-by-date request', () => {
    const local = new Date(2026, 11, 10, 15, 30);
    const url = `Habit/list-by-date?date=${encodeURIComponent(local.toISOString())}`;
    expect(listRequestDayKey(url)).toBe('2026-12-10');
    expect(listRequestDayKey('Habit/list-by-date')).toBeNull();
    expect(listRequestDayKey('Habit/list-by-date?date=nonsense')).toBeNull();
  });

  test('all done needs at least 2 habits, every one completed', () => {
    expect(isAllDoneList([{ isCompleted: true }, { isCompleted: true }])).toBe(true);
    expect(isAllDoneList([{ isCompleted: true }, { isCompleted: false }])).toBe(false);
    expect(isAllDoneList([{ isCompleted: true }])).toBe(false);
    expect(isAllDoneList([])).toBe(false);
    expect(isAllDoneList(null)).toBe(false);
  });
});
