// src/components/DoughnutChart.tsx

import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { MotiView } from 'moti';
import { ThemeColors, spacing, fontSizes } from '../theme/theme';
import { CategoryBreakdownItem } from '../types/analyticsTypes';
import { CATEGORIES } from '../services/storage';
import { CustomIcon } from './CustomIcon';
import { formatRupee } from './StatCard';

interface DoughnutChartProps {
  data: CategoryBreakdownItem[];
  theme: ThemeColors;
}

export const DoughnutChart: React.FC<DoughnutChartProps> = ({ data, theme }) => {
  // Filter out categories with zero spending for clean rendering
  const activeSlices = data.filter(item => item.amount > 0);
  const totalExpense = activeSlices.reduce((sum, item) => sum + item.amount, 0);

  // SVG circle calculations
  const RADIUS = 60;
  const STROKE_WIDTH = 22;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS; // ~376.99
  const CENTER = RADIUS + STROKE_WIDTH / 2 + 10; // ~81
  const SVG_SIZE = CENTER * 2; // ~162

  if (activeSlices.length === 0) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={[styles.iconBg, { backgroundColor: theme.expenseLight }]}>
          <CustomIcon name="chart-bar" color={theme.expense} size={28} />
        </View>
        <Text style={[styles.emptyText, { color: theme.textMuted }]}>
          No expense breakdowns available. Record a transaction to activate breakdown.
        </Text>
      </View>
    );
  }

  // Accumulate starting positions for drawing slices sequentially
  let accumulatedPercent = 0;

  return (
    <View style={[styles.container, { backgroundColor: theme.card, borderColor: theme.border }, theme.cardShadow]}>
      <Text style={[styles.chartTitle, { color: theme.textMuted }]}>
        DEBIT BREAKDOWN BY CATEGORY
      </Text>

      <View style={styles.chartWrapper}>
        {/* Doughnut SVG Container */}
        <MotiView
          from={{ opacity: 0, scale: 0.85, rotate: '-90deg' }}
          animate={{ opacity: 1, scale: 1, rotate: '-90deg' }}
          transition={{ type: 'spring', damping: 15 }}
          style={{ width: SVG_SIZE, height: SVG_SIZE }}
        >
          <Svg width={SVG_SIZE} height={SVG_SIZE}>
            <G x={CENTER} y={CENTER}>
              {/* Draw slices */}
              {activeSlices.map((slice) => {
                const sliceLength = (slice.percentage / 100) * CIRCUMFERENCE;
                
                // Rotational offset calculated by moving the stroke start point
                const currentOffset = -((accumulatedPercent / 100) * CIRCUMFERENCE);
                accumulatedPercent += slice.percentage;

                return (
                  <Circle
                    key={slice.category}
                    cx="0"
                    cy="0"
                    r={RADIUS}
                    fill="transparent"
                    stroke={slice.color}
                    strokeWidth={STROKE_WIDTH}
                    strokeDasharray={`${sliceLength} ${CIRCUMFERENCE}`}
                    strokeDashoffset={currentOffset}
                    strokeLinecap="round"
                  />
                );
              })}
            </G>
          </Svg>

          {/* Central Overlay Text (absolute-centered, counter-rotated back to upright) */}
          <View style={[styles.centerOverlay, { transform: [{ rotate: '90deg' }] }]}>
            <Text style={[styles.centerLabel, { color: theme.textMuted }]}>DEBITS</Text>
            <Text style={[styles.centerValue, { color: theme.text }]} numberOfLines={1}>
              {formatRupee(totalExpense)}
            </Text>
          </View>
        </MotiView>

        {/* Legend listing */}
        <View style={styles.legendContainer}>
          {activeSlices.map((slice, idx) => {
            const meta = CATEGORIES[slice.category];
            return (
              <MotiView
                key={slice.category}
                from={{ opacity: 0, translateX: 15 }}
                animate={{ opacity: 1, translateX: 0 }}
                transition={{ type: 'timing', duration: 300, delay: idx * 50 }}
                style={styles.legendItem}
              >
                <View style={[styles.legendDot, { backgroundColor: slice.color }]} />
                <View style={styles.legendDetails}>
                  <Text style={[styles.legendName, { color: theme.text }]}>
                    {meta?.name || slice.category}
                  </Text>
                  <Text style={[styles.legendStats, { color: theme.textMuted }]}>
                    {slice.percentage}% • {formatRupee(slice.amount)}
                  </Text>
                </View>
              </MotiView>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
    borderRadius: 24,
    marginHorizontal: spacing.md,
    marginVertical: spacing.sm,
    borderWidth: 1,
  },
  emptyContainer: {
    padding: spacing.xl,
    borderRadius: 24,
    marginHorizontal: spacing.md,
    marginVertical: spacing.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBg: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  emptyText: {
    fontSize: fontSizes.xs + 1,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 18,
  },
  chartTitle: {
    fontSize: fontSizes.xs - 1,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: spacing.md,
  },
  chartWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  centerOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerLabel: {
    fontSize: fontSizes.xs - 3,
    fontWeight: '800',
    letterSpacing: 1,
  },
  centerValue: {
    fontSize: fontSizes.sm + 1,
    fontWeight: '900',
    marginTop: 2,
  },
  legendContainer: {
    flex: 1,
    marginLeft: spacing.lg,
    gap: spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: spacing.sm,
  },
  legendDetails: {
    flex: 1,
  },
  legendName: {
    fontSize: fontSizes.xs,
    fontWeight: '800',
  },
  legendStats: {
    fontSize: fontSizes.xs - 2,
    fontWeight: '700',
    marginTop: 1,
  },
});

export default DoughnutChart;
