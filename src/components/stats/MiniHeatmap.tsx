import React from 'react';
import { StyleSheet, View } from 'react-native';

import { HEATMAP_COLORS } from './heatmapColors';
import { weekdayOf } from '../../services/stats/statsMath';
import { moderateScale, scaleWidth } from '../../styles/responsive';
import type { DayKey } from '../../services/stats/types';

interface Props {
  days: { date: DayKey; level: 0 | 1 | 2 | 3 | 4 }[];
  cell?: number;
  gap?: number;
}

/** Column-per-week grid (Sunday on top), oldest week on the left. Used for the 90-day habit view. */
const MiniHeatmap: React.FC<Props> = ({ days, cell = 12, gap = 3 }) => {
  if (days.length === 0) {
    return null;
  }
  const pad = weekdayOf(days[0].date);
  const cells: ({ date: DayKey; level: 0 | 1 | 2 | 3 | 4 } | null)[] = [...Array(pad).fill(null), ...days];
  const weeks: typeof cells[] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  const size = moderateScale(cell);
  return (
    <View style={[styles.row, { gap: scaleWidth(gap) }]} importantForAccessibility="no-hide-descendants">
      {weeks.map((w, wi) => (
        <View key={wi} style={{ gap: scaleWidth(gap) }}>
          {w.map((d, di) => (
            <View
              key={di}
              style={{ width: size, height: size, borderRadius: size / 4, backgroundColor: d ? HEATMAP_COLORS[d.level] : 'transparent' }}
            />
          ))}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
});

export default MiniHeatmap;
