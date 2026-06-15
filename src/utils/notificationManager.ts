// src/utils/notificationManager.ts

import { CategoryType } from '../services/storage';
import { isTodayTransaction } from './dateUtils';

export type NotificationType = 'warning' | 'critical' | 'success' | 'info';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
}

type NotificationListener = (notification: AppNotification) => void;

class NotificationManager {
  private listeners: Set<NotificationListener> = new Set();
  private notificationHistory: AppNotification[] = [];

  /**
   * Subscribe to new notification triggers
   */
  subscribe(listener: NotificationListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Dispatch a notification to all active subscribers
   */
  trigger(type: NotificationType, title: string, message: string) {
    const notification: AppNotification = {
      id: Math.random().toString(36).substring(2, 9),
      type,
      title,
      message,
      timestamp: new Date().toISOString(),
    };
    
    // Save to history log
    this.notificationHistory.unshift(notification);
    if (this.notificationHistory.length > 50) {
      this.notificationHistory.pop();
    }

    this.listeners.forEach(listener => {
      try {
        listener(notification);
      } catch (err) {
        console.warn('[NotificationManager] Error in listener invocation:', err);
      }
    });
  }

  /**
   * Returns copy of the notifications log
   */
  getHistory(): AppNotification[] {
    return [...this.notificationHistory];
  }

  /**
   * Checks budget threshold and triggers warning/critical notifications
   */
  checkBudgetThreshold(category: CategoryType, spent: number, limit: number) {
    if (limit <= 0) return;
    
    const ratio = spent / limit;
    if (ratio >= 1.0) {
      this.trigger(
        'critical',
        'BUDGET EXCEEDED',
        `Limit exceeded for ${category}! Spent: ₹${spent.toLocaleString()} / Limit: ₹${limit.toLocaleString()}`
      );
    } else if (ratio >= 0.8) {
      this.trigger(
        'warning',
        'BUDGET LIMIT WARNING',
        `You have used ${Math.round(ratio * 100)}% of your ₹${limit.toLocaleString()} budget for ${category}.`
      );
    }
  }

  /**
   * Checks if any planned ledger transactions are due today or overdue
   */
  checkPlannedTransactions(transactions: any[]) {
    const duePlanned = transactions.filter(t => isTodayTransaction(t.date));

    if (duePlanned.length > 0) {
      this.trigger(
        'info',
        'UPCOMING BILL REMINDER',
        `You have ${duePlanned.length} scheduled transaction log${duePlanned.length > 1 ? 's' : ''} due today. Tap to reconcile.`
      );
    }
  }

  /**
   * Checks if transactions were logged today. If not, dispatches a reminder
   */
  checkDailyLoggingReminder(transactions: any[]) {
    const loggedToday = transactions.some(t => isTodayTransaction(t.date));

    if (!loggedToday) {
      this.trigger(
        'info',
        'DAILY LEDGER CHECK-IN',
        "Don't forget to update your ledger logs today. Regular logging ensures healthy stats!"
      );
    }
  }

  /**
   * Summarizes previous month's net stats
   */
  checkMonthlySummary(transactions: any[]) {
    const now = new Date();
    const prevMonth = now.getMonth() - 1;
    const targetYear = prevMonth < 0 ? now.getFullYear() - 1 : now.getFullYear();
    const targetMonth = prevMonth < 0 ? 11 : prevMonth;

    const prevMonthTxs = transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === targetMonth && d.getFullYear() === targetYear;
    });

    if (prevMonthTxs.length === 0) return;

    let income = 0;
    let expense = 0;

    prevMonthTxs.forEach(t => {
      if (t.type === 'income') income += t.amount;
      else expense += t.amount;
    });

    const netSavings = income - expense;
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    this.trigger(
      'success',
      `MONTHLY STATEMENT RECAP: ${monthNames[targetMonth].toUpperCase()}`,
      `Net Savings: ₹${netSavings.toLocaleString()} • Spent: ₹${expense.toLocaleString()} • Earned: ₹${income.toLocaleString()}`
    );
  }
}

export const notificationManager = new NotificationManager();
