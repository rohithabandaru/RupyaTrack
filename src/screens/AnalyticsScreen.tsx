// src/screens/AnalyticsScreen.tsx

import React, { useState, useCallback, useMemo } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  ScrollView, 
  Platform,
  TouchableOpacity,
  TextInput,
  Modal
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MotiView, AnimatePresence } from 'moti';

import { useTrackerStore } from '../store/trackerStore';
import { CategoryType } from '../services/storage';
import { isFutureTransaction } from '../utils/dateUtils';
import { computeAdvancedAnalytics } from '../utils/analyticsEngine';
import { spacing, fontSizes } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import GradientBackground from '../components/GradientBackground';
import CustomChart from '../components/CustomChart';
import DoughnutChart from '../components/DoughnutChart';
import TrendLineChart from '../components/TrendLineChart';
import HealthGauge from '../components/HealthGauge';
import BudgetProgressCard from '../components/BudgetProgressCard';
import { CustomIcon } from '../components/CustomIcon';
import { formatRupee } from '../components/StatCard';
import { BreakdownRow } from '../components/BreakdownRow';
import { ChartSkeleton, StatCardSkeleton } from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';

type TabType = 'dashboard' | 'trends' | 'budgets' | 'insights';
type TrendRange = 'weekly' | 'yearly';

const TAB_LABELS: Record<TabType, string> = {
  dashboard: 'HOME',
  trends: 'TRENDS',
  budgets: 'BUDGET',
  insights: 'TIPS',
};

