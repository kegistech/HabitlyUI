import React, { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';

import { Card } from '../common';
import { palette, spacing, text, typography } from '../../styles/designTokens';
import { moderateScale, scaleHeight, scaleWidth } from '../../styles/responsive';

export interface ValueRow {
  /** e.g. "Tue, Dec 16" */
  label: string;
  /** e.g. "12" or "iOS 3 · Android 5" */
  value: string;
  highlight?: boolean;
}

interface Props {
  title: string;
  subtitle?: string;
  /** Element at the right of the title (e.g. a growth badge). */
  right?: React.ReactNode;
  children: React.ReactNode;
  /** Day-wise values behind the "Show values" toggle (text alternative to the chart). */
  rows?: ValueRow[];
}

/** Admin chart card: title row, chart, and an expandable day-wise value list. */
const ChartSection: React.FC<Props> = ({ title, subtitle, right, children, rows }) => {
  const [open, setOpen] = useState(false);
  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <View style={styles.flex}>
          <Text style={text(typography.cardTitle)} accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? <Text style={[text(typography.secondary, palette.textMuted), styles.subtitle]}>{subtitle}</Text> : null}
        </View>
        {right}
      </View>
      {children}
      {rows && rows.length ? (
        <>
          <Pressable
            onPress={() => setOpen(o => !o)}
            style={styles.toggle}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            accessibilityLabel={open ? `Hide day-wise values for ${title}` : `Show day-wise values for ${title}`}
          >
            <Text style={text(typography.pill, palette.textSecondary)}>{open ? 'Hide values' : 'Show values'}</Text>
            {open ? (
              <ChevronUp size={moderateScale(14)} color={palette.textSecondary} />
            ) : (
              <ChevronDown size={moderateScale(14)} color={palette.textSecondary} />
            )}
          </Pressable>
          {open ? (
            <View style={styles.list}>
              {rows.map(r => (
                <View key={r.label} style={[styles.row, r.highlight && styles.rowHighlight]} accessible accessibilityLabel={`${r.label}: ${r.value}`}>
                  <Text style={text(typography.secondary, r.highlight ? palette.brandStart : palette.textSecondary)}>{r.label}</Text>
                  <Text style={[text(typography.counter), styles.value]} numberOfLines={1}>
                    {r.value}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </>
      ) : null}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: scaleHeight(spacing.md) },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: scaleWidth(spacing.sm), marginBottom: scaleHeight(spacing.sm) },
  flex: { flex: 1 },
  subtitle: { marginTop: scaleHeight(2) },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: scaleWidth(spacing.xxs),
    marginTop: scaleHeight(spacing.sm),
    paddingVertical: scaleHeight(spacing.xxs),
  },
  list: { marginTop: scaleHeight(spacing.xs), borderTopWidth: 1, borderTopColor: palette.border },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: scaleWidth(spacing.md),
    paddingVertical: scaleHeight(7),
    paddingHorizontal: scaleWidth(spacing.xs),
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
  },
  rowHighlight: { backgroundColor: palette.brandSoft, borderRadius: moderateScale(8) },
  value: { flexShrink: 1, textAlign: 'right' },
});

export default memo(ChartSection);
