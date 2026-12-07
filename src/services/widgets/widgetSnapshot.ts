/**
 * Widget snapshot: the only data shared with the native home/lock screen widgets.
 *
 * It contains exactly: Pro status, the local date, completed/total counts, the current streak,
 * today's habits (id, name, icon, colour, status), weekly progress and the theme colours,
 * plus three technical fields (version, updatedAt, utcOffsetMinutes) that let the widgets reject
 * old or wrong-day data.
 *
 * Nothing here calculates progress or streaks: every value is copied from the existing server
 * responses (`Habit/list-by-date`, `Habit/stats`) that the Today and Stats screens already use.
 * The native readers (ios/Shared/WidgetSnapshot.swift, android/.../widget/WidgetSnapshotStore.kt)
 * must be kept in step with this file.
 */
import { accentOf, colors } from '../../styles/theme';

export const WIDGET_SNAPSHOT_VERSION = 1;

/** Most habits a widget can show; keeps the shared payload small. */
const MAX_HABITS = 20;
const MAX_NAME_LENGTH = 80;

export type WidgetHabitStatus = 'done' | 'partial' | 'pending';
/** Same icons as the Today habit card: Activity, or CheckCircle2 once completed. */
export type WidgetHabitIcon = 'activity' | 'check';

export interface WidgetHabit {
  id: number;
  name: string;
  icon: WidgetHabitIcon;
  /** Habit accent colour, resolved the same way as the Today card (`accentOf`). */
  color: string;
  status: WidgetHabitStatus;
}

export interface WidgetWeekDay {
  /** Local date, `YYYY-MM-DD`. */
  date: string;
  completed: number;
  total: number;
  /** As returned by `Habit/stats`: 0 none, 1 some, 2 all complete. */
  status: 0 | 1 | 2;
}

export interface WidgetTheme {
  mode: 'dark';
  background: string;
  card: string;
  cardEnd: string;
  textPrimary: string;
  textSecondary: string;
  success: string;
  accent: string;
  brandStart: string;
  brandEnd: string;
}

export interface WidgetSnapshot {
  version: number;
  /** When the snapshot was built (UTC ISO string). */
  updatedAt: string;
  /** The local calendar day the habits and counts belong to, `YYYY-MM-DD`. */
  date: string;
  /** Device UTC offset when the snapshot was built; a change means the day may differ. */
  utcOffsetMinutes: number;
  isPro: boolean;
  completedCount: number;
  totalCount: number;
  /** `null` when the streak could not be loaded. */
  currentStreak: number | null;
  habits: WidgetHabit[];
  /** Sunday to Saturday of the current week (like the Today week strip); empty if unavailable. */
  weeklyProgress: WidgetWeekDay[];
  theme: WidgetTheme;
}

/** Shapes of the existing API responses (fields used here only). */
export interface ApiHabit {
  id: number;
  name: string;
  colorCode?: string;
  completedValue?: number;
  isCompleted?: boolean;
}

export interface ApiCalendarDay {
  dayNumber: number;
  completionStatus: number;
  totalScheduledHabits: number;
  completedHabitsCount: number;
}

export interface ApiMonthStats {
  month: number;
  year: number;
  calendarDays?: ApiCalendarDay[];
  currentStreak?: number;
}

const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

/** Local calendar day as `YYYY-MM-DD` (device time zone). */
export const localDayKey = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Sunday to Saturday of the week containing `d`, the same week the Today strip shows. */
export const currentWeekDates = (d: Date): Date[] => {
  const sunday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay());
  return Array.from({ length: 7 }, (_, i) => new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + i));
};

/** The (year, month) pairs the current week touches; usually one, two at a month boundary. */
export const monthsForWeek = (d: Date): { year: number; month: number }[] => {
  const seen = new Map<string, { year: number; month: number }>();
  currentWeekDates(d).forEach((day) => {
    const key = `${day.getFullYear()}-${day.getMonth() + 1}`;
    if (!seen.has(key)) {
      seen.set(key, { year: day.getFullYear(), month: day.getMonth() + 1 });
    }
  });
  return Array.from(seen.values());
};

