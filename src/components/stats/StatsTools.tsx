import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CalendarRange, ChevronRight, Download, Share2 } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '../common';
import ScalePressable from '../ui/ScalePressable';
import { ProBadge, SectionLabel } from './StatsCardHeader';
import { palette, spacing, text, typography, withAlpha } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';

export type StatsTool = 'heatmap' | 'report' | 'export';

interface Props {
  isPro: boolean;
  onOpen: (tool: StatsTool) => void;
}

/**
 * proOnly: free users go to the paywall. The report card opens for everyone (basic fields free,
 * Pro part locked inside), so it shows the crown badge but still opens.
 */
const TOOLS: { id: StatsTool; icon: LucideIcon; color: string; proOnly: boolean }[] = [
  { id: 'heatmap', icon: CalendarRange, color: palette.brandStart, proOnly: true },
  { id: 'report', icon: Share2, color: palette.defaultAccent, proOnly: false },
  { id: 'export', icon: Download, color: palette.warning, proOnly: true },
];

/** Rows to the Year heatmap, Report card and CSV export. For free users every row shows a crown "Pro" badge. */
const StatsTools: React.FC<Props> = ({ isPro, onOpen }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.section}>
      <SectionLabel title={t('stats.insights.tools.title')} />
      <Card padding={0} style={styles.card}>
        {TOOLS.map((tool, i) => {
          const Icon = tool.icon;
          const locked = tool.proOnly && !isPro;
          const title = t(`stats.insights.tools.${tool.id}`);
          return (
            <ScalePressable
              key={tool.id}
              onPress={() => onOpen(tool.id)}
              style={[styles.row, i > 0 && styles.divider]}
              accessibilityRole="button"
              accessibilityLabel={!isPro ? `${title}, ${t('stats.proOnly')}` : title}
              accessibilityHint={locked ? t('stats.insights.locked.ctaA11y') : undefined}
            >
              <View style={[styles.icon, { backgroundColor: withAlpha(tool.color, 0.18) }]}>
                <Icon size={moderateScale(20)} color={tool.color} />
              </View>
              <View style={styles.flex}>
                <Text style={text(typography.bodyStrong)}>{title}</Text>
                <Text style={text(typography.secondary, palette.textSecondary)} numberOfLines={2}>
                  {t(`stats.insights.tools.${tool.id}Hint`)}
                </Text>
              </View>
              {!isPro ? <ProBadge /> : null}
              <ChevronRight size={moderateScale(18)} color={palette.textMuted} />
            </ScalePressable>
          );
        })}
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  section: { marginTop: scaleHeight(spacing.sm) },
  card: { marginBottom: scaleHeight(spacing.md), overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: scaleWidth(spacing.md), paddingHorizontal: scaleWidth(14), paddingVertical: scaleHeight(14) },
  divider: { borderTopWidth: 1, borderTopColor: palette.border },
  icon: { width: moderateScale(44), height: moderateScale(44), borderRadius: moderateScale(22), alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, gap: scaleHeight(2) },
});

export default StatsTools;
