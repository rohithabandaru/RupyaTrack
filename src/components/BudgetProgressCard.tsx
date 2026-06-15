// src/components/BudgetProgressCard.tsx

import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { ThemeColors, spacing, fontSizes } from '../theme/theme';
import { CategoryType, CATEGORIES } from '../services/storage';
import { CustomIcon } from './CustomIcon';
import { formatRupee } from './StatCard';

interface BudgetProgressCardProps {
  category: CategoryType;
  spent: number;
  limit: number;
  theme: ThemeColors;
  onEditPress?: () => void;
}

export const BudgetProgressCard: React.FC<BudgetProgressCardProps> = ({
  category,
  spent,
  limit,
  theme,
  onEditPress,
}) => {
  const percent = limit > 0 ? Math.min(100, (spent / limit) * 100) : 0;
  const remaining = limit - spent;
  const isOverspent = remaining < 0;

  // Determine progress color
  let progressColor = theme.income;
  if (percent >= 100) {
    progressColor = theme.expense;
  } else if (percent >= 70) {
    progressColor = '#FF9F43'; // Amber
  }

  const catMeta = CATEGORIES[category];

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }, theme.cardShadow]}>
      <View style={styles.headerRow}>
        <View style={styles.categoryInfo}>
          <View style={[styles.iconWrapper, { backgroundColor: catMeta?.color + '15' }]}>
            <CustomIcon name={(catMeta?.icon || 'note') as import('./CustomIcon').IconType} color={catMeta?.color || theme.primary} size={18} />
          </View>
          <Text style={[styles.categoryName, { color: theme.text }]}>
            {category.toUpperCase()}
          </Text>
        </View>
        
        {onEditPress && (
          <TouchableOpacity 
            onPress={onEditPress} 
            style={styles.editButton}
            accessibilityLabel={`Edit budget for ${category}`}
            accessibilityRole="button"
          >
            <CustomIcon name="plus" color={theme.primary} size={16} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.detailsRow}>
        <Text style={[styles.spentLabel, { color: theme.textMuted }]}>
          Spent: <Text style={{ color: theme.text, fontWeight: '700' }}>{formatRupee(spent)}</Text>
        </Text>
        <Text style={[styles.limitLabel, { color: theme.textMuted }]}>
          Limit: <Text style={{ color: theme.text, fontWeight: '700' }}>{formatRupee(limit)}</Text>
        </Text>
      </View>

      {/* Progress Track */}
      <View style={[styles.progressBarTrack, { backgroundColor: theme.border }]}>
        <View 
          style={[
            styles.progressBarFill, 
            { 
              width: `${percent}%`, 
              backgroundColor: progressColor 
            }
          ]} 
        />
      </View>

      <View style={styles.footerRow}>
        {isOverspent ? (
          <Text style={[styles.footerText, { color: theme.expense, fontWeight: '700' }]}>
            OVERSPENT BY {formatRupee(Math.abs(remaining))}
          </Text>
        ) : (
          <Text style={[styles.footerText, { color: theme.income, fontWeight: '700' }]}>
            {formatRupee(remaining)} REMAINING
          </Text>
        )}
        <Text style={[styles.percentText, { color: theme.textMuted }]}>
          {Math.round((spent / limit) * 100 || 0)}% Used
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: spacing.md,
    marginVertical: spacing.xs,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  categoryName: {
    fontSize: fontSizes.xs,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  editButton: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  spentLabel: {
    fontSize: fontSizes.xs - 1,
  },
  limitLabel: {
    fontSize: fontSizes.xs - 1,
  },
  progressBarTrack: {
    height: 8,
    borderRadius: 4,
    width: '100%',
    overflow: 'hidden',
    marginVertical: spacing.xs,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  footerText: {
    fontSize: fontSizes.xs - 3,
    letterSpacing: 0.5,
  },
  percentText: {
    fontSize: fontSizes.xs - 3,
    fontWeight: '700',
  },
});

export default BudgetProgressCard;
