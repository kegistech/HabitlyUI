import React, { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { Card } from '../common';
import { StatsCardHeader } from '../stats/StatsCardHeader';
import { weekdayName } from '../stats/statsFormat';
import { parseDayKey } from '../../services/stats/statsMath';
import { palette, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';
import type { ChallengeStats } from '../../services/challenges/types';

const CHART_HEIGHT = 130;
const LABEL_HEIGHT = 18;

/** Daily trend: trackers (slate track) with completers (brand) over them, same style as the Stats chart. */
const TrendChart: React.FC<{ points: ChallengeStats['dailyTrend'] }> = ({ points }) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language || 'en';
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));
  const max = Math.max(1, ...points.map(p => p.trackers));
  const slot = points.length ? width / points.length : 0;
  const barWidth = Math.max(2, Math.min(slot * 0.62, 26));
  const totals = points.reduce((s, p) => ({ tr: s.tr + p.trackers, co: s.co + p.completers }), { tr: 0, co: 0 });

  return (
    <Card style={styles.card}>
      <StatsCardHeader title={t('challenges.stats.trend', { count: points.length })} />
      {points.length === 0 ? (
        <Text style={text(typography.body, palette.textSecondary)}>{t('challenges.stats.noTrend')}</Text>
      ) : (
        <View onLayout={onLayout} accessible accessibilityLabel={t('challenges.stats.trendA11y', { trackers: totals.tr, completers: totals.co })}>
          {width > 0 ? (
            <Svg width={width} height={CHART_HEIGHT + LABEL_HEIGHT}>
              {points.map((p, i) => {
                const x = i * slot + (slot - barWidth) / 2;
                const th = Math.max((p.trackers / max) * CHART_HEIGHT, 3);
                const ch = (Math.min(p.completers, p.trackers) / max) * CHART_HEIGHT;
                const r = Math.min(barWidth / 2, 5);
                return (
                  <React.Fragment key={p.date}>
                    <Rect x={x} y={CHART_HEIGHT - th} width={barWidth} height={th} rx={r} fill={palette.track} />
                    {ch > 0 ? <Rect x={x} y={CHART_HEIGHT - ch} width={barWidth} height={ch} rx={r} fill={palette.brandStart} /> : null}
                    <SvgText
                      x={x + barWidth / 2}
                      y={CHART_HEIGHT + LABEL_HEIGHT - 4}
                      fontSize={moderateScale(10)}
                      fontWeight="600"
                      fill={palette.textMuted}
                      textAnchor="middle"
                    >
                      {points.length <= 7 ? weekdayName(parseDayKey(p.date).getDay(), locale, 'narrow') : i % 2 === 0 ? String(parseDayKey(p.date).getDate()) : ''}
                    </SvgText>
                  </React.Fragment>
                );
              })}
            </Svg>
          ) : (
            <View style={{ height: CHART_HEIGHT + LABEL_HEIGHT }} />
          )}
        </View>
      )}
      <View style={styles.legend} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={[styles.dot, { backgroundColor: palette.brandStart }]} />
        <Text style={text(typography.secondary, palette.textSecondary)}>{t('challenges.stats.completers')}</Text>
        <View style={[styles.dot, { backgroundColor: palette.track }]} />
        <Text style={text(typography.secondary, palette.textSecondary)}>{t('challenges.stats.trackers')}</Text>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md) },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: scaleHeight(spacing.sm) },
  dot: { width: scaleWidth(10), height: scaleWidth(10), borderRadius: scaleWidth(3), marginRight: scaleWidth(6), marginLeft: scaleWidth(spacing.md) },
});

export default TrendChart;
