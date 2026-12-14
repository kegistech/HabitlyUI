/** Labels of the Challenges screens (all through i18n; dates in the app language). */
import type { TFunction } from 'i18next';
import { formatDay } from '../stats/statsFormat';
import { palette, type Status } from '../../styles/designTokens';
import type { ChallengeFrequency, ChallengeListItem, ChallengeStatus } from '../../services/challenges/types';

const FREQUENCY_KEYS: Record<ChallengeFrequency, string> = {
  1: 'challenges.frequency.daily',
  2: 'challenges.frequency.weekly',
  3: 'challenges.frequency.monthly',
};

export const frequencyLabel = (t: TFunction, f: ChallengeFrequency) => String(t(FREQUENCY_KEYS[f] ?? FREQUENCY_KEYS[1]));

/** Accent of the frequency chip. */
export const frequencyColor = (f: ChallengeFrequency) =>
  f === 1 ? palette.brandStart : f === 2 ? palette.defaultAccent : palette.warning;

/** "12 Dec – 10 Jan 2027". */
export const dateRange = (start: string, end: string, locale: string) =>
  `${formatDay(start, locale, start.slice(0, 4) !== end.slice(0, 4))} – ${formatDay(end, locale, true)}`;

/** "5 days left", "Starts in 3 days", "Ended". */
export const timeLabel = (t: TFunction, item: Pick<ChallengeListItem, 'phase' | 'daysLeft' | 'daysToStart'>) => {
  if (item.phase === 'upcoming') {
    return String(t('challenges.card.startsIn', { count: item.daysToStart }));
  }
  if (item.phase === 'ended') {
    return String(t('challenges.card.ended'));
  }
  return item.daysLeft === 0 ? String(t('challenges.card.lastDay')) : String(t('challenges.card.daysLeft', { count: item.daysLeft }));
};

export const statusInfo = (t: TFunction, s: ChallengeStatus): { label: string; status: Status } => {
  switch (s) {
    case 1:
      return { label: String(t('challenges.status.pending')), status: 'warning' };
    case 2:
      return { label: String(t('challenges.status.approved')), status: 'success' };
    case 3:
      return { label: String(t('challenges.status.rejected')), status: 'error' };
    default:
      return { label: String(t('challenges.status.cancelled')), status: 'info' };
  }
};

/** "30 min" / "8 times". */
export const targetLabel = (t: TFunction, value: number, valueTypeId: number) =>
  String(t(valueTypeId === 2 ? 'challenges.unit.minutesValue' : 'challenges.unit.timesValue', { count: value }));

export const rankMedal = (rank: number) => (rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : null);
