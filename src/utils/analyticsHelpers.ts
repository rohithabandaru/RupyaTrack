// src/utils/analyticsHelpers.ts

import { Transaction } from '../services/storage';

// Enrich a transaction with a numeric timestamp (ms since epoch)
export const enrichWithTimestamp = (tx: Transaction) => ({
  ...tx,
  _ts: new Date(tx.date).getTime(),
});

// Single‑pass scan for expense‑only aggregates
export const scanExpenses = (transactions: Transaction[]) => {
  const catMap: Record<string, number> = {};
  let total = 0;
  let highest = 0;

  transactions.forEach(t => {
    if (t.type !== 'expense') return;
    total += t.amount;
    highest = Math.max(highest, t.amount);
    catMap[t.category] = (catMap[t.category] ?? 0) + t.amount;
  });

  return { total, highest, catMap };
};

// Clamp a savings‑rate to the range [-100, 100]
export const sanitizeSavingsRate = (rate: number) =>
  Math.max(-100, Math.min(100, rate));

// Consistent number formatting (no fractional part by default)
export const fmtNumber = (n: number, opts = { maximumFractionDigits: 0 }) =>
  n.toLocaleString(undefined, opts);