export const AnalyticsScreen: React.FC = () => {
  const { isDarkMode, theme } = useTheme();

  // Zustand Store integration
  const { 
    transactions, 
    loadTransactions, 
    budgets, 
    setCategoryBudget 
  } = useTrackerStore();

  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [trendRange, setTrendRange] = useState<TrendRange>('weekly');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Budget Modal States
  const [editingCategory, setEditingCategory] = useState<CategoryType | null>(null);
  const [budgetAmountInput, setBudgetAmountInput] = useState<string>('');

  const loadAnalyticsData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      await loadTransactions();
    } catch (err) {
      console.error('Failed to load transactions for analytics:', err);
      setError('Could not retrieve transaction history. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [loadTransactions]);

  useFocusEffect(
    useCallback(() => {
      loadAnalyticsData();
    }, [loadAnalyticsData])
  );

  // Memoized calculations for budgets
  const monthlyExpensesByCategory = useMemo(() => {
    const expenses = transactions.filter(t => {
      const d = new Date(t.date);
      const now = new Date();
      return t.type === 'expense' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });

    const map: Record<string, number> = {};
    expenses.forEach(t => {
      map[t.category] = (map[t.category] || 0) + t.amount;
    });
    return map;
  }, [transactions]);

  // Compute advanced analytics with active budgets passed
  const analytics = useMemo(() => {
    return computeAdvancedAnalytics(transactions, budgets);
  }, [transactions, budgets]);

  const hasRealTransactions = useMemo(() => {
    return transactions.some(t => !isFutureTransaction(t.date));
  }, [transactions]);

  const expenseCategories: CategoryType[] = ['Food', 'Travel', 'Shopping', 'Bills', 'Entertainment'];

  const handleOpenEditBudget = (cat: CategoryType) => {
    const currentLimit = budgets[cat] || 0;
    setEditingCategory(cat);
    setBudgetAmountInput(currentLimit > 0 ? String(currentLimit) : '');
  };

  const handleSaveBudget = async () => {
    if (editingCategory) {
      const amt = parseFloat(budgetAmountInput) || 0;
      await setCategoryBudget(editingCategory, amt);
      setEditingCategory(null);
      setBudgetAmountInput('');
    }
  };

  // Loading State utilizing beautiful skeleton panels
  if (isLoading) {
    return (
      <GradientBackground theme={theme} isDark={isDarkMode}>
        <View style={styles.container}>
          <View style={styles.headerRow}>
            <Text style={[styles.headerTitle, { color: theme.text }]}>
              FINANCIAL ANALYTICS
            </Text>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            <ChartSkeleton />
            <StatCardSkeleton />
          </ScrollView>
        </View>
      </GradientBackground>
    );
  }

  // Error State
  if (error) {
    return (
      <GradientBackground theme={theme} isDark={isDarkMode}>
        <View style={styles.container}>
          <View style={styles.headerRow}>
            <Text style={[styles.headerTitle, { color: theme.text }]}>
              FINANCIAL ANALYTICS
            </Text>
          </View>
          <View style={styles.errorContainer}>
            <CustomIcon name="alert-circle" color={theme.expense} size={48} />
            <Text style={[styles.errorTitle, { color: theme.text }]}>
              Analysis Failed
            </Text>
            <Text style={[styles.errorText, { color: theme.textMuted }]}>
              {error}
            </Text>
            <TouchableOpacity 
              activeOpacity={0.8}
              onPress={loadAnalyticsData} 
              style={[styles.retryButton, { backgroundColor: theme.primary }]}
              accessibilityLabel="Retry analysis"
              accessibilityRole="button"
            >
              <Text style={styles.retryButtonText}>RETRY ANALYSIS</Text>
            </TouchableOpacity>
          </View>
        </View>
      </GradientBackground>
    );
  }

  // Empty State utilizing beautiful illustrations
  if (!hasRealTransactions) {
    return (
      <GradientBackground theme={theme} isDark={isDarkMode}>
        <View style={styles.container}>
          <View style={styles.headerRow}>
            <Text style={[styles.headerTitle, { color: theme.text }]}>
              FINANCIAL ANALYTICS
            </Text>
          </View>
          <ScrollView 
            showsVerticalScrollIndicator={false} 
            contentContainerStyle={styles.scrollContent}
          >
            <EmptyState
              title="No Spending History"
              description="Analytics require recorded expenditures or earnings. Future planned logs are excluded from active distributions."
              iconName="chart"
            />
          </ScrollView>
        </View>
      </GradientBackground>
    );
  }

  const { 
    monthlyData, 
    breakdown, 
    metrics, 
    weeklyData, 
    yearlyData, 
    health, 
    anomalies, 
    insights 
  } = analytics;

  // Number of transactions in the last 30 days
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recentLogsCount = transactions.filter(t => new Date(t.date) >= thirtyDaysAgo).length;

  return (
    <GradientBackground theme={theme} isDark={isDarkMode}>
      <View style={styles.container}>
        
        {/* Navigation Header */}
        <MotiView
          from={{ opacity: 0, translateY: -15 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'spring', damping: 15 }}
          style={styles.headerRow}
        >
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            FINANCIAL ANALYTICS
          </Text>
        </MotiView>

        {/* Premium Segmented Navigation Tabs (4 Options) */}
        <View style={[styles.tabBarContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          {(['dashboard', 'trends', 'budgets', 'insights'] as TabType[]).map((tab) => {
            const isActive = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                activeOpacity={0.9}
                onPress={() => setActiveTab(tab)}
                style={[
                  styles.tabButton,
                  isActive && { backgroundColor: theme.card, borderColor: theme.border }
                ]}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
              >
                <Text style={[
                  styles.tabButtonText, 
                  { color: isActive ? theme.primary : theme.textMuted }
                ]}>
                  {TAB_LABELS[tab]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          
          <AnimatePresence>
            
            {/* 1. DASHBOARD TAB VIEW */}
            {activeTab === 'dashboard' && (
              <MotiView
                key="dashboard-view"
                from={{ opacity: 0, translateY: 15 }}
                animate={{ opacity: 1, translateY: 0 }}
                exit={{ opacity: 0, translateY: -15 }}
                transition={{ type: 'timing', duration: 250 }}
              >
                {/* Composite Health Score Gauge */}
                <HealthGauge 
                  data={health} 
                  theme={theme} 
                  loggingCount={recentLogsCount}
                />

                {/* Circular Category Doughnut Chart */}
                <DoughnutChart 
                  data={breakdown} 
                  theme={theme} 
                />

                {/* Category Breakdown Table */}
                <View style={styles.breakdownContainer}>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>
                    DEBIT BREAKDOWN BY SECTOR
                  </Text>
                  
                  {breakdown.map((item, idx) => (
                    <MotiView
                      key={item.category}
                      from={{ opacity: 0, translateY: 10 }}
                      animate={{ opacity: 1, translateY: 0 }}
                      transition={{ type: 'timing', duration: 300, delay: Math.min(idx * 50, 250) }}
                    >
                      <BreakdownRow 
                        item={item} 
                        theme={theme} 
                      />
                    </MotiView>
                  ))}
                </View>
              </MotiView>
            )}

            {/* 2. TRENDS TAB VIEW */}
            {activeTab === 'trends' && (
              <MotiView
                key="trends-view"
                from={{ opacity: 0, translateY: 15 }}
                animate={{ opacity: 1, translateY: 0 }}
                exit={{ opacity: 0, translateY: -15 }}
                transition={{ type: 'timing', duration: 250 }}
              >
                {/* 5-Month Credits vs Debits Grouped Bar Chart */}
                <CustomChart data={monthlyData} theme={theme} />

                {/* Range Segment Controller */}
                <View style={styles.rangeSelectorContainer}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setTrendRange('weekly')}
                    style={[
                      styles.rangeButton,
                      { borderColor: theme.border },
                      trendRange === 'weekly' && { backgroundColor: theme.primary + '15', borderColor: theme.primary }
                    ]}
                  >
                    <Text style={[
                      styles.rangeButtonText,
                      { color: trendRange === 'weekly' ? theme.primary : theme.textMuted }
                    ]}>
                      WEEKLY TRENDS
                    </Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setTrendRange('yearly')}
                    style={[
                      styles.rangeButton,
                      { borderColor: theme.border },
                      trendRange === 'yearly' && { backgroundColor: theme.primary + '15', borderColor: theme.primary }
                    ]}
                  >
                    <Text style={[
                      styles.rangeButtonText,
                      { color: trendRange === 'yearly' ? theme.primary : theme.textMuted }
                    ]}>
                      YEARLY FLOW
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Dynamic SVG Trend Line Chart */}
                <TrendLineChart
                  weeklyData={trendRange === 'weekly' ? weeklyData : undefined}
                  yearlyData={trendRange === 'yearly' ? yearlyData : undefined}
                  theme={theme}
                />

                {/* Basic Metrics Panels */}
                <View style={styles.rowCards}>
                  <View style={[styles.statPanel, { backgroundColor: theme.card, borderColor: theme.border }, theme.cardShadow]}>
                    <View style={[styles.iconBg, { backgroundColor: theme.expenseLight }]}>
                      <CustomIcon name="file-document" color={theme.expense} size={16} />
                    </View>
                    <View style={styles.statDetails}>
                      <Text style={[styles.statLabel, { color: theme.textMuted }]}>PEAK DEBIT</Text>
                      <Text style={[styles.statValue, { color: theme.text }]} numberOfLines={1}>
                        {formatRupee(metrics.highestExpense)}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.statPanel, { backgroundColor: theme.card, borderColor: theme.border }, theme.cardShadow]}>
                    <View style={[styles.iconBg, { backgroundColor: theme.primary + '15' }]}>
                      <CustomIcon name="cash" color={theme.primary} size={16} />
                    </View>
                    <View style={styles.statDetails}>
                      <Text style={[styles.statLabel, { color: theme.textMuted }]}>AVERAGE DEBIT</Text>
                      <Text style={[styles.statValue, { color: theme.text }]} numberOfLines={1}>
                        {formatRupee(metrics.averageExpense)}
                      </Text>
                    </View>
                  </View>
                </View>
              </MotiView>
            )}

            {/* 3. BUDGETS TAB VIEW */}
            {activeTab === 'budgets' && (
              <MotiView
                key="budgets-view"
                from={{ opacity: 0, translateY: 15 }}
                animate={{ opacity: 1, translateY: 0 }}
                exit={{ opacity: 0, translateY: -15 }}
                transition={{ type: 'timing', duration: 250 }}
                style={styles.budgetsContainer}
              >
                <Text style={[styles.sectionTitle, { color: theme.text, paddingHorizontal: spacing.lg }]}>
                  MONTHLY TARGET BUDGETS
                </Text>

                <View style={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}>
                  {expenseCategories.map((cat, idx) => {
                    const limit = budgets[cat] || 0;
                    const spent = monthlyExpensesByCategory[cat] || 0;

                    return (
                      <MotiView
                        key={cat}
                        from={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ type: 'spring', damping: 15, delay: idx * 60 }}
                      >
                        <BudgetProgressCard
                          category={cat}
                          spent={spent}
                          limit={limit}
                          theme={theme}
                          onEditPress={() => handleOpenEditBudget(cat)}
                        />
                      </MotiView>
                    );
                  })}
                </View>
              </MotiView>
            )}

            {/* 4. INSIGHTS TAB VIEW */}
            {activeTab === 'insights' && (
              <MotiView
                key="insights-view"
                from={{ opacity: 0, translateY: 15 }}
                animate={{ opacity: 1, translateY: 0 }}
                exit={{ opacity: 0, translateY: -15 }}
                transition={{ type: 'timing', duration: 250 }}
                style={styles.insightsContainer}
              >
                {/* Anomalies Subtitle */}
                {anomalies.length > 0 && (
                  <View style={styles.insightsSection}>
                    <Text style={[styles.insightsHeading, { color: theme.text }]}>EXPENSE ANOMALIES</Text>
                    {anomalies.map((anomaly, idx) => (
                      <MotiView
                        key={anomaly.id}
                        from={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ type: 'spring', damping: 15, delay: idx * 50 }}
                        style={[styles.anomalyCard, { backgroundColor: theme.card, borderColor: theme.expense + '40' }]}
                      >
                        <View style={[styles.anomalyIconBg, { backgroundColor: theme.expenseLight }]}>
                          <CustomIcon name="alert-circle" color={theme.expense} size={22} />
                        </View>
                        <View style={styles.anomalyDetails}>
                          <Text style={[styles.anomalyTitle, { color: theme.text }]}>
                            High spend under {anomaly.category}
                          </Text>
                          <Text style={[styles.anomalyText, { color: theme.textMuted }]}>
                            "{anomaly.note}" of {formatRupee(anomaly.amount)} is {anomaly.deviationPercent}% higher than average.
                          </Text>
                        </View>
                      </MotiView>
                    ))}
                  </View>
                )}

                {/* Personalized Financial Tips */}
                <View style={styles.insightsSection}>
                  <Text style={[styles.insightsHeading, { color: theme.text }]}>PERSONALIZED FINANCIAL TIPS</Text>
                  
                  {insights.map((insight, idx) => {
                    let cardBg = theme.card;
                    let border = theme.border;
                    let iconColor = theme.primary;
                    let iconName: import('../components/CustomIcon').IconType = 'info';

                    if (insight.type === 'warning') {
                      border = theme.expense + '40';
                      iconColor = theme.expense;
                      iconName = 'alert-circle';
                    } else if (insight.type === 'success') {
                      border = theme.income + '40';
                      iconColor = theme.income;
                      iconName = 'check';
                    } else if (insight.type === 'info') {
                      border = theme.secondary + '40';
                      iconColor = theme.secondary;
                      iconName = 'info';
                    }

                    return (
                      <MotiView
                        key={insight.id}
                        from={{ opacity: 0, translateY: 10 }}
                        animate={{ opacity: 1, translateY: 0 }}
                        transition={{ type: 'timing', duration: 300, delay: idx * 60 }}
                        style={[styles.insightCard, { backgroundColor: cardBg, borderColor: border }, theme.cardShadow]}
                      >
                        <View style={[styles.insightIconWrapper, { backgroundColor: iconColor + '10' }]}>
                          <CustomIcon name={iconName} color={iconColor} size={20} />
                        </View>
                        <View style={styles.insightTextWrapper}>
                          <Text style={[styles.insightTitle, { color: theme.text }]}>
                            {insight.title}
                          </Text>
                          <Text style={[styles.insightDescription, { color: theme.textMuted }]}>
                            {insight.description}
                          </Text>
                        </View>
                      </MotiView>
                    );
                  })}
                </View>
              </MotiView>
            )}

          </AnimatePresence>

          <View style={styles.bottomSpacer} />

        </ScrollView>

        {/* Glassmorphic Edit Budget Modal */}
        <Modal
          animationType="fade"
          transparent={true}
          visible={editingCategory !== null}
          onRequestClose={() => setEditingCategory(null)}
        >
          <View style={styles.modalBackdrop}>
            <MotiView
              from={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', damping: 18 }}
              style={[styles.modalCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                SET BUDGET TARGET
              </Text>
              
              <Text style={[styles.modalSubtitle, { color: theme.textMuted }]}>
                Configure target limit for category: {editingCategory?.toUpperCase()}
              </Text>

              <View style={[styles.inputContainer, { borderColor: theme.border, backgroundColor: theme.card }]}>
                <Text style={[styles.rupeePrefix, { color: theme.text }]}>₹</Text>
                <TextInput
                  style={[styles.modalInput, { color: theme.text }]}
                  placeholder="0.00"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="numeric"
                  value={budgetAmountInput}
                  onChangeText={setBudgetAmountInput}
                  autoFocus={true}
                  accessibilityLabel="Budget amount"
                />
              </View>

              <View style={styles.modalButtons}>
                <TouchableOpacity 
                  activeOpacity={0.8}
                  onPress={() => setEditingCategory(null)}
                  style={[styles.modalButton, { borderColor: theme.border, borderWidth: 1 }]}
                  accessibilityRole="button"
                >
                  <Text style={[styles.cancelText, { color: theme.textMuted }]}>CANCEL</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  activeOpacity={0.8}
                  onPress={handleSaveBudget}
                  style={[styles.modalButton, { backgroundColor: theme.primary }]}
                  accessibilityRole="button"
                >
                  <Text style={styles.saveText}>SAVE TARGET</Text>
                </TouchableOpacity>
              </View>
            </MotiView>
          </View>
        </Modal>

      </View>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerRow: {
    paddingHorizontal: spacing.lg,
    paddingTop: Platform.OS === 'ios' ? spacing.sm : spacing.md + 10,
    paddingBottom: spacing.sm,
  },
  headerTitle: {
    fontSize: fontSizes.lg,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  tabBarContainer: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    padding: 4,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tabButtonText: {
    fontSize: fontSizes.xs - 3,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  scrollContent: {
    paddingBottom: spacing.xl,
  },
  rangeSelectorContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginVertical: spacing.xs,
    paddingHorizontal: spacing.lg,
  },
  rangeButton: {
    flex: 1,
    paddingVertical: spacing.xs + 2,
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  rangeButtonText: {
    fontSize: fontSizes.xs - 3,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  rowCards: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginVertical: spacing.sm,
    gap: spacing.sm,
  },
  statPanel: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    padding: spacing.md,
  },
  iconBg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statDetails: {
    marginLeft: spacing.sm,
    flex: 1,
  },
  statLabel: {
    fontSize: fontSizes.xs - 3,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  statValue: {
    fontSize: fontSizes.sm + 1,
    fontWeight: '800',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  breakdownContainer: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  sectionTitle: {
    fontSize: fontSizes.xs - 1,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  budgetsContainer: {
    gap: spacing.xs,
  },
  insightsContainer: {
    paddingHorizontal: spacing.lg,
  },
  insightsSection: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  insightsHeading: {
    fontSize: fontSizes.xs - 1,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: spacing.xs,
  },
  anomalyCard: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 20,
    padding: spacing.md,
    alignItems: 'center',
  },
  anomalyIconBg: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  anomalyDetails: {
    flex: 1,
    marginLeft: spacing.md,
  },
  anomalyTitle: {
    fontSize: fontSizes.xs,
    fontWeight: '800',
  },
  anomalyText: {
    fontSize: fontSizes.xs - 2,
    fontWeight: '600',
    marginTop: 2,
    lineHeight: 14,
  },
  insightCard: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 20,
    padding: spacing.md,
    alignItems: 'flex-start',
  },
  insightIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  insightTextWrapper: {
    flex: 1,
    marginLeft: spacing.md,
  },
  insightTitle: {
    fontSize: fontSizes.xs,
    fontWeight: '800',
  },
  insightDescription: {
    fontSize: fontSizes.xs - 2,
    fontWeight: '600',
    marginTop: 3,
    lineHeight: 15,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  errorTitle: {
    marginTop: spacing.md,
    fontSize: fontSizes.md,
    fontWeight: '900',
  },
  errorText: {
    marginTop: spacing.sm,
    fontSize: fontSizes.xs,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: spacing.md,
  },
  retryButton: {
    marginTop: spacing.lg,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.lg,
    borderRadius: 14,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: fontSizes.xs - 1,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  bottomSpacer: {
    height: 60,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    borderRadius: 24,
    borderWidth: 1,
    padding: spacing.lg,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: fontSizes.md - 1,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  modalSubtitle: {
    fontSize: fontSizes.xs - 1,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 18,
    height: 58,
    paddingHorizontal: spacing.md,
    width: '100%',
    marginBottom: spacing.xl,
  },
  rupeePrefix: {
    fontSize: fontSizes.lg,
    fontWeight: '900',
    marginRight: spacing.xs,
  },
  modalInput: {
    flex: 1,
    height: '100%',
    fontSize: fontSizes.lg,
    fontWeight: '800',
    padding: 0,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
  },
  modalButton: {
    flex: 1,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: fontSizes.xs - 1,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: fontSizes.xs - 1,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});

export default AnalyticsScreen;
