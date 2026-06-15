// src/components/FilterSheet.tsx

import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  Modal, 
  TouchableOpacity, 
  ScrollView, 
  TextInput,
  Platform
} from 'react-native';
import { MotiView } from 'moti';
import { ThemeColors, spacing, fontSizes } from '../theme/theme';
import { CategoryType, CATEGORIES } from '../services/storage';

export interface FilterState {
  categories: CategoryType[];
  dateRange: 'all' | 'week' | 'month' | '30days';
  minAmount: string;
  maxAmount: string;
  sortBy: 'newest' | 'oldest' | 'highest' | 'lowest';
}

interface FilterSheetProps {
  visible: boolean;
  onClose: () => void;
  filters: FilterState;
  onApply: (filters: FilterState) => void;
  theme: ThemeColors;
}

const CATEGORY_LIST: CategoryType[] = ['Salary', 'Food', 'Travel', 'Shopping', 'Bills', 'Entertainment'];
const SORT_OPTIONS: { label: string; value: FilterState['sortBy'] }[] = [
  { label: 'NEWEST', value: 'newest' },
  { label: 'OLDEST', value: 'oldest' },
  { label: 'HIGHEST', value: 'highest' },
  { label: 'LOWEST', value: 'lowest' },
];

export const FilterSheet: React.FC<FilterSheetProps> = ({
  visible,
  onClose,
  filters,
  onApply,
  theme,
}) => {
  const [localFilters, setLocalFilters] = useState<FilterState>(filters);

  // Sync local filters when sheet opens
  useEffect(() => {
    if (visible) {
      setLocalFilters(filters);
    }
  }, [visible, filters]);

  const handleCategoryPress = (cat: CategoryType) => {
    const exists = localFilters.categories.includes(cat);
    let updated: CategoryType[] = [];
    if (exists) {
      updated = localFilters.categories.filter(c => c !== cat);
    } else {
      updated = [...localFilters.categories, cat];
    }
    setLocalFilters({ ...localFilters, categories: updated });
  };

  const handleReset = () => {
    setLocalFilters({
      categories: [],
      dateRange: 'all',
      minAmount: '',
      maxAmount: '',
      sortBy: 'newest',
    });
  };

  const handleApply = () => {
    onApply(localFilters);
    onClose();
  };

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        {/* Dismiss outer backdrop tap */}
        <TouchableOpacity style={styles.flexDismiss} activeOpacity={1} onPress={onClose} />

        <MotiView
          from={{ translateY: 300, opacity: 0 }}
          animate={{ translateY: 0, opacity: 1 }}
          transition={{ type: 'spring', damping: 20 }}
          style={[styles.sheetContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          {/* Header Row */}
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: theme.text }]}>LEDGER FILTERS</Text>
            
            <TouchableOpacity onPress={handleReset} style={styles.resetButton} accessibilityRole="button">
              <Text style={[styles.resetText, { color: theme.primary }]}>RESET ALL</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            
            {/* 1. Sort Section */}
            <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>SORT BY</Text>
            <View style={styles.sortGrid}>
              {SORT_OPTIONS.map(opt => {
                const isSelected = localFilters.sortBy === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    activeOpacity={0.8}
                    onPress={() => setLocalFilters({ ...localFilters, sortBy: opt.value })}
                    style={[
                      styles.sortBadge,
                      { borderColor: theme.border },
                      isSelected && { backgroundColor: theme.primary + '15', borderColor: theme.primary }
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                  >
                    <Text style={[styles.badgeText, { color: isSelected ? theme.primary : theme.textMuted }]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* 2. Date Range Section */}
            <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>TIME HORIZON</Text>
            <View style={styles.sortGrid}>
              {(['all', 'week', 'month', '30days'] as const).map(range => {
                const isSelected = localFilters.dateRange === range;
                const labelsMap = { all: 'ALL TIME', week: 'THIS WEEK', month: 'THIS MONTH', '30days': '30 DAYS' };
                return (
                  <TouchableOpacity
                    key={range}
                    activeOpacity={0.8}
                    onPress={() => setLocalFilters({ ...localFilters, dateRange: range })}
                    style={[
                      styles.sortBadge,
                      { borderColor: theme.border },
                      isSelected && { backgroundColor: theme.primary + '15', borderColor: theme.primary }
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                  >
                    <Text style={[styles.badgeText, { color: isSelected ? theme.primary : theme.textMuted }]}>
                      {labelsMap[range]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* 3. Category Multi-Select Section */}
            <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>CATEGORIES</Text>
            <View style={styles.categoriesGrid}>
              {CATEGORY_LIST.map(cat => {
                const isSelected = localFilters.categories.includes(cat);
                const color = CATEGORIES[cat]?.color || theme.primary;
                return (
                  <TouchableOpacity
                    key={cat}
                    activeOpacity={0.8}
                    onPress={() => handleCategoryPress(cat)}
                    style={[
                      styles.categoryBadge,
                      {
                        borderColor: isSelected ? color : theme.border,
                        backgroundColor: isSelected ? color + '15' : 'transparent',
                        borderWidth: isSelected ? 1.5 : 1,
                      }
                    ]}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isSelected }}
                  >
                    <Text style={[styles.badgeText, { color: isSelected ? color : theme.textMuted }]}>
                      {cat.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* 4. Amount Range Section */}
            <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>AMOUNT RANGE</Text>
            <View style={styles.amountRow}>
              <View style={[styles.inputBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.currency, { color: theme.textMuted }]}>₹</Text>
                <TextInput
                  style={[styles.input, { color: theme.text }]}
                  placeholder="Min"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="numeric"
                  value={localFilters.minAmount}
                  onChangeText={txt => setLocalFilters({ ...localFilters, minAmount: txt })}
                  accessibilityLabel="Minimum amount"
                />
              </View>
              
              <Text style={[styles.amountRangeSeparator, { color: theme.textMuted }]}>to</Text>

              <View style={[styles.inputBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.currency, { color: theme.textMuted }]}>₹</Text>
                <TextInput
                  style={[styles.input, { color: theme.text }]}
                  placeholder="Max"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="numeric"
                  value={localFilters.maxAmount}
                  onChangeText={txt => setLocalFilters({ ...localFilters, maxAmount: txt })}
                  accessibilityLabel="Maximum amount"
                />
              </View>
            </View>

          </ScrollView>

          {/* Action buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity 
              activeOpacity={0.8}
              onPress={onClose}
              style={[styles.actionBtn, { borderColor: theme.border, borderWidth: 1 }]}
              accessibilityRole="button"
            >
              <Text style={[styles.cancelText, { color: theme.textMuted }]}>CLOSE</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              activeOpacity={0.8}
              onPress={handleApply}
              style={[styles.actionBtn, { backgroundColor: theme.primary }]}
              accessibilityRole="button"
            >
              <Text style={styles.applyText}>APPLY FILTERS</Text>
            </TouchableOpacity>
          </View>
        </MotiView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  flexDismiss: {
    flex: 1,
  },
  sheetContainer: {
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: Platform.OS === 'ios' ? spacing.xl : spacing.lg,
    maxHeight: '75%',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: spacing.sm,
  },
  title: {
    fontSize: fontSizes.sm + 1,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  resetButton: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  resetText: {
    fontSize: fontSizes.xs - 2,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  scrollContent: {
    paddingBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: fontSizes.xs - 4,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: spacing.md,
    marginBottom: spacing.xs + 2,
  },
  sortGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  sortBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: fontSizes.xs - 3,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: 12,
    borderWidth: 1,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  inputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    height: 46,
    paddingHorizontal: spacing.sm + 2,
  },
  currency: {
    fontSize: fontSizes.sm,
    fontWeight: '800',
    marginRight: 4,
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: fontSizes.sm - 1,
    fontWeight: '700',
    padding: 0,
  },
  amountRangeSeparator: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  actionBtn: {
    flex: 1,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: fontSizes.xs - 2,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  applyText: {
    color: '#FFFFFF',
    fontSize: fontSizes.xs - 2,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});

export default FilterSheet;
