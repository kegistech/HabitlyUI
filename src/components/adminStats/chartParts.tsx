/** Pieces shared by the admin day charts: width measuring, the tap caption and the tap columns. */
import React, { useCallback, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';

import { palette, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight } from '../../styles/responsive';
import { dayNumber, shortWeekday } from './adminFormat';
import type { DayKey } from '../../services/adminStats/types';

export const PLOT_HEIGHT = 120;
/** Room above the tallest bar / point for its value. */
export const VALUE_SPACE = 16;
/** Two label lines under the plot: weekday and day number. */
export const LABEL_SPACE = 30;
export const CHART_HEIGHT = VALUE_SPACE + PLOT_HEIGHT + LABEL_SPACE;

export const useChartWidth = () => {
  const [width, setWidth] = useState(0);
  const onLayout = useCallback((e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width)), []);
  return { width, onLayout };
};

/** Fixed-height line above a chart: the tapped day's values, or a hint / empty note. */
export const ChartCaption: React.FC<{ text: string; muted?: boolean }> = ({ text: value, muted }) => (
  <View style={styles.caption} accessibilityLiveRegion="polite">
    <Text style={text(typography.secondary, muted ? palette.textMuted : palette.textPrimary)} numberOfLines={1}>
      {value}
    </Text>
  </View>
);

/** Invisible full-height columns over the chart, one per day, to select a day by tap. */
export const TapColumns: React.FC<{
  days: DayKey[];
  width: number;
  selected: number | null;
  onSelect: (index: number | null) => void;
  describe: (index: number) => string;
}> = ({ days, width, selected, onSelect, describe }) => {
  const slot = days.length ? width / days.length : 0;
  return (
    <View style={[styles.columns, { width }]}>
      {days.map((day, i) => (
        <Pressable
          key={day}
          style={[styles.column, { width: slot }, selected === i && styles.columnSelected]}
          onPress={() => onSelect(selected === i ? null : i)}
          accessibilityRole="button"
          accessibilityState={{ selected: selected === i }}
          accessibilityLabel={describe(i)}
        />
      ))}
    </View>
  );
};

/** Weekday and day-number labels under each slot (today in the brand colour). */
export const dayLabels = (day: DayKey, today: DayKey | undefined) => ({
  weekday: shortWeekday(day),
  number: dayNumber(day),
  color: day === today ? palette.brandStart : palette.textMuted,
});

export const LABEL_FONT = moderateScale(10);
export const VALUE_FONT = moderateScale(10);

const styles = StyleSheet.create({
  caption: { height: scaleHeight(20), justifyContent: 'center', marginBottom: scaleHeight(spacing.xxs) },
  columns: { position: 'absolute', top: 0, left: 0, bottom: 0, flexDirection: 'row' },
  column: { height: '100%', borderRadius: moderateScale(8) },
  columnSelected: { backgroundColor: withAlpha(palette.textPrimary, 0.06) },
});
