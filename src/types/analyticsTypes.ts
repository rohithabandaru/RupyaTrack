// src/types/analyticsTypes.ts

import { CategoryType } from '../services/storage';

/** Monthly chart data point for income vs expense trend lines */
export interface MonthlyDataPoint {
  month: string;
  income: number;
  expense: number;
}

/** Weekly chart data point for daily expense trends */
export interface WeeklyTrendPoint {
  day: string; // e.g., "Mon", "Tue"
  amount: number;
  dateStr: string; // YYYY-MM-DD for tooltip/metadata
}

/** Yearly chart data point for 12-month rolling trends */
export interface YearlyTrendPoint {
  month: string; // e.g., "Jan", "Feb"
  income: number;
  expense: number;
}

/** Category breakdown row for expense distribution */
export interface CategoryBreakdownItem {
  category: CategoryType;
  amount: number;
  percentage: number;
  color: string;
}

/** Computed expense metrics (peak, average) */
export interface ExpenseMetrics {
  highestExpense: number;
  averageExpense: number;
}

/** Full dashboard statistics bundle */
export interface DashboardStats {
  balance: number;
  income: number;
  expense: number;
}

/** Financial health score data structure */
export interface HealthScoreData {
  score: number; // 0-100
  rating: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';
  description: string;
  savingsRate: number; // calculated savings rate
}

/** Expense anomaly detection item */
export interface AnomalyItem {
  id: string;
  amount: number;
  category: CategoryType;
  date: string;
  note: string;
  averageForCategory: number;
  deviationPercent: number; // how much it exceeds (e.g. 250 for 2.5x)
}

/** Financial insight recommendation card */
export interface InsightItem {
  id: string;
  type: 'warning' | 'tip' | 'success' | 'info';
  title: string;
  description: string;
  category?: CategoryType;
}

/** Complete analytics data package returned by the utility layer */
export interface AnalyticsData {
  monthlyData: MonthlyDataPoint[];
  breakdown: CategoryBreakdownItem[];
  metrics: ExpenseMetrics;
}

/** Advanced analytics data package containing all Phase 1 advanced calculations */
export interface AdvancedAnalyticsData extends AnalyticsData {
  weeklyData: WeeklyTrendPoint[];
  yearlyData: YearlyTrendPoint[];
  health: HealthScoreData;
  anomalies: AnomalyItem[];
  insights: InsightItem[];
}

