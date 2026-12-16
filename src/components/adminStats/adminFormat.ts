/** English-only formatting for the admin screens (admin screens are not translated). */
import { accents, palette } from '../../styles/designTokens';
import type { DayKey } from '../../services/adminStats/types';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Same iOS / Android colours everywhere on the admin screen. */
export const PLATFORM_COLORS = { ios: accents.default, android: palette.success, unknown: palette.textMuted } as const;
export const PLATFORM_NAMES = { ios: 'iOS', android: 'Android', unknown: 'Unknown' } as const;

const parts = (key: DayKey) => {
  const [y, m, d] = key.split('-').map(Number);
  // Local noon: no day shift across time zones or DST.
  return { date: new Date(y, (m || 1) - 1, d || 1, 12), m: (m || 1) - 1, d: d || 1 };
};

/** "Tue" */
export const shortWeekday = (key: DayKey) => WEEKDAYS[parts(key).date.getDay()];
/** "16" */
export const dayNumber = (key: DayKey) => String(parts(key).d);
/** "Dec 16" */
export const shortDate = (key: DayKey) => {
  const p = parts(key);
  return `${MONTHS[p.m]} ${p.d}`;
};
/** "Tue, Dec 16" */
export const longDate = (key: DayKey) => `${shortWeekday(key)}, ${shortDate(key)}`;

/** 12345 -> "12,345" */
export const formatInt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** 1 decimal, without a trailing ".0" (12.5 -> "12.5", 12 -> "12"). */
export const formatDecimal = (n: number) => (Math.round(n * 10) / 10).toString();

export type Trend = 'up' | 'down' | 'flat';
export const trendOf = (n: number): Trend => (n > 0 ? 'up' : n < 0 ? 'down' : 'flat');

/** +3 / −2 / 0 (with a real minus sign). */
export const signed = (n: number, decimals = false) => {
  const abs = decimals ? formatDecimal(Math.abs(n)) : formatInt(Math.abs(n));
  return n > 0 ? `+${abs}` : n < 0 ? `−${abs}` : abs;
};

/** Share of a total as a whole percent (0 when the total is 0). */
export const share = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0);
