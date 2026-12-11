jest.mock('../src/styles/responsive', () => ({
  scaleWidth: (n: number) => n,
  scaleHeight: (n: number) => n,
  moderateScale: (n: number) => n,
}));
jest.mock('../src/components/ui/ScalePressable', () => 'ScalePressable');

import { buildWeek, weekMonthLabel } from '../src/screens/Dashboard/WeekPager';

const day = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

describe('Today week strip weeks', () => {
  // Wednesday 9 Dec 2026, 15:30 local time
  const today = new Date(2026, 11, 9, 15, 30);

  test('current week is Sunday to Saturday and marks today', () => {
    const week = buildWeek(today, 0);
    expect(week.map(d => day(d.fullDate))).toEqual([
      '2026-12-6', '2026-12-7', '2026-12-8', '2026-12-9', '2026-12-10', '2026-12-11', '2026-12-12',
    ]);
    expect(week.map(d => d.dayLabel).join('')).toBe('SMTWTFS');
    expect(week.filter(d => d.isToday).map(d => d.dateNumber)).toEqual([9]);
  });

  test('keeps the time of day, like the original strip', () => {
    for (const d of buildWeek(today, -3)) {
      expect([d.fullDate.getHours(), d.fullDate.getMinutes()]).toEqual([15, 30]);
    }
  });

  test('earlier and later weeks cross months and years', () => {
    expect(day(buildWeek(today, -1)[0].fullDate)).toBe('2026-11-29');
    expect(day(buildWeek(today, 4)[0].fullDate)).toBe('2027-1-3');
    expect(day(buildWeek(today, 3)[6].fullDate)).toBe('2027-1-2');
    expect(buildWeek(today, 1).some(d => d.isToday)).toBe(false);
  });

  test('every week has 7 consecutive days', () => {
    for (const offset of [-52, -10, 0, 10, 52]) {
      const w = buildWeek(today, offset);
      expect(w[0].fullDate.getDay()).toBe(0);
      expect(w[6].fullDate.getDay()).toBe(6);
    }
  });

  test('month label: one month, or both when the week spans two', () => {
    expect(weekMonthLabel(buildWeek(today, 1), 'en')).toBe('December 2026');
    expect(weekMonthLabel(buildWeek(today, -1), 'en')).toBe('November – December 2026');
    expect(weekMonthLabel(buildWeek(today, 3), 'en')).toBe('December 2026 – January 2027');
  });
});
