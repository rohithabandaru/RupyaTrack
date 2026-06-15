// src/utils/analyticsEngine.ts

import { Transaction, CategoryType } from '../services/storage';
import { 
  WeeklyTrendPoint, 
  YearlyTrendPoint, 
  HealthScoreData, 
  AnomalyItem, 
  InsightItem,
  AdvancedAnalyticsData 
} from '../types/analyticsTypes';
import { getRealTransactions, computeMonthlyStats, computeCategoryBreakdown, computeExpenseMetrics } from './analyticsUtils';
import { enrichWithTimestamp } from './analyticsHelpers';

/**
 * Computes a rolling 7-day expense trend ending at referenceDate (chronological order)
 */
export const computeWeeklyTrend = (
  transactions: Transaction[],
  referenceDate: Date = new Date()
): WeeklyTrendPoint[] => {
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const result: WeeklyTrendPoint[] = [];

  const enriched = transactions.map(enrichWithTimestamp);
  const expenses = enriched.filter(t => t.type === 'expense');

  for (let i = 6; i >= 0; i--) {
    const targetDate = new Date(referenceDate);
    targetDate.setDate(referenceDate.getDate() - i);
    
    const dayLabel = daysOfWeek[targetDate.getDay()];
    const dateStr = targetDate.toISOString().split('T')[0];

    // Sum expenses on this exact calendar day (local timezone comparison)
    const amount = expenses.reduce((sum, t) => {
      const tDate = new Date(t.date);
      const isSameDay = 
        tDate.getFullYear() === targetDate.getFullYear() &&
        tDate.getMonth() === targetDate.getMonth() &&
        tDate.getDate() === targetDate.getDate();
      return isSameDay ? sum + t.amount : sum;
    }, 0);

    result.push({
      day: dayLabel,
      amount,
      dateStr,
    });
  }

  return result;
};

/**
 * Computes rolling 12-month summary for yearly trend ending at referenceDate
 */
export const computeYearlyTrend = (
  transactions: Transaction[],
  referenceDate: Date = new Date()
): YearlyTrendPoint[] => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const result: YearlyTrendPoint[] = [];

  const endMonth = referenceDate.getMonth();
  const endYear = referenceDate.getFullYear();

  for (let i = 11; i >= 0; i--) {
    let targetMonth = endMonth - i;
    let targetYear = endYear;
    while (targetMonth < 0) {
      targetMonth += 12;
      targetYear -= 1;
    }

    const monthLabel = months[targetMonth];

    let income = 0;
    let expense = 0;

    transactions.forEach(t => {
      const date = new Date(t.date);
      if (!isNaN(date.getTime())) {
        const tMonth = date.getMonth();
        const tYear = date.getFullYear();
        if (tYear === targetYear && tMonth === targetMonth) {
          if (t.type === 'income') {
            income += t.amount;
          } else {
            expense += t.amount;
          }
        }
      }
    });

    result.push({
      month: `${monthLabel} '${String(targetYear).substring(2)}`,
      income,
      expense,
    });
  }

  return result;
};

/**
 * Helper to compute savings rate as a percentage
 */
export const computeSavingsRate = (income: number, expense: number): number => {
  if (income <= 0) return 0;
  const rate = ((income - expense) / income) * 100;
  return Math.max(-100, Math.min(100, Math.round(rate)));
};

/**
 * Computes the Financial Health Score (0-100) based on weighted factors
 */
