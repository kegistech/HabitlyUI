import React from 'react';
import { StyleSheet, View } from 'react-native';

import { SkeletonBlock } from '../stats/StatsSkeleton';
import { spacing } from '../../styles/designTokens';
import { scaleHeight, scaleWidth } from '../../styles/responsive';

/** Loading placeholder with the same shapes as the Admin Stats screen (2x2 cards and the chart cards). */
const AdminStatsSkeleton: React.FC = () => (
  <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <SkeletonBlock style={styles.subtitle} />
    <View style={styles.row}>
      <SkeletonBlock style={styles.tile} />
      <SkeletonBlock style={styles.tile} />
    </View>
    <View style={styles.row}>
      <SkeletonBlock style={styles.tile} />
      <SkeletonBlock style={styles.tile} />
    </View>
    <SkeletonBlock style={styles.line} />
    <SkeletonBlock style={styles.chart} />
    <SkeletonBlock style={styles.chart} />
    <SkeletonBlock style={styles.tall} />
  </View>
);

const styles = StyleSheet.create({
  subtitle: { height: scaleHeight(14), width: '55%', marginBottom: scaleHeight(spacing.md) },
  row: { flexDirection: 'row', gap: scaleWidth(spacing.md), marginBottom: scaleHeight(spacing.md) },
  tile: { flex: 1, height: scaleHeight(132) },
  line: { height: scaleHeight(14), width: '45%', marginBottom: scaleHeight(spacing.md) },
  chart: { height: 280, marginBottom: scaleHeight(spacing.md) },
  tall: { height: 420, marginBottom: scaleHeight(spacing.md) },
});

export default AdminStatsSkeleton;
