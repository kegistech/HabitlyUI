import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ArrowDownRight, ArrowRight, ArrowUpRight, ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Card, ProgressBar } from '../../common';
import ScalePressable from '../../ui/ScalePressable';
import { StatsCardHeader } from '../StatsCardHeader';
import Gauge from './Gauge';
import { palette, spacing, text, typography } from '../../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../../styles/responsive';
import type { HabitRef, StrengthSummary, TrendDirection } from '../../../services/stats/types';

const TREND = {
  up: { icon: ArrowUpRight, color: palette.success },
  down: { icon: ArrowDownRight, color: palette.danger },
  flat: { icon: ArrowRight, color: palette.textMuted },
};

interface Props {
  strength: StrengthSummary;
  nameOf: (h: HabitRef) => string;
  onHabitPress?: (h: HabitRef) => void;
  /** Crown "PRO" badge on the title (locked preview). */
  proBadge?: boolean;
}

/** Overall strength gauge plus each habit's score and 7-day trend arrow. */
const StrengthCard: React.FC<Props> = ({ strength, nameOf, onHabitPress, proBadge }) => {
  const { t } = useTranslation();
  const trendLabel = (d: TrendDirection) => t(`stats.insights.strength.${d}`);
  return (
    <Card style={styles.card}>
      <StatsCardHeader title={t('stats.insights.strength.title')} proBadge={proBadge} />
      <View style={styles.top} accessible accessibilityLabel={`${t('stats.insights.strength.overall')}: ${strength.overall}`}>
        <Gauge value={strength.overall} />
        <View style={styles.topText}>
          <Text style={text(typography.bodyStrong)}>{t('stats.insights.strength.overall')}</Text>
          <Text style={text(typography.secondary, palette.textSecondary)}>{t('stats.insights.strength.subtitle')}</Text>
        </View>
      </View>
      {strength.habits.length === 0 ? (
        <Text style={text(typography.body, palette.textSecondary)}>{t('stats.insights.strength.empty')}</Text>
      ) : (
        strength.habits.map(h => {
          const { icon: Icon, color } = TREND[h.trend];
          const content = (
            <>
              <View style={styles.rowTop}>
                <Text style={[text(typography.bodyStrong), styles.flex]} numberOfLines={1}>
                  {nameOf(h.habit)}
                </Text>
                <Icon size={moderateScale(16)} color={color} />
                <Text style={[styles.score]}>{h.score}</Text>
                {onHabitPress ? <ChevronRight size={moderateScale(16)} color={palette.textMuted} /> : null}
              </View>
              <ProgressBar progress={h.score / 100} color={h.habit.color} />
            </>
          );
          const label = `${nameOf(h.habit)}, ${h.score}, ${trendLabel(h.trend)}`;
          return onHabitPress ? (
            <ScalePressable key={h.habit.id} style={styles.row} onPress={() => onHabitPress(h.habit)} accessibilityRole="button" accessibilityLabel={label}>
              {content}
            </ScalePressable>
          ) : (
            <View key={h.habit.id} style={styles.row} accessible accessibilityLabel={label}>
              {content}
            </View>
          );
        })
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md) },
  top: { flexDirection: 'row', alignItems: 'center', gap: scaleWidth(spacing.lg), marginBottom: scaleHeight(spacing.md) },
  topText: { flex: 1, gap: scaleHeight(4) },
  row: { paddingVertical: scaleHeight(spacing.sm), gap: scaleHeight(6) },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: scaleWidth(6) },
  flex: { flex: 1 },
  score: { fontSize: moderateScale(14), fontWeight: '800', color: palette.textPrimary, minWidth: scaleWidth(26), textAlign: 'right' },
});

export default StrengthCard;
