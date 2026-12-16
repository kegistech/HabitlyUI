import React, { memo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { formatInt, longDate } from './adminFormat';
import { palette, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { AdminHabitsDay, DayKey } from '../../services/adminStats/types';

const COLUMNS: { key: keyof Omit<AdminHabitsDay, 'date'>; label: string }[] = [
  { key: 'habitsAdded', label: 'Habits added' },
  { key: 'usersAddedHabit', label: 'Users added habit' },
  { key: 'usersTracked', label: 'Users tracked' },
  { key: 'trackingEntries', label: 'Tracking entries' },
  { key: 'habitsTracked', label: 'Habits tracked' },
];

const DATE_WIDTH = 96;
const CELL_WIDTH = 78;

/** Compact 7-day table (scrolls sideways on small phones). Today's row is highlighted. */
const HabitStatsTable: React.FC<{ rows: AdminHabitsDay[]; today: DayKey }> = ({ rows, today }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll}>
    <View>
      <View style={[styles.row, styles.header]} importantForAccessibility="no-hide-descendants">
        <Text style={[styles.headCell, styles.dateCell]}>Date</Text>
        {COLUMNS.map(c => (
          <Text key={c.key} style={[styles.headCell, styles.cell]} numberOfLines={2}>
            {c.label}
          </Text>
        ))}
      </View>
      {rows.map(r => {
        const isToday = r.date === today;
        return (
          <View
            key={r.date}
            style={[styles.row, isToday && styles.today]}
            accessible
            accessibilityLabel={`${longDate(r.date)}${isToday ? ', today' : ''}: ${COLUMNS.map(c => `${c.label} ${r[c.key]}`).join(', ')}`}
          >
            <Text style={[text(typography.secondary, isToday ? palette.brandStart : palette.textSecondary), styles.dateCell]} numberOfLines={1}>
              {isToday ? 'Today' : longDate(r.date)}
            </Text>
            {COLUMNS.map(c => (
              <Text key={c.key} style={[text(typography.counter, r[c.key] ? palette.textPrimary : palette.textMuted), styles.cell, styles.num]}>
                {formatInt(r[c.key])}
              </Text>
            ))}
          </View>
        );
      })}
    </View>
  </ScrollView>
);

const styles = StyleSheet.create({
  scroll: { marginTop: scaleHeight(spacing.md) },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: scaleHeight(8),
    paddingHorizontal: scaleWidth(spacing.xs),
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
  },
  header: { alignItems: 'flex-end', paddingTop: 0 },
  headCell: { ...text(typography.secondary, palette.textMuted), fontSize: moderateScale(11) },
  dateCell: { width: scaleWidth(DATE_WIDTH) },
  cell: { width: scaleWidth(CELL_WIDTH), textAlign: 'right' },
  num: { fontVariant: ['tabular-nums'] },
  today: { backgroundColor: palette.brandSoft, borderRadius: moderateScale(8), borderBottomColor: 'transparent' },
});

export default memo(HabitStatsTable);
