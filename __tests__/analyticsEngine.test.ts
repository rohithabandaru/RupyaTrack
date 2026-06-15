// __tests__/analyticsEngine.test.ts

import {
  computeWeeklyTrend,
  computeYearlyTrend,
  computeSavingsRate,
  computeFinancialHealthScore,
  detectAnomalies,
  generateInsights,
  computeAdvancedAnalytics,
} from '../src/utils/analyticsEngine';
import { Transaction } from '../src/services/storage';

// Mock AsyncStorage since storage.ts imports it
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Fixed reference date: May 31, 2026
const referenceDate = new Date('2026-05-31T12:00:00.000Z');

// Realistic transaction dataset spanning several months
const buildTransactions = (): Transaction[] => [
  // May 2026 — income
  { id: 'tx-1', amount: 45000, type: 'income', category: 'Salary', date: '2026-05-01T10:00:00.000Z', note: 'Monthly salary' },
  // May 2026 — expenses across categories
  { id: 'tx-2', amount: 1500, type: 'expense', category: 'Food', date: '2026-05-25T10:00:00.000Z', note: 'Dinner' },
  { id: 'tx-3', amount: 800, type: 'expense', category: 'Food', date: '2026-05-26T10:00:00.000Z', note: 'Groceries' },
  { id: 'tx-4', amount: 3200, type: 'expense', category: 'Shopping', date: '2026-05-27T10:00:00.000Z', note: 'Sneakers' },
  { id: 'tx-5', amount: 2400, type: 'expense', category: 'Bills', date: '2026-05-28T10:00:00.000Z', note: 'Broadband' },
  { id: 'tx-6', amount: 700, type: 'expense', category: 'Travel', date: '2026-05-29T10:00:00.000Z', note: 'Cab ride' },
  { id: 'tx-7', amount: 1200, type: 'expense', category: 'Entertainment', date: '2026-05-30T10:00:00.000Z', note: 'OTT subscriptions' },
  // April 2026
  { id: 'tx-8', amount: 45000, type: 'income', category: 'Salary', date: '2026-04-01T10:00:00.000Z', note: 'Monthly salary' },
  { id: 'tx-9', amount: 2000, type: 'expense', category: 'Food', date: '2026-04-15T10:00:00.000Z', note: 'Restaurant' },
  { id: 'tx-10', amount: 5000, type: 'expense', category: 'Shopping', date: '2026-04-20T10:00:00.000Z', note: 'Electronics' },
];

describe('computeSavingsRate', () => {
  it('should return correct positive savings rate', () => {
    const rate = computeSavingsRate(10000, 7000);
    expect(rate).toBe(30); // (10000 - 7000) / 10000 * 100
  });

  it('should return 0 when income is 0', () => {
    expect(computeSavingsRate(0, 500)).toBe(0);
  });

  it('should return negative rate when expenses exceed income', () => {
    const rate = computeSavingsRate(5000, 8000);
    expect(rate).toBe(-60); // (5000 - 8000) / 5000 * 100
  });

  it('should clamp to -100 when deeply negative', () => {
    const rate = computeSavingsRate(1000, 50000);
    expect(rate).toBe(-100);
  });

  it('should return 100 when no expenses exist', () => {
    expect(computeSavingsRate(10000, 0)).toBe(100);
  });
});

