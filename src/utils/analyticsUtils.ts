// src/utils/analyticsUtils.ts

import { Transaction, CATEGORIES } from '../services/storage';
import { isFutureTransaction } from './dateUtils';
import { 
  MonthlyDataPoint, 
  CategoryBreakdownItem, 
  ExpenseMetrics, 
  DashboardStats,
  AnalyticsData 
} from '../types/analyticsTypes';
import { scanExpenses } from './analyticsHelpers';

/**
 * Filter to transactions that occurred on or before today (local time calendar day).
 */
export const getRealTransactions = (transactions: Transaction[]): Transaction[] => {
  return transactions.filter(t => !isFutureTransaction(t.date));
};

/**
 * Filter to future transactions (occurring after today local time calendar day).
 */
export const getFutureTransactions = (transactions: Transaction[]): Transaction[] => {
  return transactions.filter(t => isFutureTransaction(t.date));
};

/**
 * Computes a rolling 5-month summary ending at the current date.
 * Strictly anchored to the provided reference date (defaults to today) to prevent future dates from shifting the window.
 * Only processes the provided transactions (which should already be pre-filtered).
 */
export const computeMonthlyStats = (
  transactions: Transaction[], 
  referenceDate: Date = new Date()
): MonthlyDataPoint[] => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  const endMonth = referenceDate.getMonth();
  const endYear = referenceDate.getFullYear();
  
  // Initialize 5 buckets leading up to referenceDate
  const buckets: { key: string; month: string; year: number; income: number; expense: number }[] = [];
  for (let i = 4; i >= 0; i--) {
    let targetMonth = endMonth - i;
    let targetYear = endYear;
    while (targetMonth < 0) {
      targetMonth += 12;
      targetYear -= 1;
    }
    
    // Include the year in the label if it's different from the reference date's year
    const showYear = targetYear !== referenceDate.getFullYear();
    const monthLabel = showYear ? `${months[targetMonth]} '${String(targetYear).substring(2)}` : months[targetMonth];
    
    buckets.push({
      key: `${targetYear}-${targetMonth}`,
      month: monthLabel,
      year: targetYear,
      income: 0,
      expense: 0,
    });
  }

  // Aggregate transactions by exact year and month key
  transactions.forEach(t => {
    const date = new Date(t.date);
    if (!isNaN(date.getTime())) {
      const tMonth = date.getMonth();
      const tYear = date.getFullYear();
      const key = `${tYear}-${tMonth}`;
      
      const bucket = buckets.find(b => b.key === key);
      if (bucket) {
        if (t.type === 'income') {
          bucket.income += t.amount;
        } else {
          bucket.expense += t.amount;
        }
      }
    }
  });

  return buckets.map(b => ({
    month: b.month,
    income: b.income,
    expense: b.expense,
  }));
};

/**
 * Computes category-wise expense distribution percentage and amounts.
 * Only processes transactions that are of type 'expense'.
 */
export const computeCategoryBreakdown = (transactions: Transaction[]): CategoryBreakdownItem[] => {
  const { total, catMap } = scanExpenses(transactions);

  if (total === 0) {
    return Object.keys(CATEGORIES).map(catKey => {
      const cat = catKey as keyof typeof CATEGORIES;
      return {
        category: cat,
        amount: 0,
        percentage: 0,
        color: CATEGORIES[cat].color,
      };
    });
  }

  return Object.keys(CATEGORIES)
    .map(catKey => {
      const cat = catKey as keyof typeof CATEGORIES;
      const amt = catMap[cat] || 0;
      return {
        category: cat,
        amount: amt,
        percentage: Math.round((amt / total) * 100),
        color: CATEGORIES[cat].color,
      };
    })
    .sort((a, b) => b.amount - a.amount);
};

/**
 * Computes high-level debit/expense metrics (peak individual expense, average expense).
 */
export const computeExpenseMetrics = (transactions: Transaction[]): ExpenseMetrics => {
  const { total, highest } = scanExpenses(transactions);
  const avg = total && transactions.filter(t => t.type === 'expense').length
    ? Math.round(total / transactions.filter(t => t.type === 'expense').length)
    : 0;
  return { highestExpense: highest, averageExpense: avg };
};

/**
 * Computes simple dashboard summary statistics (balance, income, expense).
 */
export const getDashboardStats = (transactions: Transaction[]): DashboardStats => {
  let income = 0;
  let expense = 0;

  transactions.forEach(t => {
    if (t.type === 'income') {
      income += t.amount;
    } else {
      expense += t.amount;
    }
  });

  return {
    balance: income - expense,
    income,
    expense,
  };
};

/**
 * Orchestrator function to compute full analytics package from a single raw dataset.
 * It filters the dataset to real (current/past) transactions ONCE, then computes all charts, metrics, and breakdown.
 */
export const computeFullAnalytics = (
  rawTransactions: Transaction[], 
  referenceDate: Date = new Date()
): AnalyticsData => {
  const realTransactions = getRealTransactions(rawTransactions);
  
  return {
    monthlyData: computeMonthlyStats(realTransactions, referenceDate),
    breakdown: computeCategoryBreakdown(realTransactions),
    metrics: computeExpenseMetrics(realTransactions),
  };
};
