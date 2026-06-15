// src/services/storage.ts

import AsyncStorage from '@react-native-async-storage/async-storage';

export type CategoryType = 'Food' | 'Travel' | 'Shopping' | 'Bills' | 'Salary' | 'Entertainment';

export interface Transaction {
  id: string;
  amount: number;
  type: 'income' | 'expense';
  category: CategoryType;
  date: string; // ISO String
  note: string;
}

const TRANSACTIONS_KEY = '@expense_tracker:transactions_v2';
const THEME_KEY = '@expense_tracker:theme_mode';

// Category meta details with modern fintech color values and visual descriptors
export interface CategoryMeta {
  name: CategoryType;
  color: string;
  icon: string;
}

export const CATEGORIES: Record<CategoryType, CategoryMeta> = {
  Food: { name: 'Food', color: '#FF9F43', icon: 'food' },
  Travel: { name: 'Travel', color: '#45AAF2', icon: 'airplane' },
  Shopping: { name: 'Shopping', color: '#FD9644', icon: 'cart' },
  Bills: { name: 'Bills', color: '#2ED573', icon: 'file-document' },
  Salary: { name: 'Salary', color: '#10AC84', icon: 'cash' },
  Entertainment: { name: 'Entertainment', color: '#A55EEA', icon: 'popcorn' },
};

// Seed/Mock Data for the first launch to create an instant premium dashboard experience
const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: 'mock-1',
    amount: 45000,
    type: 'income',
    category: 'Salary',
    date: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString(),
    note: 'Monthly salary credit',
  },
  {
    id: 'mock-2',
    amount: 1500,
    type: 'expense',
    category: 'Food',
    date: new Date(new Date().setDate(new Date().getDate() - 2)).toISOString(),
    note: 'Dinner at gourmet lounge',
  },
  {
    id: 'mock-3',
    amount: 3200,
    type: 'expense',
    category: 'Shopping',
    date: new Date(new Date().setDate(new Date().getDate() - 3)).toISOString(),
    note: 'Fintech themed sneakers',
  },
  {
    id: 'mock-4',
    amount: 2400,
    type: 'expense',
    category: 'Bills',
    date: new Date(new Date().setDate(new Date().getDate() - 4)).toISOString(),
    note: 'Broadband optical fiber bill',
  },
  {
    id: 'mock-5',
    amount: 800,
    type: 'expense',
    category: 'Travel',
    date: new Date(new Date().setDate(new Date().getDate() - 5)).toISOString(),
    note: 'App-based cab ride',
  },
  {
    id: 'mock-6',
    amount: 1200,
    type: 'expense',
    category: 'Entertainment',
    date: new Date(new Date().setDate(new Date().getDate() - 6)).toISOString(),
    note: 'OTT yearly subscriptions',
  },
];

export const storage = {
  /**
   * Save theme mode
   */
  async saveThemeMode(isDark: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch (e) {
      console.error('Failed to save theme mode:', e);
    }
  },

  /**
   * Get theme mode - returns null if no preference was saved
   */
  async getThemeMode(): Promise<boolean | null> {
    try {
      const mode = await AsyncStorage.getItem(THEME_KEY);
      if (mode === null) return null;
      return mode === 'dark';
    } catch (e) {
      console.error('Failed to get theme mode:', e);
      return null;
    }
  },

  /**
   * Get all transactions
   */
  async getTransactions(): Promise<Transaction[]> {
    try {
      const data = await AsyncStorage.getItem(TRANSACTIONS_KEY);
      if (data) {
        return JSON.parse(data);
      }
      // Seed with mock data on first load to show premium UI state immediately
      await AsyncStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(MOCK_TRANSACTIONS));
      return MOCK_TRANSACTIONS;
    } catch (e) {
      console.error('Failed to fetch transactions:', e);
      return [];
    }
  },

  /**
   * Save all transactions
   */
  async saveTransactions(transactions: Transaction[]): Promise<void> {
    try {
      await AsyncStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
    } catch (e) {
      console.error('Failed to save transactions:', e);
    }
  },

  /**
   * Add a transaction
   */
  async addTransaction(tx: Omit<Transaction, 'id'>): Promise<Transaction> {
    const transactions = await this.getTransactions();
    const newTx: Transaction = {
      ...tx,
      id: Math.random().toString(36).substring(2, 9),
    };
    transactions.unshift(newTx);
    await this.saveTransactions(transactions);
    return newTx;
  },

  /**
   * Delete a transaction
   */
  async deleteTransaction(id: string): Promise<void> {
    const transactions = await this.getTransactions();
    const filtered = transactions.filter(t => t.id !== id);
    await this.saveTransactions(filtered);
  },

  /**
   * Edit a transaction
   */
  async editTransaction(updated: Transaction): Promise<Transaction> {
    const transactions = await this.getTransactions();
    const index = transactions.findIndex(t => t.id === updated.id);
    if (index === -1) throw new Error('Transaction not found');
    const newTx = { ...transactions[index], ...updated };
    transactions[index] = newTx;
    await this.saveTransactions(transactions);
    return newTx;
  },
};
