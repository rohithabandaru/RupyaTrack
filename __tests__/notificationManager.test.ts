// __tests__/notificationManager.test.ts

import { notificationManager } from '../src/utils/notificationManager';
import type { AppNotification } from '../src/utils/notificationManager';

// Mock AsyncStorage since storage.ts imports it
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

describe('NotificationManager', () => {
  beforeEach(() => {
    // Clear internal history between tests by triggering enough to flush
    // We use the public API since history is internal
  });

  describe('subscribe and trigger', () => {
    it('should deliver notifications to subscribers', () => {
      const received: AppNotification[] = [];
      const unsubscribe = notificationManager.subscribe((notif) => {
        received.push(notif);
      });

      notificationManager.trigger('info', 'Test Title', 'Test message body');

      expect(received).toHaveLength(1);
      expect(received[0].type).toBe('info');
      expect(received[0].title).toBe('Test Title');
      expect(received[0].message).toBe('Test message body');
      expect(received[0].id).toBeTruthy();
      expect(received[0].timestamp).toBeTruthy();

      unsubscribe();
    });

    it('should stop delivering after unsubscribe', () => {
      const received: AppNotification[] = [];
      const unsubscribe = notificationManager.subscribe((notif) => {
        received.push(notif);
      });

      notificationManager.trigger('info', 'Before', 'Before unsubscribe');
      unsubscribe();
      notificationManager.trigger('info', 'After', 'After unsubscribe');

      expect(received).toHaveLength(1);
      expect(received[0].title).toBe('Before');
    });

    it('should deliver to multiple subscribers', () => {
      const received1: AppNotification[] = [];
      const received2: AppNotification[] = [];

      const unsub1 = notificationManager.subscribe((n) => received1.push(n));
      const unsub2 = notificationManager.subscribe((n) => received2.push(n));

      notificationManager.trigger('warning', 'Shared', 'Both should get this');

      expect(received1).toHaveLength(1);
      expect(received2).toHaveLength(1);
      expect(received1[0].id).toBe(received2[0].id); // Same notification

      unsub1();
      unsub2();
    });

    it('should not crash if a listener throws', () => {
      const received: AppNotification[] = [];

      const unsub1 = notificationManager.subscribe(() => {
        throw new Error('Listener error');
      });
      const unsub2 = notificationManager.subscribe((n) => received.push(n));

      // Should not throw
      expect(() => {
        notificationManager.trigger('info', 'Resilience', 'Should still deliver');
      }).not.toThrow();

      // Second listener should still receive
      expect(received).toHaveLength(1);

      unsub1();
      unsub2();
    });
  });

  describe('getHistory', () => {
    it('should store triggered notifications in history', () => {
      notificationManager.trigger('success', 'History Test', 'Stored notification');

      const history = notificationManager.getHistory();
      expect(history.length).toBeGreaterThanOrEqual(1);

      const found = history.find(n => n.title === 'History Test');
      expect(found).toBeTruthy();
      expect(found!.type).toBe('success');
    });

    it('should return a copy (not a reference to internal array)', () => {
      const history1 = notificationManager.getHistory();
      const history2 = notificationManager.getHistory();
      expect(history1).not.toBe(history2); // Different array references
    });
  });

  describe('checkBudgetThreshold', () => {
    it('should trigger critical alert when budget is exceeded (>=100%)', () => {
      const received: AppNotification[] = [];
      const unsub = notificationManager.subscribe((n) => received.push(n));

      notificationManager.checkBudgetThreshold('Food', 6000, 5000);

      expect(received).toHaveLength(1);
      expect(received[0].type).toBe('critical');
      expect(received[0].title).toBe('BUDGET EXCEEDED');
      expect(received[0].message).toContain('Food');
      expect(received[0].message).toContain('6,000');

      unsub();
    });

    it('should trigger warning alert at 80% threshold', () => {
      const received: AppNotification[] = [];
      const unsub = notificationManager.subscribe((n) => received.push(n));

      notificationManager.checkBudgetThreshold('Shopping', 4200, 5000); // 84%

      expect(received).toHaveLength(1);
      expect(received[0].type).toBe('warning');
      expect(received[0].title).toBe('BUDGET LIMIT WARNING');
      expect(received[0].message).toContain('84%');

      unsub();
    });

    it('should NOT trigger any alert below 80%', () => {
      const received: AppNotification[] = [];
      const unsub = notificationManager.subscribe((n) => received.push(n));

      notificationManager.checkBudgetThreshold('Travel', 3000, 5000); // 60%

      expect(received).toHaveLength(0);

      unsub();
    });

    it('should NOT trigger alert when budget limit is 0', () => {
      const received: AppNotification[] = [];
      const unsub = notificationManager.subscribe((n) => received.push(n));

      notificationManager.checkBudgetThreshold('Bills', 5000, 0);

      expect(received).toHaveLength(0);

      unsub();
    });

    it('should trigger critical (not warning) at exactly 100%', () => {
      const received: AppNotification[] = [];
      const unsub = notificationManager.subscribe((n) => received.push(n));

      notificationManager.checkBudgetThreshold('Entertainment', 5000, 5000); // Exactly 100%

      expect(received).toHaveLength(1);
      expect(received[0].type).toBe('critical');

      unsub();
    });
  });

  describe('checkDailyLoggingReminder', () => {
    beforeAll(() => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2026-05-31T12:00:00.000Z'));
    });

    afterAll(() => {
      jest.useRealTimers();
    });

    it('should trigger reminder when no transactions logged today', () => {
      const received: AppNotification[] = [];
      const unsub = notificationManager.subscribe((n) => received.push(n));

      const transactions = [
        { date: '2026-05-29T10:00:00.000Z', type: 'expense', amount: 100 }, // 2 days ago
      ];

      notificationManager.checkDailyLoggingReminder(transactions);

      expect(received).toHaveLength(1);
      expect(received[0].type).toBe('info');
      expect(received[0].title).toBe('DAILY LEDGER CHECK-IN');

      unsub();
    });

    it('should NOT trigger reminder when a transaction exists today', () => {
      const received: AppNotification[] = [];
      const unsub = notificationManager.subscribe((n) => received.push(n));

      const transactions = [
        { date: '2026-05-31T10:00:00.000Z', type: 'expense', amount: 100 }, // Today
      ];

      notificationManager.checkDailyLoggingReminder(transactions);

      expect(received).toHaveLength(0);

      unsub();
    });
  });

  describe('checkPlannedTransactions', () => {
    beforeAll(() => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2026-05-31T12:00:00.000Z'));
    });

    afterAll(() => {
      jest.useRealTimers();
    });

    it('should trigger info alert when transactions are due today', () => {
      const received: AppNotification[] = [];
      const unsub = notificationManager.subscribe((n) => received.push(n));

      const transactions = [
        { date: '2026-05-31T08:00:00.000Z', type: 'expense', amount: 2000, note: 'Rent' },
        { date: '2026-05-31T09:00:00.000Z', type: 'expense', amount: 500, note: 'Insurance' },
      ];

      notificationManager.checkPlannedTransactions(transactions);

      expect(received).toHaveLength(1);
      expect(received[0].type).toBe('info');
      expect(received[0].title).toBe('UPCOMING BILL REMINDER');
      expect(received[0].message).toContain('2'); // 2 scheduled

      unsub();
    });

    it('should NOT trigger when no transactions are due today', () => {
      const received: AppNotification[] = [];
      const unsub = notificationManager.subscribe((n) => received.push(n));

      const transactions = [
        { date: '2026-05-29T10:00:00.000Z', type: 'expense', amount: 100 },
      ];

      notificationManager.checkPlannedTransactions(transactions);

      expect(received).toHaveLength(0);

      unsub();
    });
  });

  describe('checkMonthlySummary', () => {
    it('should trigger monthly recap on the 1st of the month', () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2026-06-01T12:00:00.000Z')); // June 1st

      const received: AppNotification[] = [];
      const unsub = notificationManager.subscribe((n) => received.push(n));

      const transactions = [
        { date: '2026-05-01T10:00:00.000Z', type: 'income', amount: 45000 },
        { date: '2026-05-15T10:00:00.000Z', type: 'expense', amount: 12000 },
        { date: '2026-05-20T10:00:00.000Z', type: 'expense', amount: 8000 },
      ];

      notificationManager.checkMonthlySummary(transactions);

      expect(received).toHaveLength(1);
      expect(received[0].type).toBe('success');
      expect(received[0].title).toContain('MAY');
      expect(received[0].message).toContain('45,000'); // Income
      expect(received[0].message).toContain('20,000'); // Expenses

      unsub();
      jest.useRealTimers();
    });

    it('should NOT trigger when previous month has no transactions', () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2026-06-01T12:00:00.000Z'));

      const received: AppNotification[] = [];
      const unsub = notificationManager.subscribe((n) => received.push(n));

      const transactions = [
        { date: '2026-04-15T10:00:00.000Z', type: 'expense', amount: 500 }, // April, not May
      ];

      notificationManager.checkMonthlySummary(transactions);

      expect(received).toHaveLength(0);

      unsub();
      jest.useRealTimers();
    });
  });
});
