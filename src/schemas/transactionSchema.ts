import { z } from 'zod';
import { CategoryType } from '../services/storage';

export const CATEGORY_TYPES: [CategoryType, ...CategoryType[]] = [
  'Food',
  'Travel',
  'Shopping',
  'Bills',
  'Salary',
  'Entertainment',
];

export const transactionSchema = z.object({
  amount: z
    .string()
    .min(1, 'Amount is required')
    .refine((val) => {
      const parsed = Number(val.trim().replace(/,/g, '.'));
      return !isNaN(parsed) && parsed > 0;
    }, 'Amount must be a positive number')
    .refine((val) => {
      const parsed = Number(val.trim().replace(/,/g, '.'));
      return parsed <= 99999999;
    }, 'Amount cannot exceed ₹99,999,999'),
  type: z.enum(['income', 'expense']),
  category: z.enum(CATEGORY_TYPES),
  date: z
    .date({
      message: 'Invalid date selected',
    }),
  note: z
    .string()
    .trim()
    .min(1, 'Note or merchant name is required')
    .max(100, 'Note must not exceed 100 characters'),
});

export type TransactionFormData = z.infer<typeof transactionSchema>;
