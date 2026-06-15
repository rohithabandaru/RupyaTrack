// src/store/trackerStore.ts

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { storage, Transaction } from '../services/storage';
import { authService, TrackerUser, db } from '../services/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { getDashboardStats, getRealTransactions } from '../utils/analyticsUtils';
import { enqueue } from '../services/syncQueue';

interface TrackerState {
    transactions: Transaction[];
    summary: { balance: number; income: number; expense: number };
    user: TrackerUser | null;
    isAppLocked: boolean;
    isDarkMode: boolean;
    budgets: Record<string, number>;
    isLoading: boolean;

    // Actions
    loadTransactions: () => Promise<void>;
    addTransaction: (tx: Omit<Transaction, 'id'>) => Promise<Transaction>;
    deleteTransaction: (id: string) => Promise<void>;
    editTransaction: (tx: Transaction) => Promise<Transaction>;
    // other existing methods unchanged
    setUser: (user: TrackerUser | null) => void;
    setAppLocked: (locked: boolean) => void;
    toggleTheme: (isDark: boolean) => Promise<void>;
    setLoading: (loading: boolean) => void;
    fetchAndUpdateUserProfile: (uid: string) => Promise<void>;
    clearLocalCache: () => Promise<void>;
    setCategoryBudget: (category: string, amount: number) => Promise<void>;
    loadBudgets: () => Promise<void>;
}

