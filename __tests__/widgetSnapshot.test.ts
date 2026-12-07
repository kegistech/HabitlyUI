import {
  buildSnapshot,
  currentWeekDates,
  localDayKey,
  monthsForWeek,
  withProStatus,
} from '../src/services/widgets/widgetSnapshot';

const habits = [
  {
    id: 1,
    name: 'Drink water',
    colorCode: '#00C9A7',
    completedValue: 8,
    isCompleted: true,
  },
  {
    id: 2,
    name: 'Read',
    colorCode: 'not-a-colour',
    completedValue: 3,
    isCompleted: false,
  },
  {
    id: 3,
    name: 'Walk',
    colorCode: '#F472B6',
    completedValue: 0,
    isCompleted: false,
  },
];

const monthStats = (year: number, month: number, streak = 4) => ({
  year,
  month,
  currentStreak: streak,
  calendarDays: Array.from({ length: 31 }, (_, i) => ({
    dayNumber: i + 1,
    completionStatus: i % 3,
    totalScheduledHabits: 3,
    completedHabitsCount: i % 3 === 2 ? 3 : i % 3,
  })),
});

describe('widget snapshot', () => {
  it('uses the local calendar day', () => {
    expect(localDayKey(new Date(2026, 11, 4, 23, 59))).toBe('2026-12-04');
    expect(localDayKey(new Date(2026, 0, 9, 0, 0))).toBe('2026-01-09');
  });

  it('builds the Sunday-to-Saturday week like the Today strip', () => {
    const week = currentWeekDates(new Date(2026, 11, 4)); // Friday
    expect(week).toHaveLength(7);
    expect(week[0].getDay()).toBe(0);
    expect(localDayKey(week[0])).toBe('2026-11-29');
    expect(localDayKey(week[6])).toBe('2026-12-05');
    expect(monthsForWeek(new Date(2026, 11, 4))).toEqual([
      { year: 2026, month: 11 },
      { year: 2026, month: 12 },
    ]);
  });

  it('copies server values for a Pro user', () => {
    const requestDate = new Date(2026, 11, 4, 10, 0);
    const s = buildSnapshot({
      requestDate,
      isPro: true,
      habits,
      stats: [monthStats(2026, 11), monthStats(2026, 12, 7)],
    });
    expect(s.version).toBe(1);
    expect(s.date).toBe('2026-12-04');
    expect(s.utcOffsetMinutes).toBe(-requestDate.getTimezoneOffset());
    expect(s.completedCount).toBe(1);
    expect(s.totalCount).toBe(3);
    expect(s.currentStreak).toBe(7);
    expect(s.habits.map(h => h.status)).toEqual(['done', 'partial', 'pending']);
    expect(s.habits.map(h => h.icon)).toEqual([
      'check',
      'activity',
      'activity',
    ]);
    expect(s.habits[1].color).toBe('#38BDF8'); // invalid colour falls back like the Today card
    expect(s.weeklyProgress).toHaveLength(7);
    expect(s.weeklyProgress[0].date).toBe('2026-11-29');
    expect(s.theme.background).toBe('#0F172A');
  });

  it('shares no habit data when the user is not Pro', () => {
    const s = buildSnapshot({
      requestDate: new Date(2026, 11, 4),
      isPro: false,
      habits,
      stats: [monthStats(2026, 12)],
    });
    expect(s.isPro).toBe(false);
    expect(s.habits).toEqual([]);
    expect(s.totalCount).toBe(0);
    expect(s.currentStreak).toBeNull();
    expect(s.weeklyProgress).toEqual([]);
  });

  it('handles missing stats safely', () => {
    const s = buildSnapshot({
      requestDate: new Date(2026, 11, 4),
      isPro: true,
      habits,
      stats: [monthStats(2026, 12)],
    });
    expect(s.currentStreak).toBe(4);
    expect(s.weeklyProgress).toEqual([]); // November failed to load: no half week
    const none = buildSnapshot({
      requestDate: new Date(2026, 11, 4),
      isPro: true,
      habits: [],
      stats: [],
    });
    expect(none.currentStreak).toBeNull();
    expect(none.totalCount).toBe(0);
  });

  it('locks an old snapshot when Pro ends', () => {
    const pro = buildSnapshot({
      requestDate: new Date(2026, 11, 4),
      isPro: true,
      habits,
      stats: [],
    });
    const locked = withProStatus(pro, false);
    expect(locked.isPro).toBe(false);
    expect(locked.habits).toEqual([]);
    expect(locked.date).toBe(pro.date);
  });
});
