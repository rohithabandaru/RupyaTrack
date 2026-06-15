// src/components/TrendLineChart.tsx

import React from 'react';
import { StyleSheet, View, Text, useWindowDimensions } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Line, Text as SvgText, Circle } from 'react-native-svg';
import { ThemeColors, spacing, fontSizes } from '../theme/theme';
import { WeeklyTrendPoint, YearlyTrendPoint } from '../types/analyticsTypes';

interface TrendLineChartProps {
  weeklyData?: WeeklyTrendPoint[];
  yearlyData?: YearlyTrendPoint[];
  theme: ThemeColors;
}

const CHART_HEIGHT = 200;
const PADDING_LEFT = 45;
const PADDING_RIGHT = 15;
const PADDING_TOP = 20;
const PADDING_BOTTOM = 30;

export const TrendLineChart: React.FC<TrendLineChartProps> = ({ weeklyData, yearlyData, theme }) => {
  const { width: screenWidth } = useWindowDimensions();
  const chartWidth = screenWidth - spacing.md * 2;
  const usableWidth = chartWidth - PADDING_LEFT - PADDING_RIGHT;
  const usableHeight = CHART_HEIGHT - PADDING_TOP - PADDING_BOTTOM;
  const baselineY = CHART_HEIGHT - PADDING_BOTTOM;

  const isWeekly = !!weeklyData && weeklyData.length > 0;
  const isYearly = !!yearlyData && yearlyData.length > 0;

  if (!isWeekly && !isYearly) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: theme.card }]}>
        <Text style={{ color: theme.textMuted }}>No trend data available</Text>
      </View>
    );
  }

  // Calculate coordinates & max values
  let maxVal = 1000;
  let pointsCount = 0;
  let labels: string[] = [];

  // Data extraction arrays
  const line1: number[] = []; // Weekly expenses OR Yearly incomes
  const line2: number[] = []; // Yearly expenses

  if (isWeekly && weeklyData) {
    pointsCount = weeklyData.length;
    weeklyData.forEach(d => {
      line1.push(d.amount);
      labels.push(d.day);
    });
    maxVal = Math.max(...line1, 1000);
  } else if (isYearly && yearlyData) {
    pointsCount = yearlyData.length;
    yearlyData.forEach(d => {
      line1.push(d.income);
      line2.push(d.expense);
      labels.push(d.month.split(" ")[0]); // Just month abbreviation
    });
    maxVal = Math.max(...line1, ...line2, 1000);
  }

  // Round maxVal up to clean numbers (e.g. multiples of 1000 or 10000)
  const roundMaxVal = (val: number): number => {
    if (val <= 1000) return 1000;
    const digits = Math.floor(Math.log10(val));
    const factor = Math.pow(10, digits);
    return Math.ceil(val / (factor / 2)) * (factor / 2);
  };
  const roundedMax = roundMaxVal(maxVal);

  const getX = (index: number) => {
    if (pointsCount <= 1) return PADDING_LEFT;
    return PADDING_LEFT + (index / (pointsCount - 1)) * usableWidth;
  };

  const getY = (val: number) => {
    const ratio = val / roundedMax;
    return baselineY - ratio * usableHeight;
  };

  // Generate SVG Path string
  const buildPath = (dataValues: number[]) => {
    if (dataValues.length === 0) return '';
    return dataValues.map((v, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(v)}`).join(' ');
  };

  // Generate closed Area Path string
  const buildAreaPath = (dataValues: number[]) => {
    if (dataValues.length === 0) return '';
    const linePath = buildPath(dataValues);
    const startX = getX(0);
    const endX = getX(dataValues.length - 1);
    return `${linePath} L ${endX} ${baselineY} L ${startX} ${baselineY} Z`;
  };

  const path1 = buildPath(line1);
  const area1 = buildAreaPath(line1);
  
  const path2 = isYearly ? buildPath(line2) : '';
  const area2 = isYearly ? buildAreaPath(line2) : '';

  // Grid levels (3 lines: baseline, mid, top)
  const gridLevels = [0, 0.5, 1];

  return (
    <View style={[styles.container, { backgroundColor: theme.card, borderColor: theme.border }, theme.cardShadow]}>
      <Text style={[styles.chartTitle, { color: theme.textMuted }]}>
        {isWeekly ? 'WEEKLY OUTFLOW LOGS' : 'YEARLY BALANCE FLOW'}
      </Text>

      {/* Legends */}
      <View style={styles.legendContainer}>
        {isWeekly ? (
          <View style={styles.legendRow}>
            <View style={[styles.legendDot, { backgroundColor: theme.expense }]} />
            <Text style={[styles.legendText, { color: theme.text }]}>Expenses</Text>
          </View>
        ) : (
          <>
            <View style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: theme.income }]} />
              <Text style={[styles.legendText, { color: theme.text }]}>Income</Text>
            </View>
            <View style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: theme.expense }]} />
              <Text style={[styles.legendText, { color: theme.text }]}>Expenses</Text>
            </View>
          </>
        )}
      </View>

      <View style={styles.svgWrapper}>
        <Svg width={chartWidth} height={CHART_HEIGHT}>
          <Defs>
            {/* Gradients */}
            <LinearGradient id="incomeAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={theme.income} stopOpacity="0.25" />
              <Stop offset="1" stopColor={theme.income} stopOpacity="0.0" />
            </LinearGradient>
            
            <LinearGradient id="expenseAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={theme.expense} stopOpacity="0.25" />
              <Stop offset="1" stopColor={theme.expense} stopOpacity="0.0" />
            </LinearGradient>
          </Defs>

          {/* Grid lines & values */}
          {gridLevels.map((lvl, index) => {
            const val = roundedMax * lvl;
            const y = getY(val);
            return (
              <React.Fragment key={`grid-${index}`}>
                <Line
                  x1={PADDING_LEFT}
                  y1={y}
                  x2={chartWidth - PADDING_RIGHT}
                  y2={y}
                  stroke={theme.border}
                  strokeWidth={index === 0 ? '1' : '0.5'}
                  strokeDasharray={index === 0 ? '0' : '4, 4'}
                />
                <SvgText
                  x={PADDING_LEFT - 8}
                  y={y + 4}
                  fill={theme.textMuted}
                  fontSize={fontSizes.xs - 3}
                  fontWeight="700"
                  textAnchor="end"
                >
                  {roundedMax >= 1000 ? `₹${Math.round(val / 1000)}k` : `₹${Math.round(val)}`}
                </SvgText>
              </React.Fragment>
            );
          })}

          {/* Render Area/Line 1 (Expense if weekly, Income if yearly) */}
          {path1 !== '' && (
            <>
              <Path
                d={area1}
                fill={isWeekly ? 'url(#expenseAreaGrad)' : 'url(#incomeAreaGrad)'}
              />
              <Path
                d={path1}
                fill="none"
                stroke={isWeekly ? theme.expense : theme.income}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Plot points as circles */}
              {line1.map((val, idx) => (
                <Circle
                  key={`pt1-${idx}`}
                  cx={getX(idx)}
                  cy={getY(val)}
                  r="3.5"
                  fill={theme.surface}
                  stroke={isWeekly ? theme.expense : theme.income}
                  strokeWidth="2"
                />
              ))}
            </>
          )}

          {/* Render Area/Line 2 (Expense if yearly) */}
          {isYearly && path2 !== '' && (
            <>
              <Path
                d={area2}
                fill="url(#expenseAreaGrad)"
              />
              <Path
                d={path2}
                fill="none"
                stroke={theme.expense}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Plot points as circles */}
              {line2.map((val, idx) => (
                <Circle
                  key={`pt2-${idx}`}
                  cx={getX(idx)}
                  cy={getY(val)}
                  r="3.5"
                  fill={theme.surface}
                  stroke={theme.expense}
                  strokeWidth="2"
                />
              ))}
            </>
          )}

          {/* X axis labels */}
          {labels.map((lbl, index) => {
            // Label decluttering for yearly trends: only show every second month if workspace gets narrow
            if (isYearly && pointsCount > 6 && index % 2 !== 0) return null;
            
            const x = getX(index);
            const y = CHART_HEIGHT - 10;
            return (
              <SvgText
                key={`lbl-${index}`}
                x={x}
                y={y}
                fill={theme.textMuted}
                fontSize={fontSizes.xs - 3}
                fontWeight="700"
                textAnchor="middle"
              >
                {lbl.toUpperCase()}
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
    gap: spacing.md,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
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

export default TrendLineChart;
