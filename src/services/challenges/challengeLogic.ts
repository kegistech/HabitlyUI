/**
 * Pure rules of the Challenges screens (no React, no API): form validation that matches the API's
 * ChallengeValidator, tracking rules for the task checklist and the state of each history period.
 * Validation returns the same message keys as the API, so both are shown with the same text.
 */
import { addDays, daysBetween, parseDayKey } from '../stats/statsMath';
import type {
  ChallengeDetail,
  ChallengeFrequency,
  ChallengeInput,
  ChallengeTask,
  ChallengeTaskProgress,
  DayKey,
  PeriodProgress,
} from './types';

/** Same limits as the API (`ChallengeLimits`). */
export const LIMITS = {
  nameMax: 100,
  descriptionMax: 500,
  taskNameMax: 100,
  rejectionReasonMax: 300,
  minTasks: 1,
  maxTasks: 10,
  maxDurationDays: 366,
  maxTargetValue: 100000,
  maxMinutesPerDay: 1440,
  maxTimesPerDay: 10000,
  minPeriodsToRank: 3,
} as const;

// region Validation

export interface ValidationError {
  /** API message key, e.g. CHALLENGE_NAME_REQUIRED. */
  key: string;
  /** Field the error belongs to: name, description, startDate, endDate, days, tasks, or `task:<index>`. */
  field: string;
  args?: Record<string, number>;
}

/**
 * Checks a create / edit form like the API does. `existingStart` (edit) allows keeping a start date
 * that is now in the past. Returns every error (the form shows each next to its field).
 */
export const validateChallenge = (input: ChallengeInput, today: DayKey, existingStart?: DayKey): ValidationError[] => {
  const errors: ValidationError[] = [];
  const name = input.name.trim();
  if (!name) {
    errors.push({ key: 'CHALLENGE_NAME_REQUIRED', field: 'name' });
  } else if (name.length > LIMITS.nameMax) {
    errors.push({ key: 'CHALLENGE_NAME_TOO_LONG', field: 'name', args: { max: LIMITS.nameMax } });
  }
  if (input.description.trim().length > LIMITS.descriptionMax) {
    errors.push({ key: 'CHALLENGE_DESCRIPTION_TOO_LONG', field: 'description', args: { max: LIMITS.descriptionMax } });
  }

  const { startDate: start, endDate: end } = input;
  if (end < start) {
    errors.push({ key: 'INVALID_DATE_RANGE', field: 'endDate' });
  } else if (daysBetween(start, end) + 1 > LIMITS.maxDurationDays) {
    errors.push({ key: 'CHALLENGE_TOO_LONG', field: 'endDate', args: { max: LIMITS.maxDurationDays } });
  }
  if (start < today && start !== existingStart) {
    errors.push({ key: 'START_DATE_IN_PAST', field: 'startDate' });
  }

  if (input.frequency === 1) {
    if (input.days.length === 0) {
      errors.push({ key: 'DAYS_REQUIRED', field: 'days' });
    } else if (end >= start && !hasScheduledDay(start, end, input.days)) {
      errors.push({ key: 'CHALLENGE_NO_PERIODS', field: 'days' });
    }
  }

  if (input.tasks.length < LIMITS.minTasks || input.tasks.length > LIMITS.maxTasks) {
    errors.push({ key: 'TASK_COUNT_INVALID', field: 'tasks', args: { min: LIMITS.minTasks, max: LIMITS.maxTasks } });
  }
  input.tasks.forEach((task, i) => {
    const taskName = task.name.trim();
    if (!taskName) {
      errors.push({ key: 'TASK_NAME_REQUIRED', field: `task:${i}` });
    } else if (taskName.length > LIMITS.taskNameMax) {
      errors.push({ key: 'TASK_NAME_TOO_LONG', field: `task:${i}`, args: { max: LIMITS.taskNameMax } });
    } else if (!(task.valueOfTask > 0) || task.valueOfTask > LIMITS.maxTargetValue) {
      errors.push({ key: 'INVALID_TASK_VALUE', field: `task:${i}`, args: { max: LIMITS.maxTargetValue } });
    }
  });
  return errors;
};