export const useTrackerStore = create<TrackerState>((set, get) => ({
    transactions: [],
    summary: { balance: 0, income: 0, expense: 0 },
    user: null,
    isAppLocked: false,
    isDarkMode: false,
    budgets: {},
    isLoading: true,

    loadTransactions: async () => {
        try {
            const txs = await storage.getTransactions();
            const realTxs = getRealTransactions(txs);
            const sum = getDashboardStats(realTxs);
            set({ transactions: txs, summary: sum });
            await get().loadBudgets();
        } catch (e) {
            console.error('[trackerStore] Failed to load transactions:', e);
        }
    },

    addTransaction: async (tx) => {
        // Optimistically add transaction locally via storage
        const newTx = await storage.addTransaction(tx);
        set(state => {
            const updatedTxs = [newTx, ...state.transactions];
            const realTxs = getRealTransactions(updatedTxs);
            const sum = getDashboardStats(realTxs);
            return { transactions: updatedTxs, summary: sum };
        });
        // Enqueue for offline sync if needed
        const user = get().user;
        if (user && authService.isFirebaseActive() && db) {
            try {
                const userDocRef = doc(db, 'users', user.uid);
                await setDoc(doc(userDocRef, 'transactions', newTx.id), newTx, { merge: true });
            } catch {
                await enqueue({ type: 'editTransaction', uid: user.uid, transaction: newTx });
            }
        }
        return newTx;
    },
    editTransaction: async (tx) => {
        // Optimistically update transaction locally via storage
        const updatedTx = await storage.editTransaction(tx);
        set(state => {
          const updatedTxs = state.transactions.map(t => t.id === tx.id ? updatedTx : t);
          const realTxs = getRealTransactions(updatedTxs);
          const sum = getDashboardStats(realTxs);
          return { transactions: updatedTxs, summary: sum };
        });
        // Enqueue for offline sync if needed
        const user = get().user;
        if (user && authService.isFirebaseActive() && db) {
          try {
            const userDocRef = doc(db, 'users', user.uid);
            await setDoc(doc(userDocRef, 'transactions', tx.id), tx, { merge: true });
          } catch {
            await enqueue({ type: 'editTransaction', uid: user.uid, transaction: tx });
          }
        }
        return updatedTx;
      },

    deleteTransaction: async (id) => {
        // Optimistically remove transaction and recalc summary
        await storage.deleteTransaction(id);
        set(state => {
            const updatedTxs = state.transactions.filter(t => t.id !== id);
            const realTxs = getRealTransactions(updatedTxs);
            const sum = getDashboardStats(realTxs);
            return { transactions: updatedTxs, summary: sum };
        });
    },

    setUser: (user) => {
        set({ user });
        if (user) {
            AsyncStorage.setItem('@expense_tracker:cached_user', JSON.stringify(user)).catch(() => { });
        } else {
            AsyncStorage.removeItem('@expense_tracker:cached_user').catch(() => { });
            set({ budgets: {} });
        }
    },

    setAppLocked: (locked) => set({ isAppLocked: locked }),

    toggleTheme: async (isDark) => {
        // Persist theme before updating UI to avoid mismatch on failure
        await storage.saveThemeMode(isDark);
        set({ isDarkMode: isDark });
    },

    setLoading: (loading) => set({ isLoading: loading }),

    fetchAndUpdateUserProfile: async (uid) => {
        if (authService.isFirebaseActive() && db) {
            try {
                const userDocRef = doc(db, 'users', uid);
                const userSnap = await getDoc(userDocRef);
                if (userSnap.exists()) {
                    const userData = userSnap.data();
                    if (userData) {
                        set((state) => {
                            if (state.user && state.user.uid === uid) {
                                const updatedUser = {
                                    ...state.user,
                                    displayName: userData.displayName || state.user.displayName,
                                    photoURL: userData.photoURL !== undefined ? userData.photoURL : state.user.photoURL,
                                };
                                AsyncStorage.setItem('@expense_tracker:cached_user', JSON.stringify(updatedUser)).catch(() => { });
                                return { user: updatedUser };
                            }
                            return {};
                        });
                    }
                }
            } catch (err) {
                console.warn('[trackerStore] Failed to fetch full name from Firestore:', err);
            }
        }
    },

    clearLocalCache: async () => {
        await storage.saveTransactions([]);
        set({ transactions: [], summary: { balance: 0, income: 0, expense: 0 }, budgets: {} });
        await AsyncStorage.removeItem('@expense_tracker:budgets');
    },

    loadBudgets: async () => {
        try {
            const stored = await AsyncStorage.getItem('@expense_tracker:budgets');
            let budgetsObj: Record<string, number> = stored ? JSON.parse(stored) : {};

            const user = get().user;
            if (user && authService.isFirebaseActive() && db) {
                const userDocRef = doc(db, 'users', user.uid);
                const userSnap = await getDoc(userDocRef);
                if (userSnap.exists()) {
                    const userData = userSnap.data();
                    if (userData && userData.budgets) {
                        budgetsObj = { ...budgetsObj, ...userData.budgets };
                        await AsyncStorage.setItem('@expense_tracker:budgets', JSON.stringify(budgetsObj));
                    }
                }
            }
            set({ budgets: budgetsObj });
        } catch (e) {
            console.error('[trackerStore] Failed to load budgets:', e);
        }
    },

    setCategoryBudget: async (category, amount) => {
        try {
            const budgetsObj = { ...get().budgets, [category]: amount };
            set({ budgets: budgetsObj });
            await AsyncStorage.setItem('@expense_tracker:budgets', JSON.stringify(budgetsObj));

            const user = get().user;
            if (user && authService.isFirebaseActive() && db) {
                const userDocRef = doc(db, 'users', user.uid);
                await setDoc(userDocRef, { budgets: budgetsObj }, { merge: true });
            }
        } catch (e) {
            console.error('[trackerStore] Failed to save budget:', e);
        }
    },
}));
// Selector hooks for fine‑grained subscriptions
export const useTransactions = () => useTrackerStore(state => state.transactions);
export const useSummary = () => useTrackerStore(state => state.summary);
export const useBudgets = () => useTrackerStore(state => state.budgets);
export const useIsAppLocked = () => useTrackerStore(state => state.isAppLocked);
export const useIsDarkMode = () => useTrackerStore(state => state.isDarkMode);
export const useUser = () => useTrackerStore(state => state.user);
export const useLoading = () => useTrackerStore(state => state.isLoading);
