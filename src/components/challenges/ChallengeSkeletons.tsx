import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SkeletonBlock } from '../stats/StatsSkeleton';
import { spacing } from '../../styles/designTokens';
import { scaleHeight, scaleWidth } from '../../styles/responsive';

const Hidden: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    {children}
  </View>
);

/** Placeholder cards of a list (challenges, participants). */
export const ListSkeleton: React.FC<{ rows?: number; height?: number }> = ({ rows = 4, height = 150 }) => (
  <Hidden>
    {Array.from({ length: rows }, (_, i) => (
      <SkeletonBlock key={i} style={{ height: scaleHeight(height), marginBottom: scaleHeight(spacing.md) }} />
    ))}
  </Hidden>
);

/** Placeholder of the detail / stats screens: header, 2x2 tiles, two cards. */
export const DetailSkeleton: React.FC = () => (
  <Hidden>
    <SkeletonBlock style={styles.header} />
    <View style={styles.row}>
      <SkeletonBlock style={styles.tile} />
      <SkeletonBlock style={styles.tile} />
    </View>
    <View style={styles.row}>
      <SkeletonBlock style={styles.tile} />
      <SkeletonBlock style={styles.tile} />
    </View>
    <SkeletonBlock style={styles.card} />
    <SkeletonBlock style={styles.card} />
  </Hidden>
);

const styles = StyleSheet.create({
  header: { height: scaleHeight(150), marginBottom: scaleHeight(spacing.md) },
  row: { flexDirection: 'row', gap: scaleWidth(spacing.md), marginBottom: scaleHeight(spacing.md) },
  tile: { flex: 1, height: scaleHeight(100) },
  card: { height: scaleHeight(200), marginBottom: scaleHeight(spacing.md) },
});
