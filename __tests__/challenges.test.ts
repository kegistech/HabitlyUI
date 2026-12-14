jest.mock('../src/services/commonAPIs', () => ({
  getApi: jest.fn(),
  postApi: jest.fn(),
  putApi: jest.fn(),
  deleteApi: jest.fn(),
}));
jest.mock('../src/localization/i18n', () => ({
  __esModule: true,
  default: { t: (k: string) => k, exists: (k: string) => k !== 'challenges.errors.UNKNOWN_KEY' },
}));

import { deleteApi, getApi, postApi } from '../src/services/commonAPIs';
import {
  applyTodayValue,
  nextTodayValue,
  periodState,
  todayValueOf,
  trackBlock,
  validateChallenge,
} from '../src/services/challenges/challengeLogic';
import { challengeErrorText, ChallengeApiError, toChallengeError } from '../src/services/challenges/challengeErrors';
import {
  cancelChallenge,
  challengeToday,
  createChallenge,
  listChallenges,
  trackTask,
} from '../src/services/challenges/challengeRepository';
import type { ChallengeDetail, ChallengeInput } from '../src/services/challenges/types';

const today = '2026-12-14'; // a Monday

const input = (over: Partial<ChallengeInput> = {}): ChallengeInput => ({
  name: 'Be Healthy',
  description: '',
  startDate: today,
  endDate: '2027-01-12',
  frequency: 1,
  days: [1, 3, 5],
  tasks: [{ name: 'Walk', valueOfTask: 30, valueTypeId: 2 }],
  ...over,
});

const keys = (i: ChallengeInput, existing?: string) => validateChallenge(i, today, existing).map(e => e.key);

describe('validateChallenge (same rules as the API)', () => {
  it('accepts a valid challenge', () => {
    expect(keys(input())).toEqual([]);
  });

  it('checks name, dates, days and tasks', () => {
    expect(keys(input({ name: '  ' }))).toEqual(['CHALLENGE_NAME_REQUIRED']);
    expect(keys(input({ name: 'x'.repeat(101) }))).toEqual(['CHALLENGE_NAME_TOO_LONG']);
    expect(keys(input({ endDate: '2026-12-13' }))).toContain('INVALID_DATE_RANGE');
    expect(keys(input({ startDate: '2026-12-13', endDate: '2027-01-01' }))).toEqual(['START_DATE_IN_PAST']);
    expect(keys(input({ startDate: '2026-12-13', endDate: '2027-01-01' }), '2026-12-13')).toEqual([]);
    expect(keys(input({ endDate: '2027-12-15' }))).toEqual(['CHALLENGE_TOO_LONG']);
    expect(keys(input({ days: [] }))).toEqual(['DAYS_REQUIRED']);
    // Monday only, but the challenge runs Tuesday to Wednesday.
    expect(keys(input({ startDate: '2026-12-15', endDate: '2026-12-16', days: [1] }))).toEqual(['CHALLENGE_NO_PERIODS']);
    expect(keys(input({ frequency: 2, days: [] }))).toEqual([]);
    expect(keys(input({ tasks: [] }))).toEqual(['TASK_COUNT_INVALID']);
    expect(keys(input({ tasks: Array(11).fill({ name: 'a', valueOfTask: 1, valueTypeId: 1 }) }))).toEqual(['TASK_COUNT_INVALID']);
    expect(keys(input({ tasks: [{ name: '', valueOfTask: 1, valueTypeId: 1 }] }))).toEqual(['TASK_NAME_REQUIRED']);
    expect(keys(input({ tasks: [{ name: 'a', valueOfTask: 0, valueTypeId: 1 }] }))).toEqual(['INVALID_TASK_VALUE']);
  });
});

const detail = (over: Partial<ChallengeDetail> = {}): ChallengeDetail => ({
  id: 1,
  name: 'C',
  startDate: '2026-12-01',
  endDate: '2026-12-31',
  frequency: 1,
  days: [1],
  status: 2,
  phase: 'live',
  daysLeft: 17,
  daysToStart: 0,
  taskCount: 1,
  joinedCount: 3,
  trackingTodayCount: 1,
  isJoined: true,
  createdByName: 'HabitZest',
  isCreatedByAdmin: true,
  rejectionReason: null,
  description: null,
  tasks: [{ id: 9, name: 'Walk', valueOfTask: 30, valueTypeId: 2 }],
  currentPeriod: { start: today, end: today, label: 'daily' },
  myProgress: {
    isJoined: true,
    joinedOn: '2026-12-01',
    currentPeriodTasks: [{ taskId: 9, tracked: 10, target: 30, isDone: false }],
    completedPeriods: 1,
    eligiblePeriods: 2,
    completionRate: 50,
    currentStreak: 1,
    rank: null,
    isRanked: false,
    periodsToQualify: 1,
  },
  ...over,
});

