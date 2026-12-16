import React, { memo, useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';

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
import { palette } from '../../styles/designTokens';
import type { DayKey } from '../../services/adminStats/types';

export interface BarSeries {
  key: string;
  name: string;
  color: string;
  values: number[];
}

interface Props {
  days: DayKey[];
  /** One series = plain bars; two or more = grouped bars per day. */
  series: BarSeries[];
  today?: DayKey;
  /** Shown in the caption when every value is 0. */
  emptyText: string;
}

/** Day-wise bars with the value on top of each bar; tap a day to see its exact date and values. */
const DayBarChart: React.FC<Props> = ({ days, series, today, emptyText }) => {
  const { width, onLayout } = useChartWidth();
  const [selected, setSelected] = useState<number | null>(null);

  const max = useMemo(() => Math.max(1, ...series.flatMap(s => s.values)), [series]);
  const isEmpty = max === 1 && series.every(s => s.values.every(v => v === 0));

  const describe = (i: number) => {
    const values = series.map(s => (series.length > 1 ? `${s.name} ${formatInt(s.values[i] ?? 0)}` : formatInt(s.values[i] ?? 0)));
    return `${longDate(days[i])}: ${values.join(' · ')}`;
  };

  const caption = selected !== null ? describe(selected) : isEmpty ? emptyText : 'Tap a day to see its values';

  const slot = days.length ? width / days.length : 0;
  const groupWidth = Math.min(slot * 0.72, 30 * series.length);
  const barWidth = series.length ? groupWidth / series.length : 0;
  const gap = series.length > 1 ? Math.min(2, barWidth * 0.15) : 0;
  const radius = Math.min(barWidth / 2, 5);

  return (
    <View>
      <ChartCaption text={caption} muted={selected === null} />
      <View onLayout={onLayout} style={{ height: CHART_HEIGHT }}>
        {width > 0 ? (
          <>
            <Svg width={width} height={CHART_HEIGHT}>
              {days.map((day, i) => {
                const left = i * slot + (slot - groupWidth) / 2;
                const labels = dayLabels(day, today);
                return (
                  <React.Fragment key={day}>
                    {series.map((s, j) => {
                      const v = s.values[i] ?? 0;
                      const h = v > 0 ? Math.max((v / max) * PLOT_HEIGHT, 3) : 2;
                      const x = left + j * barWidth + gap / 2;
                      const w = Math.max(barWidth - gap, 2);
                      const y = VALUE_SPACE + PLOT_HEIGHT - h;
                      return (
                        <React.Fragment key={s.key}>
                          <Rect x={x} y={y} width={w} height={h} rx={v > 0 ? radius : 1} fill={v > 0 ? s.color : palette.track} />
                          <SvgText
                            x={x + w / 2}
                            y={y - 4}
                            fontSize={series.length > 1 ? VALUE_FONT - 1 : VALUE_FONT}
                            fontWeight="700"
                            fill={v > 0 ? palette.textSecondary : palette.textMuted}
                            textAnchor="middle"
                          >
                            {formatInt(v)}
                          </SvgText>
                        </React.Fragment>
                      );
                    })}
                    <SvgText x={i * slot + slot / 2} y={VALUE_SPACE + PLOT_HEIGHT + 13} fontSize={LABEL_FONT} fontWeight="600" fill={labels.color} textAnchor="middle">
                      {labels.weekday}
                    </SvgText>
                    <SvgText x={i * slot + slot / 2} y={VALUE_SPACE + PLOT_HEIGHT + 26} fontSize={LABEL_FONT} fontWeight="700" fill={labels.color} textAnchor="middle">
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

export default memo(DayBarChart);
