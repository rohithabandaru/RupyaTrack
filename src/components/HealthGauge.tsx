// src/components/HealthGauge.tsx

import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { MotiView } from 'moti';
import { ThemeColors, spacing, fontSizes } from '../theme/theme';
import { HealthScoreData } from '../types/analyticsTypes';
import { CustomIcon } from './CustomIcon';

interface HealthGaugeProps {
  data: HealthScoreData;
  theme: ThemeColors;
  loggingCount: number;
}

export const HealthGauge: React.FC<HealthGaugeProps> = ({ data, theme, loggingCount }) => {
  const { score, rating, description, savingsRate } = data;

  // SVG parameters
  const RADIUS = 70;
  const STROKE_WIDTH = 14;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS; // ~439.82
  const SVG_SIZE = (RADIUS + STROKE_WIDTH) * 2 + 10;
  const CENTER = SVG_SIZE / 2;

  // Determine status color based on score tier
  let scoreColor = theme.expense;
  let statusIcon: import('./CustomIcon').IconType = 'alert-circle';
  if (score >= 80) {
    scoreColor = theme.income;
    statusIcon = 'check';
  } else if (score >= 60) {
    scoreColor = theme.primary;
    statusIcon = 'chart-bar';
  } else if (score >= 40) {
    scoreColor = '#FF9F43'; // Amber / Orange
    statusIcon = 'info';
  }

  // Calculate Dashoffset: 0 means full, CIRCUMFERENCE means empty
  const strokeOffset = CIRCUMFERENCE - (score / 100) * CIRCUMFERENCE;

  return (
    <View style={[styles.container, { backgroundColor: theme.card, borderColor: theme.border }, theme.cardShadow]}>
      <Text style={[styles.title, { color: theme.textMuted }]}>
        FINANCIAL HEALTH SCORE
      </Text>

      <View style={styles.gaugeAligner}>
        {/* Animated Circle Container */}
        <MotiView
          from={{ opacity: 0, scale: 0.8, rotate: '-90deg' }}
          animate={{ opacity: 1, scale: 1, rotate: '-90deg' }}
          transition={{ type: 'spring', damping: 16 }}
          style={{ width: SVG_SIZE, height: SVG_SIZE }}
        >
          <Svg width={SVG_SIZE} height={SVG_SIZE}>
            <G x={CENTER} y={CENTER}>
              {/* Background Ring */}
              <Circle
                cx="0"
                cy="0"
                r={RADIUS}
                fill="transparent"
                stroke={theme.border}
                strokeWidth={STROKE_WIDTH}
              />
              
              {/* Progress Ring */}
              <Circle
                cx="0"
                cy="0"
                r={RADIUS}
                fill="transparent"
                stroke={scoreColor}
                strokeWidth={STROKE_WIDTH}
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={strokeOffset}
                strokeLinecap="round"
              />
            </G>
          </Svg>

          {/* Center Info Overlay (counter-rotated to stay upright) */}
          <View style={[styles.centerOverlay, { transform: [{ rotate: '90deg' }] }]}>
            <Text style={[styles.scoreNumber, { color: theme.text }]}>
              {score}
            </Text>
            <Text style={[styles.scoreMax, { color: theme.textMuted }]}>
              / 100
            </Text>
          </View>
        </MotiView>

        {/* Rating Summary Block */}
        <View style={styles.summaryBlock}>
          <MotiView
            from={{ opacity: 0, translateY: 10 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', duration: 450 }}
            style={[styles.badge, { backgroundColor: scoreColor + '15' }]}
          >
            <CustomIcon name={statusIcon} color={scoreColor} size={14} />
            <Text style={[styles.badgeText, { color: scoreColor }]}>
              {rating}
            </Text>
          </MotiView>

          <Text style={[styles.description, { color: theme.text }]} numberOfLines={3}>
            {description}
          </Text>
        </View>
      </View>

      {/* Checklist / Score Factors */}
      <View style={[styles.divider, { backgroundColor: theme.border }]} />
      <View style={styles.factorsRow}>
        {/* Factor 1: Savings rate */}
        <View style={styles.factorItem}>
          <Text style={[styles.factorLabel, { color: theme.textMuted }]}>SAVINGS RATE</Text>
          <Text style={[styles.factorValue, { color: savingsRate >= 15 ? theme.income : theme.text }]}>
            {savingsRate}%
          </Text>
        </View>

        {/* Factor 2: Log Consistency */}
        <View style={styles.factorItem}>
          <Text style={[styles.factorLabel, { color: theme.textMuted }]}>LOG CONSISTENCY</Text>
          <Text style={[styles.factorValue, { color: loggingCount >= 10 ? theme.income : theme.text }]}>
            {loggingCount} txn
          </Text>
        </View>

        {/* Factor 3: Standing */}
        <View style={styles.factorItem}>
          <Text style={[styles.factorLabel, { color: theme.textMuted }]}>WALLET STATUS</Text>
          <Text style={[styles.factorValue, { color: score >= 60 ? theme.income : theme.expense }]}>
            {score >= 60 ? 'STABLE' : 'RISKY'}
          </Text>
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
  title: {
    fontSize: fontSizes.xs - 1,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: spacing.md,
  },
  gaugeAligner: {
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
  scoreNumber: {
    fontSize: fontSizes.xl + 4,
    fontWeight: '900',
  },
  scoreMax: {
    fontSize: fontSizes.xs - 2,
    fontWeight: '800',
    marginTop: -2,
  },
  summaryBlock: {
    flex: 1,
    marginLeft: spacing.md,
    alignItems: 'flex-start',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: 10,
    marginBottom: spacing.sm,
  },
  badgeText: {
    fontSize: fontSizes.xs - 1,
    fontWeight: '800',
    marginLeft: 4,
    letterSpacing: 0.5,
  },
  description: {
    fontSize: fontSizes.xs,
    fontWeight: '600',
    lineHeight: 16,
  },
  divider: {
    height: 1,
    marginVertical: spacing.md,
  },
  factorsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  factorItem: {
    alignItems: 'center',
  },
  factorLabel: {
    fontSize: fontSizes.xs - 4,
    fontWeight: '800',
    letterSpacing: 1.0,
  },
  factorValue: {
    fontSize: fontSizes.xs + 1,
    fontWeight: '800',
    marginTop: 4,
  },
});

export default HealthGauge;
