// src/screens/HomeScreen.tsx
/* eslint-disable react-native/no-inline-styles */

import React, { useState, useCallback, useMemo } from 'react';
import {
    StyleSheet,
    Text,
    View,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Platform
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MotiView, AnimatePresence } from 'moti';

import { RootStackParamList } from '../navigation/AppNavigator';
import { useTrackerStore } from '../store/trackerStore';
import { CategoryType, CATEGORIES } from '../services/storage';
import { spacing, fontSizes } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import GradientBackground from '../components/GradientBackground';
import StatCard, { formatRupee } from '../components/StatCard';
import TransactionItem from '../components/TransactionItem';
import FloatingAddButton from '../components/FloatingAddButton';
import FilterSheet, { FilterState } from '../components/FilterSheet';
import { CustomIcon } from '../components/CustomIcon';
import { isFutureTransaction } from '../utils/dateUtils';
import { StatCardSkeleton, TransactionItemSkeleton } from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';

type NavigationProp = StackNavigationProp<RootStackParamList, 'MainTabs'>;

export const HomeScreen: React.FC = () => {
    const navigation = useNavigation<NavigationProp>();
    const { isDarkMode, theme } = useTheme();

    // Zustand Store integrations
    const {
        transactions,
        summary,
        user,
        budgets,
        loadTransactions,
        deleteTransaction,
        fetchAndUpdateUserProfile,
    } = useTrackerStore();

    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    // Dynamic greeting based on time of day
    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'GOOD MORNING,';
        if (hour < 17) return 'GOOD AFTERNOON,';
        return 'GOOD EVENING,';
    };
    
    // Advanced Filters State
    const [isFilterSheetVisible, setIsFilterSheetVisible] = useState(false);
    const [filters, setFilters] = useState<FilterState>({
        categories: [],
        dateRange: 'all',
        minAmount: '',
        maxAmount: '',
        sortBy: 'newest',
    });

    // Synchronized initial data loader
    const loadHomeData = useCallback(async () => {
        try {
            setIsLoading(true);
            await loadTransactions();
        } catch (e) {
            console.warn('Failed to load home screen data:', e);
        } finally {
            setIsLoading(false);
        }
    }, [loadTransactions]);

    const userUid = user?.uid;

    useFocusEffect(
        useCallback(() => {
            loadHomeData();
            if (userUid) {
                fetchAndUpdateUserProfile(userUid);
            }
            // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [loadHomeData, fetchAndUpdateUserProfile, userUid])
    );

    const handleDeleteTx = async (id: string) => {
        await deleteTransaction(id);
    };

    const handleEditTx = (transaction: any) => {
        navigation.navigate('AddTransaction', { transaction });
    };

    // Calculate active budget warning alerts (Phase 2)
    const budgetAlerts = useMemo(() => {
        const alerts: { category: CategoryType; limit: number; spent: number; remaining: number; status: 'warning' | 'critical' }[] = [];
        
        // Calculate current month's expenses per category
        const expenses = transactions.filter(t => {
            const d = new Date(t.date);
            const now = new Date();
            return t.type === 'expense' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        });

        const spentMap: Record<string, number> = {};
        expenses.forEach(t => {
            spentMap[t.category] = (spentMap[t.category] || 0) + t.amount;
        });

        const categories: CategoryType[] = ['Food', 'Travel', 'Shopping', 'Bills', 'Entertainment'];
        categories.forEach(cat => {
            const limit = budgets[cat] || 0;
            if (limit > 0) {
                const spent = spentMap[cat] || 0;
                const ratio = spent / limit;
                if (ratio >= 1.0) {
                    alerts.push({
                        category: cat,
                        limit,
                        spent,
                        remaining: limit - spent,
                        status: 'critical',
                    });
                } else if (ratio >= 0.8) {
                    alerts.push({
                        category: cat,
                        limit,
                        spent,
                        remaining: limit - spent,
                        status: 'warning',
                    });
                }
            }
        });
        return alerts;
    }, [transactions, budgets]);

    // Calculate today's total spending
    const todaySpend = useMemo(() => {
        const today = new Date();
        return transactions
            .filter(t => {
                const d = new Date(t.date);
                return t.type === 'expense' &&
                    d.getDate() === today.getDate() &&
                    d.getMonth() === today.getMonth() &&
                    d.getFullYear() === today.getFullYear();
            })
            .reduce((sum, t) => sum + t.amount, 0);
    }, [transactions]);

    // Apply advanced filters & search to transactions
    const { realTxs, upcomingTxs } = useMemo(() => {
        const filtered = transactions.filter(t => {
            // 1. Search notes or category
            const matchesSearch = t.note.toLowerCase().includes(searchQuery.toLowerCase()) ||
                t.category.toLowerCase().includes(searchQuery.toLowerCase());
            if (!matchesSearch) return false;

            // 2. Multi-category filter
            if (filters.categories.length > 0 && !filters.categories.includes(t.category)) {
                return false;
            }

            // 3. Amount range filter
            const amt = t.amount;
            if (filters.minAmount !== '' && amt < parseFloat(filters.minAmount)) return false;
            if (filters.maxAmount !== '' && amt > parseFloat(filters.maxAmount)) return false;

            // 4. Date range filter
            const tDate = new Date(t.date);
            const now = new Date();
            if (filters.dateRange === 'week') {
                const sevenDaysAgo = new Date();
                sevenDaysAgo.setDate(now.getDate() - 7);
                if (tDate < sevenDaysAgo) return false;
            } else if (filters.dateRange === 'month') {
                if (tDate.getMonth() !== now.getMonth() || tDate.getFullYear() !== now.getFullYear()) return false;
            } else if (filters.dateRange === '30days') {
                const thirtyDaysAgo = new Date();
                thirtyDaysAgo.setDate(now.getDate() - 30);
                if (tDate < thirtyDaysAgo) return false;
            }

            return true;
        });

        // 5. Sorting
        filtered.sort((a, b) => {
            if (filters.sortBy === 'newest') {
                return new Date(b.date).getTime() - new Date(a.date).getTime();
            } else if (filters.sortBy === 'oldest') {
                return new Date(a.date).getTime() - new Date(b.date).getTime();
            } else if (filters.sortBy === 'highest') {
                return b.amount - a.amount;
            } else {
                return a.amount - b.amount;
            }
        });

        const real: typeof transactions = [];
        const upcoming: typeof transactions = [];

        filtered.forEach(t => {
            if (isFutureTransaction(t.date)) {
                upcoming.push(t);
            } else {
                real.push(t);
            }
        });

        return { realTxs: real, upcomingTxs: upcoming };
    }, [transactions, searchQuery, filters]);

    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (filters.categories.length > 0) count += filters.categories.length;
        if (filters.dateRange !== 'all') count++;
        if (filters.minAmount !== '') count++;
        if (filters.maxAmount !== '') count++;
        if (filters.sortBy !== 'newest') count++;
        return count;
    }, [filters]);

    const handleClearAllFilters = () => {
        setFilters({
            categories: [],
            dateRange: 'all',
            minAmount: '',
            maxAmount: '',
            sortBy: 'newest',
        });
        setSearchQuery('');
    };

    return (
        <GradientBackground theme={theme} isDark={isDarkMode}>
            <View style={styles.container}>

                {/* Top Header Row */}
                <MotiView
                    from={{ opacity: 0, translateY: -15 }}
                    animate={{ opacity: 1, translateY: 0 }}
                    transition={{ type: 'spring', damping: 15 }}
                    style={styles.headerRow}
                >
                    <View>
                        <Text style={[styles.welcomeGreeting, { color: theme.textMuted }]}>{getGreeting()}</Text>
                        <Text style={[styles.userName, { color: theme.text }]} numberOfLines={1}>
                            {user?.displayName || 'Fintech Explorer'}
                        </Text>
                    </View>
                    <TouchableOpacity
                        onPress={() => navigation.navigate('AddTransaction')}
                        style={[styles.quickAddHeader, { borderColor: theme.border, backgroundColor: theme.surface }]}
                        accessibilityLabel="Quick add transaction"
                        accessibilityRole="button"
                    >
                        <CustomIcon name="plus" color={theme.primary} size={18} />
                        <Text style={[styles.quickAddLabel, { color: theme.text }]}>QUICK ADD</Text>
                    </TouchableOpacity>
                </MotiView>

                {/* Dashboard content */}
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContent}
                >
                    {isLoading ? (
                        <StatCardSkeleton />
                    ) : (
                        <MotiView
                            from={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ type: 'spring', damping: 20 }}
                        >
                            <View style={styles.cardContainer}>
                                <StatCard type="balance" amount={summary.balance} theme={theme} />
                            </View>

                            <View style={styles.rowCards}>
                                <StatCard type="income" amount={summary.income} theme={theme} />
                                <StatCard type="expense" amount={summary.expense} theme={theme} />
                            </View>
                        </MotiView>
                    )}

                    {/* Today's Spend Quick Stat */}
                    {!isLoading && (
                        <View style={styles.todaySpendRow}>
                            <View style={[styles.todaySpendChip, { backgroundColor: theme.expense + '10', borderColor: theme.expense + '25' }]}>
                                <CustomIcon name="cash" color={theme.expense} size={14} />
                                <Text style={[styles.todaySpendLabel, { color: theme.textMuted }]}>TODAY'S SPEND</Text>
                                <Text style={[styles.todaySpendAmount, { color: theme.expense }]}>{formatRupee(todaySpend)}</Text>
                            </View>
                        </View>
                    )}

                    {/* Active Budget Alerts Section */}
                    {!isLoading && budgetAlerts.length > 0 && (
                        <View style={styles.alertsSection}>
                            <AnimatePresence>
                                {budgetAlerts.map((alert, idx) => {
                                    const isCritical = alert.status === 'critical';
                                    const color = isCritical ? theme.expense : '#FF9F43';
                                    const catMeta = CATEGORIES[alert.category];

                                    return (
                                        <MotiView
                                            key={alert.category}
                                            from={{ opacity: 0, height: 0, scale: 0.95 }}
                                            animate={{ opacity: 1, height: 64, scale: 1 }}
                                            exit={{ opacity: 0, height: 0, scale: 0.95 }}
                                            transition={{ type: 'spring', damping: 15, delay: idx * 60 }}
                                            style={[
                                                styles.alertCard, 
                                                { 
                                                    backgroundColor: theme.card, 
                                                    borderColor: color + '40',
                                                }
                                            ]}
                                        >
                                            <View style={[styles.alertIconBg, { backgroundColor: color + '15' }]}>
                                                <CustomIcon name="alert-circle" color={color} size={18} />
                                            </View>
                                            <View style={styles.alertTextDetails}>
                                                <Text style={[styles.alertTitle, { color: theme.text }]}>
                                                    {isCritical ? 'BUDGET EXCEEDED' : 'BUDGET TARGET ALERT'}
                                                </Text>
                                                <Text style={[styles.alertDescription, { color: theme.textMuted }]}>
                                                    {isCritical 
                                                        ? `You have exceeded your ${catMeta?.name || alert.category} budget by ${formatRupee(Math.abs(alert.remaining))}`
                                                        : `You've used ${Math.round((alert.spent / alert.limit) * 100)}% of your ${catMeta?.name || alert.category} limit`
                                                    }
                                                </Text>
                                            </View>
                                        </MotiView>
                                    );
                                })}
                            </AnimatePresence>
                        </View>
                    )}

                    {/* Search & Advanced Filter Console */}
                    <MotiView
                        from={{ opacity: 0, translateY: 10 }}
                        animate={{ opacity: 1, translateY: 0 }}
                        transition={{ type: 'timing', duration: 400, delay: 100 }}
                        style={styles.searchFilterContainer}
                    >
                        <View style={[styles.searchBox, { borderColor: theme.border, backgroundColor: theme.surface }]}>
                            <CustomIcon name="search" color={theme.textMuted} size={18} />
                            <TextInput
                                style={[styles.searchInput, { color: theme.text }]}
                                placeholder="Search note details or categories..."
                                placeholderTextColor={theme.textMuted}
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                                accessibilityLabel="Search transactions"
                            />
                            {searchQuery ? (
                                <TouchableOpacity onPress={() => setSearchQuery('')}>
                                    <Text style={[styles.clearText, { color: theme.primary, fontSize: fontSizes.xs }]}>CLEAR</Text>
                                </TouchableOpacity>
                            ) : null}
                        </View>
                        
                        <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => setIsFilterSheetVisible(true)}
                            style={[
                                styles.filterTriggerButton, 
                                { 
                                    backgroundColor: theme.surface, 
                                    borderColor: activeFilterCount > 0 ? theme.primary : theme.border 
                                }
                            ]}
                            accessibilityLabel="Open filters"
                            accessibilityRole="button"
                        >
                            <CustomIcon name="filter" color={activeFilterCount > 0 ? theme.primary : theme.textMuted} size={18} />
                            {activeFilterCount > 0 && (
                                <View style={[styles.filterBadgeCount, { backgroundColor: theme.primary }]}>
                                    <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
                                </View>
                            )}
                        </TouchableOpacity>
                    </MotiView>

                    {/* Active Filter Summary Badges */}
                    {activeFilterCount > 0 && (
                        <View style={styles.filterSummaryBar}>
                            <Text style={[styles.filterSummaryTitle, { color: theme.textMuted }]}>
                                ACTIVE FILTERS ({activeFilterCount})
                            </Text>
                            <TouchableOpacity onPress={handleClearAllFilters}>
                                <Text style={[styles.clearAllFiltersText, { color: theme.primary }]}>CLEAR ALL</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* Recent ledger transactions */}
                    <View style={styles.transactionHeaderRow}>
                        <Text style={[styles.transactionTitle, { color: theme.text }]}>RECENT LEDGER LOGS</Text>
                        <Text style={[styles.transactionCount, { color: theme.textMuted }]}>
                            {realTxs.length} items found
                        </Text>
                    </View>

                    {isLoading ? (
                        <View style={{ gap: spacing.sm }}>
                            <TransactionItemSkeleton />
                            <TransactionItemSkeleton />
                            <TransactionItemSkeleton />
                        </View>
                    ) : realTxs.length === 0 ? (
                        <EmptyState
                            title="No transactions recorded"
                            description={
                                searchQuery || activeFilterCount > 0
                                    ? "No transactions matched your current search filters. Try clearing your filters."
                                    : "Start recording your earnings or expenditures to build your financial dashboard."
                            }
                            iconName="ledger"
                            actionLabel={searchQuery || activeFilterCount > 0 ? "Clear filters" : "Add transaction"}
                            onActionPress={() => {
                                if (searchQuery || activeFilterCount > 0) {
                                    handleClearAllFilters();
                                } else {
                                    navigation.navigate('AddTransaction');
                                }
                            }}
                        />
                    ) : (
                        realTxs.map((t, idx) => (
                            <MotiView
                                key={t.id}
                                from={{ opacity: 0, translateY: 15 }}
                                animate={{ opacity: 1, translateY: 0 }}
                                transition={{ type: 'timing', duration: 350, delay: Math.min(idx * 60, 300) }}
                            >
                                <TransactionItem
                                    transaction={t}
                                    theme={theme}
                                    onEdit={() => handleEditTx(t)}
                                    onDelete={() => handleDeleteTx(t.id)}
                                />
                            </MotiView>
                        ))
                    )}

                    {/* Upcoming planned transactions */}
                    {!isLoading && upcomingTxs.length > 0 && (
                        <>
                            <View style={[styles.transactionHeaderRow, { marginTop: spacing.xl }]}>
                                <Text style={[styles.transactionTitle, { color: theme.primary }]}>UPCOMING & PLANNED LOGS</Text>
                                <Text style={[styles.transactionCount, { color: theme.textMuted }]}>
                                    {upcomingTxs.length} items planned
                                </Text>
                            </View>

                            {upcomingTxs.map((t, idx) => (
                                <MotiView
                                    key={t.id}
                                    from={{ opacity: 0, translateY: 15 }}
                                    animate={{ opacity: 1, translateY: 0 }}
                                    transition={{ type: 'timing', duration: 350, delay: Math.min(idx * 60, 300) }}
                                >
                                    <TransactionItem
                                        transaction={t}
                                        theme={theme}
                                        onEdit={() => handleEditTx(t)}
                                        onDelete={() => handleDeleteTx(t.id)}
                                        isUpcoming={true}
                                    />
                                </MotiView>
                            ))}
                        </>
                    )}

                    <View style={styles.bottomSpacer} />
                </ScrollView>

                <FloatingAddButton
                    theme={theme}
                    onPress={() => navigation.navigate('AddTransaction')}
                />

                {/* Advanced Filtering Bottom Sheet */}
                <FilterSheet
                    visible={isFilterSheetVisible}
                    onClose={() => setIsFilterSheetVisible(false)}
                    filters={filters}
                    onApply={(newFilters) => setFilters(newFilters)}
                    theme={theme}
                />

            </View>
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        paddingTop: Platform.OS === 'ios' ? spacing.sm : spacing.md + 10,
        paddingBottom: spacing.sm,
    },
    welcomeGreeting: {
        fontSize: fontSizes.xs - 3,
        fontWeight: '800',
        letterSpacing: 2,
    },
    userName: {
        fontSize: fontSizes.lg + 2,
        fontWeight: '900',
        marginTop: 2,
    },
    quickAddHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.sm + 2,
        paddingVertical: spacing.xs + 2,
        borderRadius: 14,
        borderWidth: 1,
    },
    quickAddLabel: {
        fontSize: fontSizes.xs - 2,
        fontWeight: '800',
        marginLeft: 4,
        letterSpacing: 0.5,
    },
    scrollContent: {
        paddingBottom: spacing.xl,
    },
    cardContainer: {
        alignItems: 'center',
        marginVertical: spacing.xs,
    },
    rowCards: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        marginVertical: spacing.xs,
    },
    searchFilterContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.lg,
        marginTop: spacing.md,
    },
    searchBox: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 18,
        paddingHorizontal: spacing.md,
        height: 52,
    },
    searchInput: {
        flex: 1,
        height: '100%',
        marginLeft: spacing.sm,
        fontSize: fontSizes.sm,
        fontWeight: '600',
    },
    filterTriggerButton: {
        width: 52,
        height: 52,
        borderRadius: 18,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    filterBadgeCount: {
        position: 'absolute',
        top: -4,
        right: -4,
        width: 18,
        height: 18,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
    },
    filterBadgeText: {
        color: '#FFFFFF',
        fontSize: fontSizes.xs - 4,
        fontWeight: '900',
    },
    filterSummaryBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        marginTop: spacing.sm,
    },
    filterSummaryTitle: {
        fontSize: fontSizes.xs - 4,
        fontWeight: '800',
        letterSpacing: 1.0,
    },
    clearAllFiltersText: {
        fontSize: fontSizes.xs - 2,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    transactionHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        marginTop: spacing.lg,
        marginBottom: spacing.sm,
    },
    transactionTitle: {
        fontSize: fontSizes.xs - 1,
        fontWeight: '800',
        letterSpacing: 1.2,
    },
    transactionCount: {
        fontSize: fontSizes.xs - 1,
        fontWeight: '700',
    },
    clearText: {
        fontWeight: '800',
    },
    bottomSpacer: {
        height: 100,
    },
    todaySpendRow: {
        paddingHorizontal: spacing.lg,
        marginTop: spacing.xs,
        alignItems: 'flex-start',
    },
    todaySpendChip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs + 2,
        borderRadius: 14,
        borderWidth: 1,
        gap: spacing.sm,
    },
    todaySpendLabel: {
        fontSize: fontSizes.xs - 3,
        fontWeight: '800',
        letterSpacing: 1,
    },
    todaySpendAmount: {
        fontSize: fontSizes.sm,
        fontWeight: '900',
        fontVariant: ['tabular-nums'],
    },
    alertsSection: {
        paddingHorizontal: spacing.lg,
        marginTop: spacing.xs,
        gap: spacing.sm,
    },
    alertCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 18,
        borderWidth: 1.5,
        paddingHorizontal: spacing.md,
    },
    alertIconBg: {
        width: 32,
        height: 32,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.md,
    },
    alertTextDetails: {
        flex: 1,
    },
    alertTitle: {
        fontSize: fontSizes.xs - 3,
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    alertDescription: {
        fontSize: fontSizes.xs - 2,
        fontWeight: '700',
        marginTop: 1,
    },
});

export default HomeScreen;
