/**
 * challengeRepository: the only place that calls `api/challenges`. API calls only, no caching and no
 * offline queue (an offline call fails with `OFFLINE` and the screen offers a retry).
 * Every call that the API accepts it on sends `today` = the user's local date (yyyy-MM-dd).
 * No Pro check here: viewing and joining are free; the API checks admin rights itself.
 */
import { deleteApi, getApi, postApi, putApi } from '../commonAPIs';
import { challengesAPI } from '../apiendpoints';
import { dayKey } from '../stats/statsMath';
import { toChallengeError } from './challengeErrors';
import type {
  ChallengeDetail,
  ChallengeInput,
  ChallengeListItem,
  ChallengeSaved,
  ChallengeStats,
  ChallengeStatusResult,
  ChallengeTab,
  DayKey,
  JoinResult,
  Leaderboard,
  Page,
  Participant,
  PeriodProgress,
  TrackResult,
} from './types';

/** The user's local date. */
export const challengeToday = (): DayKey => dayKey(new Date());

type Envelope<T> = { succeeded?: boolean; data?: T; message?: string; messageKey?: string };

const unwrap =
  <T>(resolve: (v: T) => void, reject: (e: unknown) => void) =>
  (res: Envelope<T>) => {
    if (res?.succeeded && res.data !== undefined && res.data !== null) {
      resolve(res.data);
    } else {
      reject(toChallengeError(res));
    }
  };

const query = (params: Record<string, string | number | undefined>) =>
  Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join('&');

const get = <T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> =>
  new Promise((resolve, reject) => {
    getApi(`${challengesAPI}${path}?${query({ ...params, today: challengeToday() })}`, unwrap(resolve, reject), (e: unknown) =>
      reject(toChallengeError(e)),
    );
  });

const post = <T>(path: string, body: object): Promise<T> =>
  new Promise((resolve, reject) => {
    postApi(`${challengesAPI}${path}`, body, unwrap(resolve, reject), (e: unknown) => reject(toChallengeError(e)));
  });

const put = <T>(path: string, body: object): Promise<T> =>
  new Promise((resolve, reject) => {
    putApi(`${challengesAPI}${path}`, body, unwrap(resolve, reject), (e: unknown) => reject(toChallengeError(e)));
  });

/** Trims texts and drops the weekdays of a Weekly / Monthly challenge (the API ignores them). */
const toBody = (input: ChallengeInput) => ({
  name: input.name.trim(),
  description: input.description.trim() || null,
  startDate: input.startDate,
  endDate: input.endDate,
  frequency: input.frequency,
  days: input.frequency === 1 ? [...input.days].sort((a, b) => a - b) : [],
  tasks: input.tasks.map(t => ({ name: t.name.trim(), valueOfTask: t.valueOfTask, valueTypeId: t.valueTypeId })),
  today: challengeToday(),
});

export const listChallenges = (tab: ChallengeTab, page: number, pageSize = 20) =>
  get<Page<ChallengeListItem>>('', { tab, page, pageSize });

export const getChallenge = (id: number) => get<ChallengeDetail>(`/${id}`);

export const createChallenge = (input: ChallengeInput) => post<ChallengeSaved>('', toBody(input));

export const updateChallenge = (id: number, input: ChallengeInput) => put<ChallengeSaved>(`/${id}`, toBody(input));

/** Soft cancel (creator while Pending / Rejected, or admin). */
export const cancelChallenge = (id: number): Promise<ChallengeStatusResult> =>
  new Promise((resolve, reject) => {
    deleteApi(challengesAPI, `${id}?today=${challengeToday()}`, unwrap(resolve, reject), (e: unknown) =>
      reject(toChallengeError(e)),
    );
  });

export const approveChallenge = (id: number) => post<ChallengeStatusResult>(`/${id}/approve`, {});

export const rejectChallenge = (id: number, reason: string) =>
  post<ChallengeStatusResult>(`/${id}/reject`, { reason: reason.trim() });

export const joinChallenge = (id: number) => post<JoinResult>(`/${id}/join`, { today: challengeToday() });

export const leaveChallenge = (id: number) => post<{ joined: boolean }>(`/${id}/leave`, { today: challengeToday() });

/** Saves the value of one task for one date (replaces that date's value; 0 = undo). */
export const trackTask = (id: number, taskId: number, value: number, date: DayKey = challengeToday()) =>
  post<TrackResult>(`/${id}/track`, { taskId, date, value, today: challengeToday() });

export const getMyProgress = async (id: number, from?: DayKey, to?: DayKey) =>
  (await get<{ periods: PeriodProgress[] }>(`/${id}/my-progress`, { from, to })).periods ?? [];

export const getLeaderboard = (id: number, top = 10) => get<Leaderboard>(`/${id}/leaderboard`, { top });

/** Admin only. */
export const getParticipants = (id: number, page: number, search: string, pageSize = 50) =>
  get<Page<Participant>>(`/${id}/participants`, { page, pageSize, search: search.trim() || undefined });

export const getChallengeStats = (id: number) => get<ChallengeStats>(`/${id}/stats`);
