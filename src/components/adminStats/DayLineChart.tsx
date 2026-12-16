import React, { memo, useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import {
  CHART_HEIGHT,
  ChartCaption,
  LABEL_FONT,
  PLOT_HEIGHT,
  TapColumns,
  VALUE_FONT,
  VALUE_SPACE,
  dayLabels,
  useChartWidth,
} from './chartParts';
import { formatInt, longDate } from './adminFormat';
import { palette, withAlpha } from '../../styles/designTokens';
import type { DayKey } from '../../services/adminStats/types';

interface Props {
  days: DayKey[];
  values: number[];
  color: string;
  today?: DayKey;
  emptyText: string;
}

/** Day-wise line with a point and value per day and a light area under it; tap a day for details. */
const DayLineChart: React.FC<Props> = ({ days, values, color, today, emptyText }) => {
  const { width, onLayout } = useChartWidth();
  const [selected, setSelected] = useState<number | null>(null);

  const max = useMemo(() => Math.max(1, ...values), [values]);
  const isEmpty = values.every(v => v === 0);
  const slot = days.length ? width / days.length : 0;
  // Keep the top point's value inside the chart.
  const plotTop = VALUE_SPACE + 4;
  const plotHeight = PLOT_HEIGHT - 4;
  const baseline = plotTop + plotHeight;

  const points = useMemo(
    () => values.map((v, i) => ({ x: i * slot + slot / 2, y: baseline - (v / max) * plotHeight, v })),
    [values, slot, max, baseline, plotHeight],
  );
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = points.length ? `${line} L${points[points.length - 1].x.toFixed(1)},${baseline} L${points[0].x.toFixed(1)},${baseline} Z` : '';

  const describe = (i: number) => `${longDate(days[i])}: ${formatInt(values[i] ?? 0)}`;
  const caption = selected !== null ? describe(selected) : isEmpty ? emptyText : 'Tap a day to see its value';

  return (
    <View>
      <ChartCaption text={caption} muted={selected === null} />
      <View onLayout={onLayout} style={{ height: CHART_HEIGHT }}>
        {width > 0 ? (
          <>
            <Svg width={width} height={CHART_HEIGHT}>
              <Line x1={0} y1={baseline} x2={width} y2={baseline} stroke={palette.border} strokeWidth={1} />
              {!isEmpty && area ? <Path d={area} fill={withAlpha(color, 0.12)} /> : null}
              {line ? <Path d={line} stroke={isEmpty ? palette.track : color} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" /> : null}
              {points.map((p, i) => {
                const labels = dayLabels(days[i], today);
                return (
                  <React.Fragment key={days[i]}>
                    <Circle cx={p.x} cy={p.y} r={selected === i ? 5.5 : 4} fill={palette.bg} stroke={isEmpty ? palette.track : color} strokeWidth={2.5} />
                    <SvgText x={p.x} y={p.y - 9} fontSize={VALUE_FONT} fontWeight="700" fill={p.v > 0 ? palette.textSecondary : palette.textMuted} textAnchor="middle">
                      {formatInt(p.v)}
                    </SvgText>
                    <SvgText x={p.x} y={VALUE_SPACE + PLOT_HEIGHT + 13} fontSize={LABEL_FONT} fontWeight="600" fill={labels.color} textAnchor="middle">
                      {labels.weekday}
                    </SvgText>
                    <SvgText x={p.x} y={VALUE_SPACE + PLOT_HEIGHT + 26} fontSize={LABEL_FONT} fontWeight="700" fill={labels.color} textAnchor="middle">
                      {labels.number}
                    </SvgText>
                  </React.Fragment>
                );
              })}
            </Svg>
            <TapColumns days={days} width={width} selected={selected} onSelect={setSelected} describe={describe} />
          </>
        ) : null}
      </View>
    </View>
  );
};

export default memo(DayLineChart);
