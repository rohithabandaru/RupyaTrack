// src/components/CustomChart.tsx

import React from 'react';
import { StyleSheet, View, Text, useWindowDimensions } from 'react-native';
import Svg, { Line, Defs, LinearGradient, Stop, Rect, Text as SvgText } from 'react-native-svg';
import { ThemeColors, spacing, fontSizes } from '../theme/theme';

interface DataPoint {
  month: string;
  income: number;
  expense: number;
}

interface CustomChartProps {
  data: DataPoint[];
  theme: ThemeColors;
}

const CHART_HEIGHT = 200;
const PADDING = 25;

export const CustomChart: React.FC<CustomChartProps> = ({ data, theme }) => {
  const { width: screenWidth } = useWindowDimensions();

  if (!data || data.length === 0) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: theme.card }]}>
        <Text style={{ color: theme.textMuted }}>No transaction analytics available</Text>
      </View>
    );
  }

  // Calculate dynamic dimensions
  const chartWidth = screenWidth - spacing.md * 2;
  const usableWidth = chartWidth - PADDING * 2;
  const usableHeight = CHART_HEIGHT - PADDING * 2 - 20; // 20px headroom for labels
  const baselineY = CHART_HEIGHT - PADDING - 20;

  // Calculate scaling boundaries
  const maxVal = Math.max(
    ...data.map(d => Math.max(d.income, d.expense)),
    1000 // Prevent division by zero
  );

  const pointsCount = data.length;
  
  // Bar grouping configurations
  const groupWidth = usableWidth / pointsCount;
  const barWidth = Math.max(8, groupWidth * 0.28); // Dynamic width scaling with safety bound
  const barSpacing = 3; // Space between income and expense bars

  return (
    <View style={[styles.container, { backgroundColor: theme.card, borderColor: theme.border }, theme.cardShadow]}>
      <Text style={[styles.chartTitle, { color: theme.textMuted }]}>
        MONTHLY TRANSACTION ANALYTICS
      </Text>
      
      {/* Legend identifiers */}
      <View style={styles.legendContainer}>
        <View style={styles.legendRow}>
          <View style={[styles.legendDot, { backgroundColor: theme.income }]} />
          <Text style={[styles.legendText, { color: theme.text }]}>Credits</Text>
        </View>
        <View style={styles.legendRow}>
          <View style={[styles.legendDot, { backgroundColor: theme.expense }]} />
          <Text style={[styles.legendText, { color: theme.text }]}>Debits</Text>
        </View>
      </View>

      <View style={styles.svgWrapper}>
        <Svg width={chartWidth} height={CHART_HEIGHT}>
          <Defs>
            {/* Credits / Income bar gradient */}
            <LinearGradient id="incomeBarGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={theme.income} stopOpacity="1" />
              <Stop offset="1" stopColor={theme.income} stopOpacity="0.8" />
            </LinearGradient>
            
            {/* Debits / Expense bar gradient */}
            <LinearGradient id="expenseBarGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={theme.expense} stopOpacity="1" />
              <Stop offset="1" stopColor={theme.expense} stopOpacity="0.8" />
            </LinearGradient>
          </Defs>

          {/* Grid Baseline Grid lines */}
          <Line
            x1={PADDING}
            y1={baselineY}
            x2={chartWidth - PADDING}
            y2={baselineY}
            stroke={theme.border}
            strokeWidth="1"
          />
          <Line
            x1={PADDING}
            y1={PADDING + usableHeight * 0.5}
            x2={chartWidth - PADDING}
            y2={PADDING + usableHeight * 0.5}
            stroke={theme.border}
            strokeWidth="0.5"
            strokeDasharray="4, 4"
          />
          <Line
            x1={PADDING}
            y1={PADDING}
            x2={chartWidth - PADDING}
            y2={PADDING}
            stroke={theme.border}
            strokeWidth="0.5"
            strokeDasharray="4, 4"
          />

          {/* Grouped Bars */}
          {data.map((d, index) => {
            // Find center coordinate of the current month group
            const groupCenterX = PADDING + (index + 0.5) * groupWidth;
            
            // X coordinates for both bars
            const incomeX = groupCenterX - barWidth - barSpacing / 2;
            const expenseX = groupCenterX + barSpacing / 2;

            // Height calculations
            const incomeHeight = d.income > 0 ? Math.max(3, (d.income / maxVal) * usableHeight) : 0;
            const expenseHeight = d.expense > 0 ? Math.max(3, (d.expense / maxVal) * usableHeight) : 0;

            // Y coordinates (SVG builds downwards from top-left)
            const incomeY = baselineY - incomeHeight;
            const expenseY = baselineY - expenseHeight;

            return (
              <React.Fragment key={`group-${index}`}>
                {/* Income Bar (Credits) */}
                {incomeHeight > 0 && (
                  <Rect
                    x={incomeX}
                    y={incomeY}
                    width={barWidth}
                    height={incomeHeight}
                    fill="url(#incomeBarGrad)"
                    rx={4} // Rounded corners
                    ry={4}
                  />
                )}

                {/* Expense Bar (Debits) */}
                {expenseHeight > 0 && (
                  <Rect
                    x={expenseX}
                    y={expenseY}
                    width={barWidth}
                    height={expenseHeight}
                    fill="url(#expenseBarGrad)"
                    rx={4} // Rounded corners
                    ry={4}
                  />
                )}
              </React.Fragment>
            );
          })}

          {/* Month labels inside SVG: perfectly aligned and centered under each bar group */}
          {data.map((d, index) => {
            const x = PADDING + (index + 0.5) * groupWidth;
            const y = CHART_HEIGHT - PADDING + 12; // Perfectly sitting under the baseline
            return (
              <SvgText
                key={`month-${index}`}
                x={x}
                y={y}
                fill={theme.textMuted}
                fontSize={fontSizes.xs - 2}
                fontWeight="700"
                textAnchor="middle"
              >
                {d.month.toUpperCase()}
              </SvgText>
            );
          })}
        </Svg>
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
    height: CHART_HEIGHT,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.md,
    marginVertical: spacing.sm,
  },
  chartTitle: {
    fontSize: fontSizes.xs - 1,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: spacing.xs,
  },
  legendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  legendText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
  },
  svgWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default CustomChart;
