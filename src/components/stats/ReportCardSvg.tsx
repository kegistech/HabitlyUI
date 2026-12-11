import React, { forwardRef } from 'react';
import Svg, { Defs, G, LinearGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { brandGradient, palette } from '../../styles/designTokens';

export const REPORT_W = 340;
export const REPORT_H = 440;
const REPORT_H_FREE = 330;

export interface ReportCardLabels {
  brand: string;
  title: string;
  range: string;
  rateLabel: string;
  completed: string;
  perfectDays: string;
  streak: string;
  proTitle?: string;
  strength?: string;
  bestDay?: string;
  topHabit?: string;
  trend?: string;
}

interface Props {
  rate: number;
  completed: number;
  perfectDays: number;
  streak: number;
  labels: ReportCardLabels;
  /** Pro values; omitted for free users (the Pro part is not drawn). */
  pro?: { strength: string; bestDay: string; topHabit: string; trend: string } | null;
  width: number;
}

/**
 * Branded, shareable report card drawn fully in SVG so it can be exported as a PNG
 * (`toDataURL` on the ref). Fixed design size scaled to `width`.
 */
const ReportCardSvg = forwardRef<Svg, Props>(({ rate, completed, perfectDays, streak, labels, pro, width }, ref) => {
  const h = pro ? REPORT_H : REPORT_H_FREE;
  const scale = width / REPORT_W;
  const stat = (x: number, value: string, label: string) => (
    <G>
      <SvgText x={x} y={238} fill={palette.textPrimary} fontSize={26} fontWeight="900" textAnchor="middle">
        {value}
      </SvgText>
      <SvgText x={x} y={258} fill={palette.textSecondary} fontSize={11} fontWeight="600" textAnchor="middle">
        {label}
      </SvgText>
    </G>
  );
  const proRow = (y: number, label: string, value: string) => (
    <G>
      <SvgText x={24} y={y} fill={palette.textSecondary} fontSize={12} fontWeight="600">
        {label}
      </SvgText>
      <SvgText x={REPORT_W - 24} y={y} fill={palette.textPrimary} fontSize={13} fontWeight="800" textAnchor="end">
        {value.length > 26 ? `${value.slice(0, 25)}…` : value}
      </SvgText>
    </G>
  );
  return (
    <Svg ref={ref} width={width} height={h * scale} viewBox={`0 0 ${REPORT_W} ${h}`}>
      <Defs>
        <LinearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={palette.card} />
          <Stop offset="1" stopColor={palette.bg} />
        </LinearGradient>
        <LinearGradient id="brand" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={brandGradient[0]} />
          <Stop offset="1" stopColor={brandGradient[1]} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={REPORT_W} height={h} rx={20} fill="url(#bg)" />
      <Rect x={0} y={0} width={REPORT_W} height={6} fill="url(#brand)" />
      <SvgText x={24} y={40} fill={brandGradient[0]} fontSize={14} fontWeight="900" letterSpacing={0.5}>
        {labels.brand}
      </SvgText>
      <SvgText x={24} y={70} fill={palette.textPrimary} fontSize={20} fontWeight="800">
        {labels.title}
      </SvgText>
      <SvgText x={24} y={90} fill={palette.textSecondary} fontSize={12} fontWeight="600">
        {labels.range}
      </SvgText>
      <SvgText x={REPORT_W / 2} y={160} fill="url(#brand)" fontSize={56} fontWeight="900" textAnchor="middle">
        {`${rate}%`}
      </SvgText>
      <SvgText x={REPORT_W / 2} y={182} fill={palette.textSecondary} fontSize={12} fontWeight="700" textAnchor="middle">
        {labels.rateLabel}
      </SvgText>
      <Rect x={24} y={200} width={REPORT_W - 48} height={1} fill={palette.border} />
      {stat(REPORT_W / 6, String(completed), labels.completed)}
      {stat(REPORT_W / 2, String(perfectDays), labels.perfectDays)}
      {stat((REPORT_W * 5) / 6, String(streak), labels.streak)}
      {pro ? (
        <G>
          <Rect x={24} y={282} width={REPORT_W - 48} height={1} fill={palette.border} />
          <SvgText x={24} y={308} fill={palette.gold} fontSize={11} fontWeight="700" letterSpacing={1.4}>
            {(labels.proTitle ?? '').toUpperCase()}
          </SvgText>
          {proRow(334, labels.strength ?? '', pro.strength)}
          {proRow(360, labels.bestDay ?? '', pro.bestDay)}
          {proRow(386, labels.topHabit ?? '', pro.topHabit)}
          {proRow(412, labels.trend ?? '', pro.trend)}
        </G>
      ) : null}
    </Svg>
  );
});

export default ReportCardSvg;