describe('tracking rules', () => {
  it('blocks tracking with a reason', () => {
    expect(trackBlock(detail())).toBeNull();
    expect(trackBlock(detail({ status: 1 }))).toBe('pending');
    expect(trackBlock(detail({ phase: 'ended' }))).toBe('ended');
    expect(trackBlock(detail({ myProgress: null }))).toBe('notJoined');
    expect(trackBlock(detail({ currentPeriod: null }))).toBe('restDay');
    // Weekly without the API's todayValue cannot be tracked safely.
    expect(trackBlock(detail({ frequency: 2 }))).toBe('todayUnknown');
    const weekly = detail({ frequency: 2 });
    weekly.myProgress!.currentPeriodTasks[0].todayValue = 5;
    expect(trackBlock(weekly)).toBeNull();
  });

  it('computes the value to save for today', () => {
    const task = { valueTypeId: 2 as const };
    const progress = { taskId: 9, tracked: 25, target: 30, isDone: false, todayValue: 10 };
    expect(todayValueOf(1, progress)).toBe(25);
    expect(todayValueOf(2, progress)).toBe(10);
    expect(todayValueOf(3, { ...progress, todayValue: undefined })).toBeNull();
    expect(nextTodayValue(task, progress, 10, { delta: 5 })).toBe(15);
    expect(nextTodayValue(task, progress, 0, { delta: -5 })).toBe(0);
    expect(nextTodayValue(task, progress, 10, 'complete')).toBe(15);
    expect(nextTodayValue(task, progress, 1438, { delta: 5 })).toBe(1440);
    expect(applyTodayValue(progress, 10, 15)).toMatchObject({ tracked: 30, todayValue: 15, isDone: true });
  });
});

describe('history states', () => {
  const p = { start: '2026-12-10', end: '2026-12-10', isEligible: true, isBonus: false, isComplete: false, isOpen: false, tasks: [] };
  it('maps periods', () => {
    expect(periodState({ ...p, isComplete: true }, today)).toBe('complete');
    expect(periodState(p, today)).toBe('missed');
    expect(periodState({ ...p, start: today, end: today, isOpen: true }, today)).toBe('open');
    expect(periodState({ ...p, start: '2026-12-20', end: '2026-12-20' }, today)).toBe('future');
    expect(periodState({ ...p, isEligible: false }, today)).toBe('beforeJoin');
    expect(periodState({ ...p, isEligible: false, isBonus: true }, today)).toBe('beforeJoin');
  });
});

describe('challengeRepository', () => {
  beforeEach(() => jest.clearAllMocks());

  it('sends today on reads and unwraps data', async () => {
    (getApi as jest.Mock).mockImplementation((_url, ok) => ok({ succeeded: true, data: { items: [], page: 1, pageSize: 20, total: 0 } }));
    const page = await listChallenges('live', 1);
    expect(page.total).toBe(0);
    expect((getApi as jest.Mock).mock.calls[0][0]).toBe(`challenges?tab=live&page=1&pageSize=20&today=${challengeToday()}`);
  });

  it('posts a trimmed body with today; drops days unless Daily', async () => {
    (postApi as jest.Mock).mockImplementation((_url, _body, ok) => ok({ succeeded: true, data: { id: 1, status: 1, message: 'CHALLENGE_SUBMITTED_FOR_APPROVAL' } }));
    await createChallenge(input({ name: ' A ', frequency: 2, days: [1] }));
    const body = (postApi as jest.Mock).mock.calls[0][1];
    expect(body).toMatchObject({ name: 'A', description: null, frequency: 2, days: [], today: challengeToday() });
    await trackTask(1, 9, 15);
    expect((postApi as jest.Mock).mock.calls[1][0]).toBe('challenges/1/track');
    expect((postApi as jest.Mock).mock.calls[1][1]).toEqual({ taskId: 9, date: challengeToday(), value: 15, today: challengeToday() });
  });

  it('cancels with DELETE and today', async () => {
    (deleteApi as jest.Mock).mockImplementation((_url, _id, ok) => ok({ succeeded: true, data: { id: 3, status: 4 } }));
    await cancelChallenge(3);
    expect((deleteApi as jest.Mock).mock.calls[0].slice(0, 2)).toEqual(['challenges', `3?today=${challengeToday()}`]);
  });

  it('turns API errors into message keys', async () => {
    (getApi as jest.Mock).mockImplementation((_url, _ok, fail) =>
      fail({ isAxiosError: true, response: { status: 409, data: { succeeded: false, message: 'CHALLENGE_LOCKED', messageKey: 'CHALLENGE_LOCKED', messageArgs: { id: 3 } } } }),
    );
    await expect(listChallenges('live', 1)).rejects.toMatchObject({ messageKey: 'CHALLENGE_LOCKED', status: 409, args: { id: 3 } });
    expect(toChallengeError({ isAxiosError: true, request: {} }).messageKey).toBe('OFFLINE');
    expect(challengeErrorText(new ChallengeApiError('CHALLENGE_LOCKED'))).toBe('challenges.errors.CHALLENGE_LOCKED');
    expect(challengeErrorText(new ChallengeApiError('UNKNOWN_KEY'))).toBe('challenges.errors.GENERIC');
  });
});
