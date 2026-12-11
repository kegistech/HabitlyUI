import React, { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { Card } from '../common';
import { StatsCardHeader } from './StatsCardHeader';
import { formatMonthShort, weekdayName } from './statsFormat';
import { palette, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import { parseDayKey } from '../../services/stats/statsMath';
import type { ChartBar, Period } from '../../services/stats/types';

const CHART_HEIGHT = 130;
const LABEL_HEIGHT = 18;

/** Completed (brand) over scheduled (slate track) per day or per month, drawn with SVG. */
const CompletionChart: React.FC<{ bars: ChartBar[]; period: Period }> = ({ bars, period }) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language || 'en';
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));

  const max = Math.max(1, ...bars.map(b => b.scheduled));
  const slot = bars.length ? width / bars.length : 0;
  const barWidth = Math.max(2, Math.min(slot * 0.62, 26));
  const totals = bars.reduce((s, b) => ({ c: s.c + b.completed, s: s.s + b.scheduled }), { c: 0, s: 0 });

  const label = (bar: ChartBar, i: number) => {
    if (period === 'week') {
      return weekdayName(parseDayKey(bar.key).getDay(), locale, 'narrow');
    }
    if (period === 'month') {
      const n = parseDayKey(bar.key).getDate();
      return n === 1 || n % 5 === 0 ? String(n) : '';
    }
    return bars.length > 8 && i % 2 === 1 ? '' : formatMonthShort(bar.key, locale);
  };

  return (
    <Card style={styles.card}>
      <StatsCardHeader title={t('stats.chart.title')} />
      <View
        onLayout={onLayout}
        accessible
        accessibilityLabel={t('stats.chart.a11y', { completed: totals.c, scheduled: totals.s })}
      >
        {width > 0 ? (
          <Svg width={width} height={CHART_HEIGHT + LABEL_HEIGHT}>
            {bars.map((b, i) => {
              const x = i * slot + (slot - barWidth) / 2;
              const sh = (b.scheduled / max) * CHART_HEIGHT;
              const ch = (Math.min(b.completed, b.scheduled || b.completed) / max) * CHART_HEIGHT;
              const r = Math.min(barWidth / 2, 5);
              return (
                <React.Fragment key={b.key}>
                  <Rect x={x} y={CHART_HEIGHT - Math.max(sh, 3)} width={barWidth} height={Math.max(sh, 3)} rx={r} fill={palette.track} />
                  {ch > 0 ? (
                    <Rect x={x} y={CHART_HEIGHT - ch} width={barWidth} height={ch} rx={r} fill={b.completed >= b.scheduled && b.scheduled > 0 ? palette.success : palette.brandStart} />
                  ) : null}
                  <SvgText
                    x={x + barWidth / 2}
                    y={CHART_HEIGHT + LABEL_HEIGHT - 4}
                    fontSize={moderateScale(10)}
                    fontWeight="600"
                    fill={palette.textMuted}
                    textAnchor="middle"
                  >
                    {label(b, i)}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
        ) : (
          <View style={{ height: CHART_HEIGHT + LABEL_HEIGHT }} />
        )}
      </View>
      <View style={styles.legend} importantForAccessibility="no-hide-descendants">
        <View style={[styles.dot, { backgroundColor: palette.brandStart }]} />
        <Text style={styles.legendText}>{t('stats.chart.completed')}</Text>
        <View style={[styles.dot, { backgroundColor: palette.track }]} />
        <Text style={styles.legendText}>{t('stats.chart.scheduled')}</Text>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md) },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: scaleHeight(spacing.sm) },
  dot: { width: scaleWidth(10), height: scaleWidth(10), borderRadius: scaleWidth(3), marginRight: scaleWidth(6), marginLeft: scaleWidth(spacing.md) },
  legendText: { ...text(typography.secondary, palette.textSecondary) },
});

export default CompletionChart;
