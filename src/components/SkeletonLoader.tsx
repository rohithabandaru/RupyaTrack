// src/components/SkeletonLoader.tsx

import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { MotiView } from 'moti';
import { useTheme } from '../theme/ThemeContext';
import { ThemeColors, spacing } from '../theme/theme';

interface SkeletonProps {
  theme?: ThemeColors;
}

export const PulseBlock: React.FC<{ width: number | string; height: number; borderRadius?: number; style?: any }> = ({
  width,
  height,
  borderRadius = 8,
  style,
}) => {
  const { theme } = useTheme();
  return (
    <MotiView
      from={{ opacity: 0.4 }}
      animate={{ opacity: 0.8 }}
      transition={{
        type: 'timing',
        duration: 900,
        loop: true,
        repeatReverse: true,
      }}
      style={[
        {
          width: width as any,
          height,
          borderRadius,
          backgroundColor: theme.border,
        },
        style,
      ]}
    />
  );
};

export const StatCardSkeleton: React.FC<SkeletonProps> = () => {
  const { theme } = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const panelWidth = (screenWidth - spacing.lg * 2.5) / 2;

  return (
    <View style={styles.statSkeletonContainer}>
      {/* Net Worth Skeleton */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, width: screenWidth - spacing.lg * 2 }]}>
        <View style={styles.headerRow}>
          <PulseBlock width={120} height={12} />
          <PulseBlock width={28} height={28} borderRadius={8} />
        </View>
        <PulseBlock width={180} height={36} style={styles.statNetWorthMargin} />
        <PulseBlock width={140} height={18} style={styles.statNetWorthSubMargin} borderRadius={10} />
      </View>

      {/* Row Split Skeletons */}
      <View style={styles.rowCards}>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, width: panelWidth, marginRight: spacing.sm }]}>
          <View style={styles.headerRow}>
            <PulseBlock width={60} height={10} />
            <PulseBlock width={22} height={22} borderRadius={6} />
          </View>
          <PulseBlock width={90} height={24} style={styles.statNetWorthMargin} />
        </View>

        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, width: panelWidth, marginLeft: spacing.sm }]}>
          <View style={styles.headerRow}>
            <PulseBlock width={60} height={10} />
            <PulseBlock width={22} height={22} borderRadius={6} />
          </View>
          <PulseBlock width={90} height={24} style={styles.statNetWorthMargin} />
        </View>
      </View>
    </View>
  );
};

export const TransactionItemSkeleton: React.FC<SkeletonProps> = () => {
  const { theme } = useTheme();

  return (
    <View style={[styles.txContainer, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <View style={styles.leftWrapper}>
        <PulseBlock width={48} height={48} borderRadius={16} />
        <View style={styles.textContainer}>
          <PulseBlock width={140} height={14} />
          <View style={styles.metaRowWithMargin}>
            <PulseBlock width={70} height={16} borderRadius={6} style={styles.pulseMarginRight} />
            <PulseBlock width={60} height={12} />
          </View>
        </View>
      </View>
      <PulseBlock width={50} height={18} />
    </View>
  );
};

export const ChartSkeleton: React.FC<SkeletonProps> = () => {
  const { theme } = useTheme();

  return (
    <View style={[styles.chartContainer, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <PulseBlock width={160} height={12} style={styles.chartTitle} />
      <View style={styles.chartTabs}>
        <PulseBlock width={60} height={14} />
        <PulseBlock width={60} height={14} />
      </View>

      {/* Mock chart grid representation */}
      <View style={styles.chartGraphMock}>
        <PulseBlock width="100%" height={1.5} style={styles.gridLine} />
        <PulseBlock width="100%" height={1} style={styles.subGridLine} />
        <PulseBlock width="100%" height={1} style={styles.subGridLine} />
        
        {/* Pulsing bars mockup */}
        <View style={styles.chartBarsRow}>
          {[1, 2, 3, 4, 5].map((key) => (
            <View key={key} style={styles.barsGroup}>
              <PulseBlock width={12} height={40 + key * 12} borderRadius={4} />
              <PulseBlock width={12} height={20 + key * 15} borderRadius={4} />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  statSkeletonContainer: {
    alignItems: 'center',
    marginVertical: spacing.xs,
  },
  card: {
    borderRadius: 24,
    padding: spacing.md + 4,
    marginVertical: spacing.xs,
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statNetWorthMargin: {
    marginTop: spacing.sm,
  },
  statNetWorthSubMargin: {
    marginTop: spacing.md,
  },
  rowCards: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginVertical: spacing.xs,
  },
  txContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: 20,
    marginVertical: spacing.xs,
    marginHorizontal: spacing.md,
    borderWidth: 1,
  },
  leftWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  textContainer: {
    marginLeft: spacing.md,
    flex: 1,
    paddingRight: spacing.sm,
  },
  metaRowWithMargin: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  pulseMarginRight: {
    marginRight: spacing.sm,
  },
  chartContainer: {
    padding: spacing.md,
    borderRadius: 24,
    marginHorizontal: spacing.md,
    marginVertical: spacing.sm,
    borderWidth: 1,
    height: 235,
  },
  chartTitle: {
    marginBottom: spacing.md,
  },
  chartTabs: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: spacing.lg,
  },
  gridLine: {
    opacity: 0.5,
  },
  subGridLine: {
    marginVertical: 32,
    opacity: 0.3,
  },
  chartGraphMock: {
    flex: 1,
    position: 'relative',
    justifyContent: 'center',
  },
  chartBarsRow: {
    position: 'absolute',
    bottom: 10,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
  },
  barsGroup: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
  },
});

