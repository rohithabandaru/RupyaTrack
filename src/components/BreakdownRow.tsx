// src/components/BreakdownRow.tsx

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ThemeColors, spacing, fontSizes } from '../theme/theme';
import { CategoryBreakdownItem } from '../types/analyticsTypes';
import { formatRupee } from './StatCard';

interface BreakdownRowProps {
  item: CategoryBreakdownItem;
  theme: ThemeColors;
}

export const BreakdownRow: React.FC<BreakdownRowProps> = React.memo(({ item, theme }) => {
  return (
    <View 
      style={[
        styles.breakdownRow, 
        { backgroundColor: theme.card, borderColor: theme.border },
        theme.cardShadow
      ]}
    >
      <View style={styles.rowLeft}>
        {/* Tiny category square identifier */}
        <View style={[styles.categorySquare, { backgroundColor: item.color }]} />
        <View style={styles.categoryInfoWrapper}>
          <Text style={[styles.categoryName, { color: theme.text }]} numberOfLines={1}>
            {item.category}
          </Text>
          <Text style={[styles.categoryDetails, { color: theme.textMuted }]}>
            {item.percentage}% of overall spendings
          </Text>
        </View>
      </View>

      <View style={styles.rowRight}>
        <Text style={[styles.breakdownAmount, { color: theme.text }]}>
          {formatRupee(item.amount)}
        </Text>
        {/* Custom progress loading visual bar representing percentage share */}
        <View style={[styles.progressBarContainer, { backgroundColor: theme.border }]}>
          <View 
            style={[
              styles.progressBarFill, 
              { backgroundColor: item.color, width: `${Math.min(100, Math.max(0, item.percentage))}%` }
            ]} 
          />
        </View>
      </View>
    </View>
  );
});

BreakdownRow.displayName = 'BreakdownRow';

const styles = StyleSheet.create({
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 20,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1.2,
  },
  categorySquare: {
    width: 14,
    height: 14,
    borderRadius: 4,
  },
  categoryName: {
    fontSize: fontSizes.sm,
    fontWeight: '800',
  },
  categoryDetails: {
    fontSize: fontSizes.xs - 1,
    marginTop: 2,
  },
  rowRight: {
    alignItems: 'flex-end',
    flex: 0.8,
  },
  breakdownAmount: {
    fontSize: fontSizes.sm,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  progressBarContainer: {
    width: 80,
    height: 5,
    borderRadius: 3,
    marginTop: 6,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  categoryInfoWrapper: {
    marginLeft: spacing.sm,
    flex: 1,
  },
});
