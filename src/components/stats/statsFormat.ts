// Date and number formatting for the Stats screens, in the app language (i18n.language).
// Falls back to English names if the phone cannot format a locale.
import type { TFunction } from 'i18next';

import { parseDayKey } from '../../services/stats/statsMath';
import type { DayKey, PeriodRange } from '../../services/stats/types';

const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const EN_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const safe = (fn: () => string, fallback: () => string) => {
  try {
    return fn();
  } catch {
    return fallback();
  }
};

export const formatDay = (key: DayKey, locale: string, withYear = false) => {
  const d = parseDayKey(key);
  return safe(
    () => d.toLocaleDateString(locale, withYear ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' }),
    () => `${EN_MONTHS[d.getMonth()]} ${d.getDate()}${withYear ? `, ${d.getFullYear()}` : ''}`,
  );
};

export const formatLongDay = (key: DayKey, locale: string) => {
  const d = parseDayKey(key);
  return safe(
    () => d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }),
    () => `${EN_DAYS[d.getDay()]}, ${EN_MONTHS[d.getMonth()]} ${d.getDate()}`,
  );
};

export const formatMonthYear = (year: number, month: number, locale: string) => {
  const d = new Date(year, month - 1, 1, 12);
  return safe(
    () => d.toLocaleDateString(locale, { month: 'long', year: 'numeric' }),
    () => `${EN_MONTHS[month - 1]} ${year}`,
  );
};

/** Short month name for a `YYYY-MM` chart key. */
export const formatMonthShort = (monthKey: string, locale: string) => {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1, 12);
  return safe(() => d.toLocaleDateString(locale, { month: 'short' }), () => EN_MONTHS[m - 1]);
};

/** Weekday name (0 = Sunday); `narrow` gives one letter for chart labels. */
export const weekdayName = (weekday: number, locale: string, style: 'long' | 'short' | 'narrow' = 'long') => {
  // 2026-12-06 is a Sunday.
  const d = new Date(2026, 11, 6 + weekday, 12);
  return safe(
    () => d.toLocaleDateString(locale, { weekday: style }),
    () => (style === 'long' ? EN_DAYS[weekday] : EN_DAYS[weekday].slice(0, style === 'short' ? 3 : 1)),
  );
};

/** Title of a period: "Dec 6 – 12", "December 2026", "2026" or the all-time label. */
export const formatPeriodTitle = (range: PeriodRange, locale: string, allTimeLabel: string) => {
  if (range.period === 'all') {
    return allTimeLabel;
  }
  if (range.period === 'year') {
    return range.start.slice(0, 4);
  }
  if (range.period === 'month') {
    return formatMonthYear(Number(range.start.slice(0, 4)), Number(range.start.slice(5, 7)), locale);
  }
  const sameYear = range.start.slice(0, 4) === range.end.slice(0, 4);
  return `${formatDay(range.start, locale, !sameYear)} – ${formatDay(range.end, locale, true)}`;
};

export const formatNumber = (n: number, locale: string, digits = 0) =>
  safe(
    () => n.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }),
    () => n.toFixed(digits),
  );

/** "1 h 25 min" / "45 min" from translated unit templates. */
export const formatMinutes = (minutes: number, t: TFunction) => {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h > 0 ? t('stats.insights.time.hoursMinutes', { h, m }) : t('stats.insights.time.minutes', { m });
};

export const formatTime = (ms: number, locale: string) => {
  const d = new Date(ms);
  return safe(
    () => d.toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
    () => d.toISOString().slice(0, 16).replace('T', ' '),
  );
};
