const store: Record<string, string> = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (k: string) => store[k] ?? null),
  setItem: jest.fn(async (k: string, v: string) => {
    store[k] = v;
  }),
  removeItem: jest.fn(async (k: string) => {
    delete store[k];
  }),
}));
jest.mock('../src/services/commonAPIs', () => ({
  getApi: jest.fn(),
  postApi: jest.fn(),
}));

import { Platform } from 'react-native';
import { getApi, postApi } from '../src/services/commonAPIs';
import { getAdminStatsOverview, toAdminStatsError, tzOffsetMinutes } from '../src/services/adminStats/adminStatsRepository';
import { ACTIVITY_PING_KEY, pingActivityIfNeeded } from '../src/services/activity/activityPing';
import { formatInt, longDate, share, signed } from '../src/components/adminStats/adminFormat';
import { isAdminStatsUser } from '../src/config/statsAccess';
import { APP_VERSION } from '../src/config/appVersion';

const getMock = getApi as jest.Mock;
const postMock = postApi as jest.Mock;

const overview = {
  from: '2026-12-10',
  to: '2026-12-16',
  days: 7,
  summary: {
    totalUsers: 100,
    registeredInRange: 10,
    registeredPrevRange: 8,
    registeredGrowthPercent: 25,
    activeToday: 5,
    activeYesterday: 4,
    avgDailyActive: 4.3,
    activeGrowthPercent: -3.2,
    habitsAddedInRange: 12,
    trackingEntriesInRange: 40,
  },
  registrations: [{ date: '2026-12-16', count: 2 }],
  activeUsers: [{ date: '2026-12-16', count: 5 }],
  platform: { registrations: [], active: [], totals: { ios: { registered: 1, activeToday: 1 }, android: { registered: 1, activeToday: 4 }, unknown: { registered: 0, activeToday: 0 } } },
  habits: [],
};

beforeEach(() => {
  jest.clearAllMocks();
  Object.keys(store).forEach(k => delete store[k]);
});

describe('adminStatsRepository', () => {
  it('sends days, the local today and the offset ahead of UTC, and reads the unwrapped body', async () => {
    getMock.mockImplementation((_url, ok) => ok(overview));
    const now = new Date(2026, 11, 16, 10);
    const data = await getAdminStatsOverview(7, now);
    expect(data.summary.totalUsers).toBe(100);
    const [url, , , params] = getMock.mock.calls[0];
    expect(url).toBe('admin/stats/overview');
    expect(params).toEqual({ days: 7, today: '2026-12-16', tzOffsetMinutes: -now.getTimezoneOffset() });
  });

  it('also accepts the usual { succeeded, data } envelope', async () => {
    getMock.mockImplementation((_url, ok) => ok({ succeeded: true, data: overview }));
    expect((await getAdminStatsOverview()).to).toBe('2026-12-16');
  });

  it('maps 403 to forbidden, no response to offline, other errors to server', async () => {
    getMock.mockImplementation((_url, _ok, fail) => fail({ response: { status: 403, data: { messageKey: 'FORBIDDEN' } } }));
    await expect(getAdminStatsOverview()).rejects.toMatchObject({ kind: 'forbidden', status: 403 });
    expect(toAdminStatsError(new Error('Network Error')).kind).toBe('offline');
    expect(toAdminStatsError({ response: { status: 400, data: { messageKey: 'INVALID_RANGE' } } })).toMatchObject({
      kind: 'server',
      messageKey: 'INVALID_RANGE',
    });
  });

  it('keeps the offset inside the API limits', () => {
    expect(tzOffsetMinutes({ getTimezoneOffset: () => -330 } as Date)).toBe(330);
    expect(tzOffsetMinutes({ getTimezoneOffset: () => 300 } as Date)).toBe(-300);
    expect(tzOffsetMinutes({ getTimezoneOffset: () => -900 } as Date)).toBe(840);
  });
});

describe('activity ping', () => {
  const now = new Date(2026, 11, 16, 9);

  it('does nothing when signed out', async () => {
    await pingActivityIfNeeded(now);
    expect(postMock).not.toHaveBeenCalled();
  });

  it('pings once per local day and user, with platform, version and today', async () => {
    store.Token = 't';
    store.id = '7';
    postMock.mockImplementation((_url, _body, ok) => ok({ ok: true }));
    await pingActivityIfNeeded(now);
    await pingActivityIfNeeded(now);
    expect(postMock).toHaveBeenCalledTimes(1);
    expect(postMock.mock.calls[0][0]).toBe('activity/ping');
    expect(postMock.mock.calls[0][1]).toEqual({ platform: Platform.OS, appVersion: APP_VERSION, today: '2026-12-16' });
    expect(store[ACTIVITY_PING_KEY]).toBe('7|2026-12-16');

    await pingActivityIfNeeded(new Date(2026, 11, 17, 9));
    store.id = '8';
    await pingActivityIfNeeded(new Date(2026, 11, 17, 10));
    expect(postMock).toHaveBeenCalledTimes(3);
  });

  it('does not remember a failed ping, so it is tried again', async () => {
    store.Token = 't';
    store.id = '7';
    postMock.mockImplementationOnce((_url, _body, _ok, fail) => fail(new Error('offline')));
    await pingActivityIfNeeded(now);
    expect(store[ACTIVITY_PING_KEY]).toBeUndefined();
    postMock.mockImplementationOnce((_url, _body, ok) => ok({ ok: true }));
    await pingActivityIfNeeded(now);
    expect(store[ACTIVITY_PING_KEY]).toBe('7|2026-12-16');
  });

  it('shares one request between calls at the same moment', async () => {
    store.Token = 't';
    postMock.mockImplementation((_url, _body, ok) => setTimeout(() => ok({ ok: true }), 5));
    await Promise.all([pingActivityIfNeeded(now), pingActivityIfNeeded(now)]);
    expect(postMock).toHaveBeenCalledTimes(1);
  });
});

describe('admin formatting and access', () => {
  it('formats numbers, changes, shares and dates in English', () => {
    expect(formatInt(12345)).toBe('12,345');
    expect(signed(3)).toBe('+3');
    expect(signed(-2)).toBe('−2');
    expect(signed(12.46, true)).toBe('+12.5');
    expect(share(1, 3)).toBe(33);
    expect(share(1, 0)).toBe(0);
    expect(longDate('2026-12-16')).toBe('Wed, Dec 16');
  });

  it('shows the entry only to the admin ids', () => {
    expect(isAdminStatsUser('5')).toBe(true);
    expect(isAdminStatsUser(5)).toBe(true);
    expect(isAdminStatsUser('1')).toBe(false);
    expect(isAdminStatsUser(null)).toBe(false);
  });
});