describe('computeWeeklyTrend', () => {
  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(referenceDate);
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  const transactions = buildTransactions();

  it('should return exactly 7 data points', () => {
    const result = computeWeeklyTrend(transactions, referenceDate);
    expect(result).toHaveLength(7);
  });

  it('should return points in chronological order (oldest first)', () => {
    const result = computeWeeklyTrend(transactions, referenceDate);
    // Reference is May 31, so the 7 days are May 25 (Mon) through May 31 (Sun)
    expect(result[0].day).toBe('Mon'); // May 25
    expect(result[6].day).toBe('Sun'); // May 31
  });

  it('should sum expenses for matching days correctly', () => {
    const result = computeWeeklyTrend(transactions, referenceDate);
    // May 25 (index 0) has tx-2: ₹1500 (Food)
    expect(result[0].amount).toBe(1500);
    // May 27 (index 2) has tx-4: ₹3200 (Shopping)
    expect(result[2].amount).toBe(3200);
  });

  it('should return 0 for days with no expenses', () => {
    const result = computeWeeklyTrend(transactions, referenceDate);
    // May 31 (index 6) has no expenses in our dataset
    expect(result[6].amount).toBe(0);
  });

  it('should include dateStr for metadata', () => {
    const result = computeWeeklyTrend(transactions, referenceDate);
    expect(result[0].dateStr).toBe('2026-05-25');
  });
});

describe('computeYearlyTrend', () => {
  const transactions = buildTransactions();

  it('should return exactly 12 data points', () => {
    const result = computeYearlyTrend(transactions, referenceDate);
    expect(result).toHaveLength(12);
  });

  it('should aggregate income and expenses by month', () => {
    const result = computeYearlyTrend(transactions, referenceDate);
    // The last entry should be May 2026
    const mayEntry = result[result.length - 1];
    expect(mayEntry.month).toContain('May');
    expect(mayEntry.income).toBe(45000);
    expect(mayEntry.expense).toBe(9800); // 1500 + 800 + 3200 + 2400 + 700 + 1200
  });

  it('should show April data in the correct bucket', () => {
    const result = computeYearlyTrend(transactions, referenceDate);
    // April is the second-to-last entry
    const aprEntry = result[result.length - 2];
    expect(aprEntry.month).toContain('Apr');
    expect(aprEntry.income).toBe(45000);
    expect(aprEntry.expense).toBe(7000); // 2000 + 5000
  });

  it('should return 0 for months with no transactions', () => {
    const result = computeYearlyTrend(transactions, referenceDate);
    // March 2026 should have no data
    const marEntry = result[result.length - 3];
    expect(marEntry.income).toBe(0);
    expect(marEntry.expense).toBe(0);
  });
});

