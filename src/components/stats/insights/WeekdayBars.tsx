import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { weekdayName } from '../statsFormat';
import { palette, spacing, text, typography } from '../../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../../styles/responsive';
import type { WeekdayStat } from '../../../services/stats/types';

interface Props {
  days: WeekdayStat[];
  best?: number | null;
  worst?: number | null;
  height?: number;
}

/** Seven vertical bars (completion rate per weekday); best in green, worst in red. */
const WeekdayBars: React.FC<Props> = ({ days, best = null, worst = null, height = 90 }) => {
  const { i18n } = useTranslation();
  const locale = i18n.language || 'en';
  const h = scaleHeight(height);
  return (
    <View style={styles.row}>
      {days.map(d => {
        const color = d.weekday === best ? palette.success : d.weekday === worst ? palette.danger : palette.brandStart;
        return (
          <View key={d.weekday} style={styles.col} accessible accessibilityLabel={`${weekdayName(d.weekday, locale)}: ${d.scheduled > 0 ? `${d.rate}%` : '—'}`}>
            <Text style={styles.value}>{d.scheduled > 0 ? d.rate : '–'}</Text>
            <View style={[styles.track, { height: h }]}>
              <View style={[styles.fill, { height: (h * d.rate) / 100, backgroundColor: color }]} />
            </View>
            <Text style={styles.label}>{weekdayName(d.weekday, locale, 'narrow')}</Text>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: scaleWidth(6) },
  col: { flex: 1, alignItems: 'center', gap: scaleHeight(4) },
  value: { fontSize: moderateScale(10), fontWeight: '700', color: palette.textMuted },
  track: {
    width: '70%',
    maxWidth: scaleWidth(22),
    borderRadius: scaleWidth(6),
    backgroundColor: palette.track,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  fill: { width: '100%', borderRadius: scaleWidth(6) },
  label: { ...text(typography.secondary, palette.textSecondary), marginTop: scaleHeight(spacing.xxs) },
});

export default WeekdayBars;
