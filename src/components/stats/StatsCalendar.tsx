import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card, Loader } from '../common';
import ScalePressable from '../ui/ScalePressable';
import MonthSwitcher from './MonthSwitcher';
import { formatLongDay, formatMonthYear } from './statsFormat';
import { palette, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import { dayKey, legendStatus } from '../../services/stats/statsMath';
import type { DayKey, DayStat, LegendStatus } from '../../services/stats/types';

const WEEK_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

interface Props {
  year: number;
  month: number;
  lookup: Map<DayKey, DayStat>;
  vacation: Set<DayKey>;
  loading: boolean;
  onPrev: () => void;
  onNext: () => void;
  onDayPress: (date: DayKey) => void;
}

/** Month calendar: complete / partial / missed / vacation, today outlined; tap a day for its habits. */
const StatsCalendar: React.FC<Props> = ({ year, month, lookup, vacation, loading, onPrev, onNext, onDayPress }) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language || 'en';
  const today = dayKey(new Date());
  const firstWeekday = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();

  const cells: React.ReactNode[] = [];
  for (let i = 0; i < firstWeekday; i++) {
    cells.push(<View key={`pad-${i}`} style={styles.cell} />);
  }
  for (let n = 1; n <= daysInMonth; n++) {
    const date = `${year}-${String(month).padStart(2, '0')}-${String(n).padStart(2, '0')}`;
    const day = lookup.get(date);
    const status = legendStatus(day, date, today, vacation);
    const statusLabel = status === 'none' || status === 'future' ? '' : `, ${t(`stats.legend.${status}`)}`;
    cells.push(
      <View key={date} style={styles.cell}>
        <ScalePressable
          onPress={() => onDayPress(date)}
          style={[styles.circle, circleStyle(status), date === today && styles.today]}
          accessibilityRole="button"
          accessibilityLabel={`${formatLongDay(date, locale)}${statusLabel}`}
          hitSlop={2}
        >
          <Text style={[styles.dayText, status === 'complete' && styles.dayTextOnSolid, status === 'future' && styles.dayTextFuture]}>{n}</Text>
        </ScalePressable>
      </View>,
    );
  }

  return (
    <Card style={styles.card}>
      <MonthSwitcher title={formatMonthYear(year, month, locale)} onPrev={onPrev} onNext={onNext} />
      <View style={styles.weekHeader}>
        {WEEK_KEYS.map(k => (
          <Text key={k} style={styles.weekDay} numberOfLines={1}>
            {t(`stats.daysOfWeek.${k}`)}
          </Text>
        ))}
      </View>
      {loading ? <Loader size="small" style={styles.loader} /> : <View style={styles.grid}>{cells}</View>}
      <View style={styles.legend}>
        {(['complete', 'partial', 'missed', 'vacation'] as LegendStatus[]).map(s => (
          <View key={s} style={styles.legendItem}>
            <View style={[styles.legendDot, circleStyle(s)]} />
            <Text style={styles.legendText}>{t(`stats.legend.${s}`)}</Text>
          </View>
        ))}
      </View>
    </Card>
  );
};

const circleStyle = (s: LegendStatus) => {
  switch (s) {
    case 'complete':
      return styles.complete;
    case 'partial':
      return styles.partial;
    case 'missed':
      return styles.missed;
    case 'vacation':
      return styles.vacation;
    default:
      return null;
  }
};

const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md) },
  weekHeader: { flexDirection: 'row', marginBottom: scaleHeight(spacing.sm) },
  weekDay: { ...text(typography.label, palette.textMuted), letterSpacing: 0.4, width: `${100 / 7}%`, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: scaleHeight(spacing.sm) },
  cell: { width: `${100 / 7}%`, height: scaleWidth(40), alignItems: 'center', justifyContent: 'center' },
  circle: {
    width: scaleWidth(32),
    height: scaleWidth(32),
    borderRadius: scaleWidth(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  today: { borderWidth: 2, borderColor: palette.brandStart },
  complete: { backgroundColor: palette.success },
  partial: { borderWidth: 2, borderColor: palette.success, backgroundColor: palette.successSoft },
  missed: { backgroundColor: withAlpha(palette.danger, 0.16), borderWidth: 1, borderColor: withAlpha(palette.danger, 0.45) },
  vacation: { backgroundColor: withAlpha(palette.defaultAccent, 0.16), borderWidth: 1, borderStyle: 'dashed', borderColor: palette.defaultAccent },
  dayText: { fontSize: moderateScale(13), fontWeight: '600', color: palette.textPrimary },
  dayTextOnSolid: { color: palette.bg, fontWeight: '800' },
  dayTextFuture: { color: palette.textMuted },
  loader: { paddingVertical: scaleHeight(30) },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    columnGap: scaleWidth(spacing.lg),
    rowGap: scaleHeight(spacing.xs),
    paddingTop: scaleHeight(spacing.md),
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center' },
  legendDot: { width: scaleWidth(12), height: scaleWidth(12), borderRadius: scaleWidth(6), marginRight: scaleWidth(6) },
  legendText: { ...text(typography.secondary, palette.textSecondary) },
});

export default StatsCalendar;
