jest.mock('../src/services/commonAPIs', () => ({ getApi: jest.fn() }));
jest.mock('../src/services/stats/statsCache', () => ({
  cached: async (_key: string, _ttl: number, fetcher: () => Promise<unknown>) => ({ value: await fetcher(), offlineSince: null }),
}));
jest.mock('../src/localization/i18n', () => ({ __esModule: true, default: { t: (k: string) => k, exists: () => false } }));

import { getApi } from '../src/services/commonAPIs';
import { dayKey } from '../src/services/stats/statsMath';
import { StatsApiError } from '../src/services/stats/statsErrors';
import { getExportRows, getInsights, getPeriodStats, getReportCard } from '../src/services/stats/statsRepository';

const answer = (data: unknown) =>
  (getApi as jest.Mock).mockImplementation((_url, onSuccess) => onSuccess({ succeeded: true, data }));
const lastUrl = () => (getApi as jest.Mock).mock.calls.slice(-1)[0][0] as string;

const overview = {
  days: [],
  metrics: { perfectDays: 3, totalCompleted: 20, completionRate: 66.7, dailyAverage: 1.5 },
  chart: Array.from({ length: 14 }, (_, i) => ({ key: `m${i}`, completed: 0, scheduled: 0 })),
  streak: { current: 1, longest: 2 },
  isEmpty: false,
};

describe('statsRepository', () => {
  beforeEach(() => jest.clearAllMocks());

  it('keeps month rates as returned, rounds other periods, and sends today', async () => {
    answer(overview);
    const month = await getPeriodStats('month', 0, null);
    expect(month.data.metrics.completionRate).toBe(66.7);
    expect(lastUrl()).toContain('Stats/overview?');
    expect(lastUrl()).toContain('group=day');
    expect(lastUrl()).toContain(`today=${dayKey(new Date())}`);
    expect((await getPeriodStats('week', 0, null)).data.metrics.completionRate).toBe(67);
    const all = await getPeriodStats('all', 0, '2025-01-01');
    expect(lastUrl()).toContain('group=month');
    expect(all.data.chart).toHaveLength(12);
  });

  it('maps insight keys and args to the shape the cards use', async () => {
    const habit = { id: 7, name: 'Read', color: null, valueTypeName: 'Minutes', isTimeBased: true };
    answer({
      strength: { overall: 50, habits: [{ habit, score: 50, change7d: 3, trend: 'up' }] },
      trend: { current: 50, previous: null, delta: null },
      weekdays: { days: [], best: null, worst: null },
      time: null,
      smart: { unlocked: true, daysTracked: 40, required: 7, items: [{ kind: 'slipping', args: { habit: 'Read', n: 4 } }] },
      correlations: { items: [] },
    });
    const range = { period: 'week' as const, offset: 0, start: '2026-12-06', end: '2026-12-12' };
    const { data } = await getInsights({ range } as any, null, 0);
    expect(data.smart.items).toEqual([{ kind: 'slipping', habitName: 'Read', weekday: undefined, value: 4 }]);
    expect(data.smart.daysTracked).toBe(7);
    expect(data.strength.habits[0].habit.color).toBeTruthy();
    expect(data.time).toBeNull();
  });

  it('hides the Pro part of the report from free users', async () => {
    const pro = { strength: 80, bestWeekday: 1, topHabit: 'Read', trendDelta: 5 };
    answer({ completionRate: 80, totalCompleted: 4, perfectDays: 1, currentStreak: 1, pro });
    expect((await getReportCard('week', null, false, 0)).data.pro.topHabit).toBeNull();
    expect((await getReportCard('week', null, true, 0)).data.pro).toEqual(pro);
  });

  it('turns server message keys into StatsApiError', async () => {
    (getApi as jest.Mock).mockImplementation((_url, _ok, onError) =>
      onError({ response: { data: { succeeded: false, messageKey: 'stats.errors.rangeTooLong' } } }),
    );
    await expect(getExportRows('2026-01-01', '2026-01-31')).rejects.toEqual(new StatsApiError('stats.errors.rangeTooLong'));
  });
});