export const widgetTheme = (): WidgetTheme => ({
  mode: 'dark',
  background: colors.bg,
  card: colors.card,
  cardEnd: colors.cardGradientEnd,
  textPrimary: colors.textPrimary,
  textSecondary: colors.textSecondary,
  success: colors.success,
  accent: colors.defaultAccent,
  brandStart: colors.brandStart,
  brandEnd: colors.brandEnd,
});

const safeInt = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0);

const toWidgetHabit = (h: ApiHabit): WidgetHabit => {
  const done = h.isCompleted === true;
  return {
    id: safeInt(h.id),
    name: String(h.name ?? '').slice(0, MAX_NAME_LENGTH),
    icon: done ? 'check' : 'activity',
    color: accentOf(h.colorCode),
    // Server values only: `isCompleted` from the API, "partial" when some progress is logged.
    status: done ? 'done' : safeInt(h.completedValue) > 0 ? 'partial' : 'pending',
  };
};

const toWeek = (requestDate: Date, stats: ApiMonthStats[]): WidgetWeekDay[] => {
  if (stats.length === 0) {
    return [];
  }
  const days: WidgetWeekDay[] = [];
  for (const day of currentWeekDates(requestDate)) {
    const month = stats.find((s) => s.year === day.getFullYear() && s.month === day.getMonth() + 1);
    const entry = month?.calendarDays?.find((c) => c.dayNumber === day.getDate());
    if (!month) {
      // A month in this week failed to load: report nothing rather than a half-empty week.
      return [];
    }
    const status = entry?.completionStatus;
    days.push({
      date: localDayKey(day),
      completed: safeInt(entry?.completedHabitsCount),
      total: safeInt(entry?.totalScheduledHabits),
      status: status === 1 || status === 2 ? status : 0,
    });
  }
  return days;
};

interface BuildInput {
  /** The exact moment used for the `list-by-date` request; its local day becomes `date`. */
  requestDate: Date;
  isPro: boolean;
  habits: ApiHabit[];
  /** `Habit/stats` responses for the months of the current week (may be empty on failure). */
  stats: ApiMonthStats[];
}

export const buildSnapshot = ({ requestDate, isPro, habits, stats }: BuildInput): WidgetSnapshot => {
  const base = {
    version: WIDGET_SNAPSHOT_VERSION,
    updatedAt: new Date().toISOString(),
    date: localDayKey(requestDate),
    utcOffsetMinutes: -requestDate.getTimezoneOffset(),
    isPro,
    theme: widgetTheme(),
  };

  // Non-Pro users see a locked widget, so no habit data is shared with it.
  if (!isPro) {
    return { ...base, completedCount: 0, totalCount: 0, currentStreak: null, habits: [], weeklyProgress: [] };
  }

  const list = Array.isArray(habits) ? habits : [];
  const currentMonth = stats.find((s) => s.year === requestDate.getFullYear() && s.month === requestDate.getMonth() + 1);
  const streak = currentMonth?.currentStreak;

  return {
    ...base,
    // Same counting as the Today screen's "perfect day" check: habits with `isCompleted`.
    completedCount: list.filter((h) => h.isCompleted === true).length,
    totalCount: list.length,
    currentStreak: typeof streak === 'number' && Number.isFinite(streak) ? Math.max(0, Math.round(streak)) : null,
    habits: list.slice(0, MAX_HABITS).map(toWidgetHabit),
    weeklyProgress: toWeek(requestDate, stats),
  };
};

/** Copy of a snapshot with only the Pro flag changed (used when a refresh fails but Pro changed). */
export const withProStatus = (snapshot: WidgetSnapshot, isPro: boolean): WidgetSnapshot =>
  isPro
    ? { ...snapshot, isPro }
    : { ...snapshot, isPro, completedCount: 0, totalCount: 0, currentStreak: null, habits: [], weeklyProgress: [] };
