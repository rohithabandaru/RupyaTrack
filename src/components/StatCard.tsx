// src/components/StatCard.tsx

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ThemeColors, spacing, fontSizes } from '../theme/theme';
import { CustomIcon } from './CustomIcon';

interface StatCardProps {
  type: 'balance' | 'income' | 'expense';
  amount: number;
  theme: ThemeColors;
}

export const formatRupee = (num: number): string => {
  if (num === undefined || num === null || isNaN(num)) return '₹0';
  // Standard Indian numbering format (e.g. ₹1,50,000)
  return '₹' + Number(num).toLocaleString('en-IN');
};

export const StatCard: React.FC<StatCardProps> = ({ type, amount, theme }) => {
  let title = 'BALANCE';
  let iconName: import('./CustomIcon').IconType = 'cash';
  let iconColor = theme.primary;
  let iconBg = theme.glow;

  if (type === 'income') {
    title = 'INCOME';
    iconName = 'cash';
    iconColor = theme.income;
    iconBg = theme.incomeLight;
  } else if (type === 'expense') {
    title = 'EXPENSES';
    iconName = 'file-document';
    iconColor = theme.expense;
    iconBg = theme.expenseLight;
  }

  const isBalance = type === 'balance';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isBalance ? theme.primaryGradient[0] : theme.card,
          borderColor: isBalance ? 'transparent' : theme.border,
          overflow: 'hidden',
        },
        isBalance ? styles.fullCard : styles.halfCard,
        theme.cardShadow,
      ]}
    >
      {/* Decorative gradient orbs for the balance hero card */}
      {isBalance && (
        <>
          <View style={[styles.gradientOrb, styles.orbTopRight, { backgroundColor: theme.primaryGradient[1] }]} />
          <View style={[styles.gradientOrb, styles.orbBottomLeft, { backgroundColor: theme.accent }]} />
        </>
      )}
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: isBalance ? 'rgba(255,255,255,0.75)' : theme.textMuted }]}>{title}</Text>
        <View style={[styles.iconContainer, { backgroundColor: isBalance ? 'rgba(255,255,255,0.2)' : iconBg }]}>
          <CustomIcon name={iconName} color={isBalance ? '#FFFFFF' : iconColor} size={isBalance ? 20 : 16} />
        </View>
      </View>
      <Text
        style={[
          styles.amount,
          { color: isBalance ? '#FFFFFF' : theme.text },
          isBalance ? styles.largeAmount : styles.smallAmount,
        ]}
        numberOfLines={1}
      >
        {formatRupee(amount)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: spacing.md + 4,
    justifyContent: 'space-between',
  },
  fullCard: {
    width: '91%', // Matches spacing.lg offset
    height: 130,
  },
  halfCard: {
    width: '44%', // Matches spacing.lg offset for half width
    height: 105,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: fontSizes.xs - 2,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  amount: {
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  largeAmount: {
    fontSize: fontSizes.xl + 4,
    marginTop: spacing.sm,
  },
  smallAmount: {
    fontSize: fontSizes.lg,
    marginTop: spacing.xs,
  },
  gradientOrb: {
    position: 'absolute',
    borderRadius: 999,
  },
  orbTopRight: {
    top: -40,
    right: -40,
    width: 120,
    height: 120,
    opacity: 0.3,
  },
  orbBottomLeft: {
    bottom: -30,
    left: -30,
    width: 100,
    height: 100,
    opacity: 0.15,
  },
});

export default StatCard;
