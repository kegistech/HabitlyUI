/**
 * Hooks of the Challenges screens. Data comes only from challengeRepository (API calls).
 * Admin = the stored user id in CHALLENGE_ADMIN_USER_IDS (config/statsAccess.ts), same as the API.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { isChallengeAdmin } from '../../config/statsAccess';
import {
  getChallenge,
  getChallengeStats,
  getLeaderboard,
  getMyProgress,
  getParticipants,
  joinChallenge,
  leaveChallenge,
  listChallenges,
  trackTask,
} from '../../services/challenges/challengeRepository';
import { applyTodayValue, nextTodayValue, todayValueOf } from '../../services/challenges/challengeLogic';
import type { ChallengeDetail, ChallengeTab, ChallengeTask } from '../../services/challenges/types';
import { usePagedList, useResource } from './useResource';

export { usePagedList, useResource } from './useResource';

/** Whether the signed-in user is a Challenges admin (user id 5). */
export const useChallengeAdmin = () => {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('id')
      .then(id => active && setIsAdmin(isChallengeAdmin(id)))
      .catch(() => active && setIsAdmin(false));
    return () => {
      active = false;
    };
  }, []);
  return { isAdmin: isAdmin === true, loading: isAdmin === null };
};

export const useChallenges = (tab: ChallengeTab) => usePagedList(page => listChallenges(tab, page), [tab]);

/** Number of challenges waiting for approval (admin badge). */
export const usePendingCount = (enabled: boolean) =>
  useResource(enabled ? async () => (await listChallenges('pending', 1, 1)).total : null, [enabled]);

export const useLeaderboard = (id: number) => useResource(() => getLeaderboard(id, 10), [id]);

export const useMyProgress = (id: number, enabled: boolean) =>
  useResource(enabled ? () => getMyProgress(id) : null, [id, enabled]);

export const useChallengeStats = (id: number) => useResource(() => getChallengeStats(id), [id]);

/** Admin participants list; `search` is applied by the API. */
export const useParticipants = (id: number, search: string) =>
  usePagedList(page => getParticipants(id, page, search), [id, search]);

export type TrackAction = { delta: number } | 'complete';

/**
 * Challenge detail plus join / leave and optimistic task tracking.
 * A tap updates the checklist at once; the API answer replaces it, an error rolls it back.
 * One request per task at a time (the control is busy meanwhile).
 */
export const useChallengeDetail = (id: number) => {
  const resource = useResource(() => getChallenge(id), [id]);
  const { setData, reload } = resource;
  const [busyTasks, setBusyTasks] = useState<Set<number>>(new Set());
  const [joinBusy, setJoinBusy] = useState(false);
  const detailRef = useRef<ChallengeDetail | null>(null);
  detailRef.current = resource.data;

  const join = useCallback(async () => {
    setJoinBusy(true);
    try {
      await joinChallenge(id);
      await reload(true);
    } finally {
      setJoinBusy(false);
    }
  }, [id, reload]);

  const leave = useCallback(async () => {
    setJoinBusy(true);
    try {
      await leaveChallenge(id);
      await reload(true);
    } finally {
      setJoinBusy(false);
    }
  }, [id, reload]);

  /** Throws the API error after rolling back, so the screen can show it. */
  const track = useCallback(
    async (task: ChallengeTask, action: TrackAction) => {
      const detail = detailRef.current;
      const progress = detail?.myProgress?.currentPeriodTasks.find(p => p.taskId === task.id);
      if (!detail?.myProgress || !progress || busyTasks.has(task.id)) {
        return;
      }
      const today = todayValueOf(detail.frequency, progress);
      if (today === null) {
        return;
      }
      const next = nextTodayValue(task, progress, today, action);
      if (next === today) {
        return;
      }
      const patch = (fn: (d: ChallengeDetail) => ChallengeDetail) => setData(d => (d ? fn(d) : d));
      patch(d => ({
        ...d,
        myProgress: d.myProgress && {
          ...d.myProgress,
          currentPeriodTasks: d.myProgress.currentPeriodTasks.map(p => (p.taskId === task.id ? applyTodayValue(p, today, next) : p)),
        },
      }));
      setBusyTasks(s => new Set(s).add(task.id));
      try {
        const result = await trackTask(id, task.id, next);
        patch(d => ({
          ...d,
          myProgress: d.myProgress && {
            ...d.myProgress,
            completedPeriods: result.completedPeriods,
            currentStreak: result.currentStreak,
            currentPeriodTasks: d.myProgress.currentPeriodTasks.map(p =>
              p.taskId === task.id
                ? { ...p, tracked: result.tracked, target: result.target, isDone: result.isDone, todayValue: result.todayValue ?? next }
                : p,
            ),
          },
        }));
      } catch (e) {
        // Roll back this task only (another task may have been tracked meanwhile).
        patch(d => ({
          ...d,
          myProgress: d.myProgress && {
            ...d.myProgress,
            currentPeriodTasks: d.myProgress.currentPeriodTasks.map(p => (p.taskId === task.id ? progress : p)),
          },
        }));
        throw e;
      } finally {
        setBusyTasks(s => {
          const copy = new Set(s);
          copy.delete(task.id);
          return copy;
        });
      }
    },
    [busyTasks, id, setData],
  );

  return { ...resource, join, leave, joinBusy, track, busyTasks };
};