export const computeFinancialHealthScore = (
  transactions: Transaction[],
  savingsRate: number,
  categoryBudgets: Record<string, number> = {}
): HealthScoreData => {
  // 1. Savings Rate component (Max 40 points)
  // Maps 0% savings rate to 0 pts, and >= 40% savings rate to 40 pts
  let savingsScore = 0;
  if (savingsRate > 0) {
    savingsScore = Math.min(40, (savingsRate / 40) * 40);
  }

  // 2. Budget Compliance component (Max 30 points)
  // Deduct points for each exceeded category budget. If no budgets set, defaults to 30.
  let budgetScore = 30;
  const activeBudgets = Object.entries(categoryBudgets).filter(([_, limit]) => limit > 0);
  if (activeBudgets.length > 0) {
    const currentMonthExpenses = transactions.filter(t => {
      const d = new Date(t.date);
      const now = new Date();
      return t.type === 'expense' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });

    let exceededCount = 0;
    activeBudgets.forEach(([cat, limit]) => {
      const spent = currentMonthExpenses
        .filter(t => t.category === cat)
        .reduce((sum, t) => sum + t.amount, 0);
      if (spent > limit) {
        exceededCount++;
      }
    });

    const complianceRatio = (activeBudgets.length - exceededCount) / activeBudgets.length;
    budgetScore = Math.round(complianceRatio * 30);
  }

  // 3. Emergency Buffer component (Max 20 points)
  // Total balance relative to average monthly expenses
  let bufferScore = 5;
  const expenses = transactions.filter(t => t.type === 'expense');
  const incomes = transactions.filter(t => t.type === 'income');
  
  const totalBalance = incomes.reduce((sum, t) => sum + t.amount, 0) - expenses.reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = expenses.reduce((sum, t) => sum + t.amount, 0);

  // Estimate monthly average expense
  const uniqueMonths = new Set(expenses.map(t => {
    const d = new Date(t.date);
    return `${d.getFullYear()}-${d.getMonth()}`;
  })).size || 1;
  const avgMonthlyExpense = totalExpense / uniqueMonths;

  if (totalBalance > 0 && avgMonthlyExpense > 0) {
    const multiplier = totalBalance / avgMonthlyExpense;
    if (multiplier >= 3) bufferScore = 20; // 3+ months expenses saved
    else if (multiplier >= 2) bufferScore = 15; // 2+ months saved
    else if (multiplier >= 1) bufferScore = 10; // 1+ month saved
  } else if (totalBalance <= 0) {
    bufferScore = 0;
  }

  // 4. Logging Consistency (Max 10 points)
  // Number of transactions in the last 30 days
  let consistencyScore = 2;
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const recentLogsCount = transactions.filter(t => new Date(t.date) >= thirtyDaysAgo).length;
  if (recentLogsCount >= 10) consistencyScore = 10;
  else if (recentLogsCount >= 5) consistencyScore = 7;
  else if (recentLogsCount >= 2) consistencyScore = 4;

  // Aggregate final score
  const score = Math.round(savingsScore + budgetScore + bufferScore + consistencyScore);
  
  // Categorize Rating
  let rating: HealthScoreData['rating'] = 'FAIR';
  let description = '';
  
  if (score >= 80) {
    rating = 'EXCELLENT';
    description = 'Outstanding financial discipline! You have strong savings habits and a healthy emergency reserve.';
  } else if (score >= 60) {
    rating = 'GOOD';
    description = 'Looking good! Your finances are stable, but there is room to optimize your savings and trim category debits.';
  } else if (score >= 40) {
    rating = 'FAIR';
    description = 'Stable but thin. You are getting by, but a higher savings rate and tighter budgeting would shield you from shocks.';
  } else {
    rating = 'POOR';
    description = 'Critical alert. Your expenditures exceed or sit dangerously close to income. Let’s work on budgeting essentials.';
  }

  return {
    score,
    rating,
    description,
    savingsRate,
  };
};

/**
 * Anomaly Detection: Detects any transaction in the last 30 days that exceeds 2.2x the average for its category.
 */
export const detectAnomalies = (transactions: Transaction[]): AnomalyItem[] => {
  const anomalies: AnomalyItem[] = [];
  const expenses = transactions.filter(t => t.type === 'expense');
  
  // Compute category averages
  const catAverages: Record<string, { total: number; count: number }> = {};
  expenses.forEach(t => {
    if (!catAverages[t.category]) {
      catAverages[t.category] = { total: 0, count: 0 };
    }
    catAverages[t.category].total += t.amount;
    catAverages[t.category].count += 1;
  });

  const categoryAverages: Record<string, number> = {};
  Object.keys(catAverages).forEach(cat => {
    categoryAverages[cat] = catAverages[cat].total / catAverages[cat].count;
  });

  // Check recent transactions (last 30 days) against category averages
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const recentExpenses = expenses.filter(t => new Date(t.date) >= thirtyDaysAgo);

  recentExpenses.forEach(t => {
    const avg = categoryAverages[t.category] || 0;
    // Anomaly if it exceeds 2.2x and is at least ₹500 (to avoid tagging tiny expenses as anomalies)
    if (avg > 0 && t.amount > avg * 2.2 && t.amount >= 500) {
      const deviationPercent = Math.round(((t.amount - avg) / avg) * 100);
      anomalies.push({
        id: t.id,
        amount: t.amount,
        category: t.category,
        date: t.date,
        note: t.note,
        averageForCategory: Math.round(avg),
        deviationPercent,
      });
    }
  });

  return anomalies.sort((a, b) => b.deviationPercent - a.deviationPercent);
};

/**
 * Dynamic Financial Insights Generator based on historical data
 */