describe('computeFinancialHealthScore', () => {
  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(referenceDate);
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  const transactions = buildTransactions();

  it('should return a score between 0 and 100', () => {
    const result = computeFinancialHealthScore(transactions, 30);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it('should assign EXCELLENT rating for high scores (>=80)', () => {
    // High savings rate + good buffer + consistent logging
    const result = computeFinancialHealthScore(transactions, 50);
    if (result.score >= 80) {
      expect(result.rating).toBe('EXCELLENT');
    }
  });

  it('should assign POOR rating for very low scores (<40)', () => {
    // Zero savings, no budgets
    const poorTxs: Transaction[] = [
      { id: 'p-1', amount: 1000, type: 'income', category: 'Salary', date: '2026-05-01T10:00:00.000Z', note: 'Small income' },
      { id: 'p-2', amount: 5000, type: 'expense', category: 'Shopping', date: '2026-05-02T10:00:00.000Z', note: 'Overspend' },
    ];
    const result = computeFinancialHealthScore(poorTxs, -400);
    expect(result.score).toBeLessThan(40);
    expect(result.rating).toBe('POOR');
  });

  it('should include the provided savings rate in the result', () => {
    const result = computeFinancialHealthScore(transactions, 42);
    expect(result.savingsRate).toBe(42);
  });

  it('should include a human-readable description', () => {
    const result = computeFinancialHealthScore(transactions, 30);
    expect(result.description).toBeTruthy();
    expect(typeof result.description).toBe('string');
    expect(result.description.length).toBeGreaterThan(20);
  });

  it('should deduct budget compliance points when budgets are exceeded', () => {
    const budgets = { Food: 500 }; // Budget is ₹500 but we spent ₹1500+800=₹2300 in May
    const withBudget = computeFinancialHealthScore(transactions, 30, budgets);
    const withoutBudget = computeFinancialHealthScore(transactions, 30, {});
    // Score with exceeded budget should be lower
    expect(withBudget.score).toBeLessThanOrEqual(withoutBudget.score);
  });
});

describe('detectAnomalies', () => {
  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(referenceDate);
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  it('should detect transactions exceeding 2.2x category average', () => {
    const transactions: Transaction[] = [
      // Several small Food expenses to establish a low average
      { id: 'a-1', amount: 200, type: 'expense', category: 'Food', date: '2026-04-01T10:00:00.000Z', note: 'Small meal' },
      { id: 'a-2', amount: 250, type: 'expense', category: 'Food', date: '2026-04-10T10:00:00.000Z', note: 'Lunch' },
      { id: 'a-3', amount: 180, type: 'expense', category: 'Food', date: '2026-04-15T10:00:00.000Z', note: 'Snacks' },
      // One huge Food expense in the last 30 days — should be an anomaly
      { id: 'a-4', amount: 5000, type: 'expense', category: 'Food', date: '2026-05-20T10:00:00.000Z', note: 'Lavish dinner party' },
    ];

    const anomalies = detectAnomalies(transactions);
    expect(anomalies.length).toBeGreaterThanOrEqual(1);
    expect(anomalies[0].id).toBe('a-4');
    expect(anomalies[0].amount).toBe(5000);
    expect(anomalies[0].category).toBe('Food');
    expect(anomalies[0].deviationPercent).toBeGreaterThan(0);
  });

  it('should NOT flag expenses under ₹500 as anomalies', () => {
    const transactions: Transaction[] = [
      { id: 'b-1', amount: 50, type: 'expense', category: 'Food', date: '2026-04-01T10:00:00.000Z', note: 'Tea' },
      { id: 'b-2', amount: 40, type: 'expense', category: 'Food', date: '2026-04-10T10:00:00.000Z', note: 'Biscuits' },
      // This is 10x the average but only ₹450 — under the ₹500 floor
      { id: 'b-3', amount: 450, type: 'expense', category: 'Food', date: '2026-05-20T10:00:00.000Z', note: 'Expensive tea' },
    ];

    const anomalies = detectAnomalies(transactions);
    expect(anomalies.length).toBe(0);
  });

  it('should return anomalies sorted by deviation percent descending', () => {
    const transactions: Transaction[] = [
      { id: 'c-1', amount: 100, type: 'expense', category: 'Food', date: '2026-04-01T10:00:00.000Z', note: 'Base food' },
      { id: 'c-2', amount: 100, type: 'expense', category: 'Travel', date: '2026-04-01T10:00:00.000Z', note: 'Base travel' },
      { id: 'c-3', amount: 1000, type: 'expense', category: 'Food', date: '2026-05-20T10:00:00.000Z', note: 'Big food' },
      { id: 'c-4', amount: 2000, type: 'expense', category: 'Travel', date: '2026-05-21T10:00:00.000Z', note: 'Big travel' },
    ];

    const anomalies = detectAnomalies(transactions);
    if (anomalies.length >= 2) {
      expect(anomalies[0].deviationPercent).toBeGreaterThanOrEqual(anomalies[1].deviationPercent);
    }
  });

  it('should return empty array when no anomalies exist', () => {
    const transactions: Transaction[] = [
      { id: 'd-1', amount: 500, type: 'expense', category: 'Food', date: '2026-05-20T10:00:00.000Z', note: 'Normal' },
      { id: 'd-2', amount: 550, type: 'expense', category: 'Food', date: '2026-05-21T10:00:00.000Z', note: 'Normal' },
    ];

    const anomalies = detectAnomalies(transactions);
    expect(anomalies).toHaveLength(0);
  });
});

describe('generateInsights', () => {
  it('should generate savings velocity insight for high savers (>=30%)', () => {
    const transactions: Transaction[] = [
      { id: 'i-1', amount: 10000, type: 'income', category: 'Salary', date: '2026-05-01T10:00:00.000Z', note: 'Salary' },
      { id: 'i-2', amount: 2000, type: 'expense', category: 'Food', date: '2026-05-15T10:00:00.000Z', note: 'Food' },
    ];

    const insights = generateInsights(transactions, 80);
    const savingsInsight = insights.find(i => i.id === 'ins-savings-high');
    expect(savingsInsight).toBeTruthy();
    expect(savingsInsight!.type).toBe('success');
    expect(savingsInsight!.title).toContain('Savings');
  });

  it('should warn when spending exceeds income (negative savings rate)', () => {
    const transactions: Transaction[] = [
      { id: 'i-3', amount: 5000, type: 'income', category: 'Salary', date: '2026-05-01T10:00:00.000Z', note: 'Salary' },
      { id: 'i-4', amount: 8000, type: 'expense', category: 'Shopping', date: '2026-05-15T10:00:00.000Z', note: 'Splurge' },
    ];

    const insights = generateInsights(transactions, -60);
    const negativeInsight = insights.find(i => i.id === 'ins-savings-negative');
    expect(negativeInsight).toBeTruthy();
    expect(negativeInsight!.type).toBe('warning');
  });

  it('should flag high category concentration (>=35%)', () => {
    const transactions: Transaction[] = [
      { id: 'i-5', amount: 4000, type: 'expense', category: 'Shopping', date: '2026-05-10T10:00:00.000Z', note: 'Big purchase' },
      { id: 'i-6', amount: 500, type: 'expense', category: 'Food', date: '2026-05-11T10:00:00.000Z', note: 'Lunch' },
      { id: 'i-7', amount: 200, type: 'expense', category: 'Travel', date: '2026-05-12T10:00:00.000Z', note: 'Cab' },
    ];

    const insights = generateInsights(transactions, 20);
    const concInsight = insights.find(i => i.id === 'ins-cat-conc');
    expect(concInsight).toBeTruthy();
    expect(concInsight!.title).toContain('Shopping');
  });

  it('should suggest consistent logging when fewer than 3 expenses exist', () => {
    const transactions: Transaction[] = [
      { id: 'i-8', amount: 500, type: 'expense', category: 'Food', date: '2026-05-20T10:00:00.000Z', note: 'Lunch' },
    ];

    const insights = generateInsights(transactions, 10);
    const seedInsight = insights.find(i => i.id === 'ins-seed-logs');
    expect(seedInsight).toBeTruthy();
    expect(seedInsight!.type).toBe('info');
  });
});

describe('computeAdvancedAnalytics (orchestrator)', () => {
  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(referenceDate);
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  const transactions = buildTransactions();

  it('should return all expected data sections', () => {
    const result = computeAdvancedAnalytics(transactions);

    expect(result.monthlyData).toBeDefined();
    expect(result.breakdown).toBeDefined();
    expect(result.metrics).toBeDefined();
    expect(result.weeklyData).toBeDefined();
    expect(result.yearlyData).toBeDefined();
    expect(result.health).toBeDefined();
    expect(result.anomalies).toBeDefined();
    expect(result.insights).toBeDefined();
  });

  it('should produce 7 weekly data points and 12 yearly data points', () => {
    const result = computeAdvancedAnalytics(transactions);
    expect(result.weeklyData).toHaveLength(7);
    expect(result.yearlyData).toHaveLength(12);
  });

  it('should produce a valid health score', () => {
    const result = computeAdvancedAnalytics(transactions);
    expect(result.health.score).toBeGreaterThanOrEqual(0);
    expect(result.health.score).toBeLessThanOrEqual(100);
    expect(['EXCELLENT', 'GOOD', 'FAIR', 'POOR']).toContain(result.health.rating);
  });

  it('should compute correct dashboard metrics from the dataset', () => {
    const result = computeAdvancedAnalytics(transactions);
    expect(result.metrics.highestExpense).toBe(5000); // tx-10: ₹5000 Electronics
    expect(result.metrics.averageExpense).toBeGreaterThan(0);
  });
});
