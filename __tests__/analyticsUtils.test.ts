// __tests__/analyticsUtils.test.ts

import { 
  getRealTransactions, 
  getFutureTransactions, 
  computeMonthlyStats, 
  computeCategoryBreakdown, 
  computeExpenseMetrics, 
  getDashboardStats,
  computeFullAnalytics
} from '../src/utils/analyticsUtils';
import { Transaction } from '../src/services/storage';

// Mock AsyncStorage since storage.ts imports it
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const mockTransactions: Transaction[] = [
  {
    id: 'tx-1',
    amount: 1000,
    type: 'income',
    category: 'Salary',
    date: '2026-05-15T10:00:00.000Z',
    note: 'Salary credit',
  },
  {
    id: 'tx-2',
    amount: 200,
    type: 'expense',
    category: 'Food',
    date: '2026-05-20T10:00:00.000Z',
    note: 'Lunch',
  },
  {
    id: 'tx-3',
    amount: 300,
    type: 'expense',
    category: 'Shopping',
    date: '2026-05-25T10:00:00.000Z',
    note: 'Shoes',
  },
  {
    id: 'tx-4',
    amount: 150,
    type: 'expense',
    category: 'Food',
    date: '2026-06-05T10:00:00.000Z', // Future transaction relative to reference date (May 31, 2026)
    note: 'Future Grocery',
  },
  {
    id: 'tx-5',
    amount: 500,
    type: 'income',
    category: 'Salary',
    date: '2026-06-10T10:00:00.000Z', // Future income
    note: 'Future gig payment',
  }
];

describe('analyticsUtils tests', () => {
  // Use a fixed reference date for tests: May 31, 2026
  const referenceDate = new Date('2026-05-31T12:00:00.000Z');

  beforeAll(() => {
    // Mock system time to match the reference date so `isFutureTransaction` behaves predictably
    jest.useFakeTimers();
    jest.setSystemTime(referenceDate);
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  it('should filter real (past/present) transactions correctly', () => {
    const real = getRealTransactions(mockTransactions);
    expect(real.length).toBe(3);
    expect(real.map(t => t.id)).toEqual(['tx-1', 'tx-2', 'tx-3']);
  });

  it('should filter future transactions correctly', () => {
    const future = getFutureTransactions(mockTransactions);
    expect(future.length).toBe(2);
    expect(future.map(t => t.id)).toEqual(['tx-4', 'tx-5']);
  });

  it('should compute monthly statistics for rolling 5-month window', () => {
    // Let's pass the pre-filtered real transactions
    const real = getRealTransactions(mockTransactions);
    const stats = computeMonthlyStats(real, referenceDate);
    
    expect(stats.length).toBe(5); // Dec, Jan, Feb, Mar, Apr, May -> wait, 5 buckets: 5 months ending in referenceDate
    // Reference date is May (month 4, since 0-indexed). Buckets: Jan (i=4), Feb (i=3), Mar (i=2), Apr (i=1), May (i=0)
    expect(stats[4].month).toBe('May');
    expect(stats[4].income).toBe(1000);
    expect(stats[4].expense).toBe(500); // 200 + 300
  });

  it('should compute category breakdown and sort by amount descending', () => {
    const real = getRealTransactions(mockTransactions);
    const breakdown = computeCategoryBreakdown(real);

    // Food expense is 200, Shopping is 300, Total is 500
    // Shopping should be first (300, 60%), Food should be second (200, 40%)
    const activeCategories = breakdown.filter(b => b.amount > 0);
    expect(activeCategories[0].category).toBe('Shopping');
    expect(activeCategories[0].amount).toBe(300);
    expect(activeCategories[0].percentage).toBe(60);

    expect(activeCategories[1].category).toBe('Food');
    expect(activeCategories[1].amount).toBe(200);
    expect(activeCategories[1].percentage).toBe(40);
  });

  it('should compute expense metrics correctly', () => {
    const real = getRealTransactions(mockTransactions);
    const metrics = computeExpenseMetrics(real);

    expect(metrics.highestExpense).toBe(300); // Peak debit
    expect(metrics.averageExpense).toBe(250); // (200 + 300) / 2 = 250
  });

  it('should compute dashboard stats correctly', () => {
    const real = getRealTransactions(mockTransactions);
    const stats = getDashboardStats(real);

    expect(stats.income).toBe(1000);
    expect(stats.expense).toBe(500);
    expect(stats.balance).toBe(500);
  });

  it('should compute full analytics bundle from raw transactions', () => {
    const result = computeFullAnalytics(mockTransactions, referenceDate);
    
    expect(result.metrics.highestExpense).toBe(300);
    expect(result.metrics.averageExpense).toBe(250);
    expect(result.breakdown.find(b => b.category === 'Food')?.amount).toBe(200);
    expect(result.monthlyData[4].income).toBe(1000);
    expect(result.monthlyData[4].expense).toBe(500);
  });
});