/** True when at least one date from start to end falls on one of the weekdays (0 = Sunday). */
export const hasScheduledDay = (start: DayKey, end: DayKey, days: number[]) => {
  const span = Math.min(daysBetween(start, end), 6);
  for (let i = 0; i <= span; i++) {
    if (days.includes(parseDayKey(addDays(start, i)).getDay())) {
      return true;
    }
  }
  return false;
};

// endregion

// region Tracking

/** One tap of +/-: 1 for times, 5 minutes for minutes. */
export const trackStep = (task: Pick<ChallengeTask, 'valueTypeId'>) => (task.valueTypeId === 2 ? 5 : 1);

/** Highest value one date may hold (the API's per-day limit). */
export const maxDayValue = (task: Pick<ChallengeTask, 'valueTypeId'>) =>
  task.valueTypeId === 2 ? LIMITS.maxMinutesPerDay : LIMITS.maxTimesPerDay;

export type TrackBlock =
  | 'notJoined'
  | 'pending'
  | 'notApproved'
  | 'upcoming'
  | 'ended'
  | 'restDay'
  | 'todayUnknown'
  | null;

/** Why the checklist cannot be tracked today, or null when it can. */
export const trackBlock = (detail: ChallengeDetail): TrackBlock => {
  if (detail.status === 1) {
    return 'pending';
  }
  if (detail.status !== 2) {
    return 'notApproved';
  }
  if (detail.phase === 'upcoming') {
    return 'upcoming';
  }
  if (detail.phase === 'ended') {
    return 'ended';
  }
  if (!detail.myProgress) {
    return 'notJoined';
  }
  if (!detail.currentPeriod) {
    return 'restDay';
  }
  if (detail.frequency !== 1 && detail.myProgress.currentPeriodTasks.some(p => typeof p.todayValue !== 'number')) {
    return 'todayUnknown';
  }
  return null;
};

/** Today's own value of a task: the period sum for Daily (one-day periods), else the API's todayValue. */
export const todayValueOf = (frequency: ChallengeFrequency, progress: ChallengeTaskProgress): number | null =>
  frequency === 1 ? progress.tracked : typeof progress.todayValue === 'number' ? progress.todayValue : null;

/**
 * The value to save for today after a tap. `delta` = +step / -step; `complete` = fill up to the target.
 * Never below 0, never above the per-day limit.
 */
export const nextTodayValue = (
  task: Pick<ChallengeTask, 'valueTypeId'>,
  progress: Pick<ChallengeTaskProgress, 'tracked' | 'target'>,
  today: number,
  action: { delta: number } | 'complete',
): number => {
  const raw = action === 'complete' ? today + Math.max(0, progress.target - progress.tracked) : today + action.delta;
  return Math.max(0, Math.min(maxDayValue(task), raw));
};

/** Applies a new value for today to the period's progress (optimistic update). */
export const applyTodayValue = (progress: ChallengeTaskProgress, today: number, next: number): ChallengeTaskProgress => {
  const tracked = Math.max(0, progress.tracked - today + next);
  return { ...progress, tracked, todayValue: next, isDone: tracked >= progress.target };
};

// endregion

// region History

export type PeriodState = 'complete' | 'missed' | 'open' | 'future' | 'beforeJoin';

/**
 * State of one /my-progress period. Before joining (and a missed period that was already running
 * when the user joined) is not counted, so it is greyed out like a future period.
 */
export const periodState = (p: PeriodProgress, today: DayKey): PeriodState => {
  if (p.start > today) {
    return 'future';
  }
  if (p.isComplete) {
    return 'complete';
  }
  if (!p.isEligible && !p.isBonus) {
    return 'beforeJoin';
  }
  if (p.isOpen) {
    return 'open';
  }
  return p.isBonus ? 'beforeJoin' : 'missed';
};

// endregion

/** Days a Daily challenge runs on, Sunday first, as 7 flags. */
export const weekdayFlags = (days: number[]) => [0, 1, 2, 3, 4, 5, 6].map(d => days.includes(d));

/** Completion % shown as a whole number. */
export const percent = (n: number) => `${Math.round(n)}%`;