export const generateInsights = (
  transactions: Transaction[],
  savingsRate: number,
  _categoryBudgets: Record<string, number> = {}
): InsightItem[] => {
  const insights: InsightItem[] = [];
  const expenses = transactions.filter(t => t.type === 'expense');
  const incomes = transactions.filter(t => t.type === 'income');
  
  const totalExpense = expenses.reduce((sum, t) => sum + t.amount, 0);
  const totalIncome = incomes.reduce((sum, t) => sum + t.amount, 0);

  // Insight 1: Savings Rate Alert
  if (savingsRate >= 30) {
    insights.push({
      id: 'ins-savings-high',
      type: 'success',
      title: 'Superb Savings Velocity',
      description: `Saving ${savingsRate}% of your earnings is a high-level feat. Consider routing this monthly surplus into low-cost index funds or automated wealth builders.`,
    });
  } else if (savingsRate > 0 && savingsRate < 15) {
    insights.push({
      id: 'ins-savings-low',
      type: 'tip',
      title: 'Boost Your Reserves',
      description: `Your savings rate of ${savingsRate}% is stable, but targeting a 20% mark will significantly accelerate your financial independence goals.`,
    });
  } else if (savingsRate <= 0 && totalIncome > 0) {
    insights.push({
      id: 'ins-savings-negative',
      type: 'warning',
      title: 'Spending Exceeds Earnings',
      description: 'You are spending more than you earn this period. Tapping reserves or credit lines. Tighten Entertainment or Shopping categories immediately.',
    });
  }

  // Insight 2: Category Spending Concentration
  if (totalExpense > 0) {
    const catTotals: Record<string, number> = {};
    expenses.forEach(t => {
      catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
    });

    const highestCat = Object.entries(catTotals).sort((a, b) => b[1] - a[1])[0];
    if (highestCat) {
      const [category, amt] = highestCat;
      const pct = Math.round((amt / totalExpense) * 100);
      
      if (pct >= 35 && category !== 'Salary') {
        insights.push({
          id: 'ins-cat-conc',
          type: 'info',
          title: `High Concentration in ${category}`,
          description: `${category} consumes ${pct}% of your total expenditures (₹${amt.toLocaleString()}). Try setting a monthly category budget to regulate this flow.`,
          category: category as CategoryType,
        });
      }
    }
  }

  // Insight 3: Anomaly Alerts
  const anomalies = detectAnomalies(transactions);
  if (anomalies.length > 0) {
    const mainAnomaly = anomalies[0];
    insights.push({
      id: 'ins-anomaly-alert',
      type: 'warning',
      title: 'Expense Anomaly Detected',
      description: `The ₹${mainAnomaly.amount.toLocaleString()} charge for "${mainAnomaly.note}" under ${mainAnomaly.category} is ${Math.round(mainAnomaly.amount / mainAnomaly.averageForCategory)}x higher than your typical logs.`,
      category: mainAnomaly.category,
    });
  }

  // Insight 4: General Tips
  if (expenses.length < 3) {
    insights.push({
      id: 'ins-seed-logs',
      type: 'info',
      title: 'Build Consistent Logs',
      description: 'Log at least 5 transactions to train the insights engine for category and anomaly metrics.',
    });
  } else {
    insights.push({
      id: 'ins-auto-savings',
      type: 'tip',
      title: 'Pay Yourself First',
      description: 'Create an automated transfer of 15% of your income to a separate savings pot on pay day, treating it as a non-negotiable expense.',
    });
  }

  return insights;
};

/**
 * Main Orchestrator for Advanced Fintech Analytics Screen
 */
export const computeAdvancedAnalytics = (
  rawTransactions: Transaction[],
  categoryBudgets: Record<string, number> = {},
  referenceDate: Date = new Date()
): AdvancedAnalyticsData => {
  const realTransactions = getRealTransactions(rawTransactions);
  
  // Standard calculations
  const monthlyData = computeMonthlyStats(realTransactions, referenceDate);
  const breakdown = computeCategoryBreakdown(realTransactions);
  const metrics = computeExpenseMetrics(realTransactions);
  
  const totalIncome = realTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = realTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const savingsRate = computeSavingsRate(totalIncome, totalExpense);

  // Phase 1 advanced calculations
  const weeklyData = computeWeeklyTrend(realTransactions, referenceDate);
  const yearlyData = computeYearlyTrend(realTransactions, referenceDate);
  const health = computeFinancialHealthScore(realTransactions, savingsRate, categoryBudgets);
  const anomalies = detectAnomalies(realTransactions);
  const insights = generateInsights(realTransactions, savingsRate, categoryBudgets);

  return {
    monthlyData,
    breakdown,
    metrics,
    weeklyData,
    yearlyData,
    health,
    anomalies,
    insights,
  };
};
