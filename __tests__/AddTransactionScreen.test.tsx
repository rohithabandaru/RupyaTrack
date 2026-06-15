// __tests__/AddTransactionScreen.test.tsx

import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { AddTransactionScreen } from '../src/screens/AddTransactionScreen';
import { storage } from '../src/services/storage';
import { transactionSchema } from '../src/schemas/transactionSchema';

// Mock dependencies to focus tests on validation and behavior
const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    goBack: mockGoBack,
  }),
  useRoute: () => ({
    params: { type: 'expense' },
  }),
}));

jest.mock('../src/theme/ThemeContext', () => ({
  useTheme: () => ({
    isDarkMode: false,
    theme: {
      primary: '#10AC84',
      background: '#F1F2F6',
      surface: '#FFFFFF',
      border: '#E4E7EB',
      text: '#2F3542',
      textMuted: '#747D8C',
      income: '#2ED573',
      incomeLight: '#2ED57315',
      expense: '#FF4757',
      expenseLight: '#FF475715',
    },
  }),
}));

jest.mock('../src/components/GradientBackground', () => {
  return ({ children }: { children: React.ReactNode }) => children;
});

jest.mock('@react-native-community/datetimepicker', () => {
  const { View, Button } = require('react-native');
  return ({ onChange }: any) => (
    <View testID="mock-date-picker">
      <Button
        title="Set Mock Date"
        onPress={() => onChange({ type: 'set' }, new Date('2026-05-25'))}
      />
    </View>
  );
});

jest.mock('../src/services/storage', () => ({
  storage: {
    addTransaction: jest.fn().mockResolvedValue({ id: 'tx-123' }),
  },
  CATEGORIES: {
    Food: { name: 'Food', color: '#FF9F43', icon: 'food' },
    Travel: { name: 'Travel', color: '#45AAF2', icon: 'airplane' },
    Shopping: { name: 'Shopping', color: '#FD9644', icon: 'cart' },
    Bills: { name: 'Bills', color: '#2ED573', icon: 'file-document' },
    Salary: { name: 'Salary', color: '#10AC84', icon: 'cash' },
    Entertainment: { name: 'Entertainment', color: '#A55EEA', icon: 'popcorn' },
  },
}));

describe('AddTransactionScreen Schema Validation', () => {
  it('should invalidate an empty amount', () => {
    const result = transactionSchema.safeParse({
      amount: '',
      type: 'expense',
      category: 'Food',
      date: new Date(),
      note: 'Coffee',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('Amount is required');
    }
  });

  it('should invalidate a negative amount', () => {
    const result = transactionSchema.safeParse({
      amount: '-25',
      type: 'expense',
      category: 'Food',
      date: new Date(),
      note: 'Coffee',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('Amount must be a positive number');
    }
  });

  it('should validate a future date (representing upcoming transactions)', () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 5);

    const result = transactionSchema.safeParse({
      amount: '120.50',
      type: 'expense',
      category: 'Food',
      date: futureDate,
      note: 'Coffee',
    });
    expect(result.success).toBe(true);
  });

  it('should validate complete, correct forms successfully', () => {
    const validData = {
      amount: '150.00',
      type: 'expense' as const,
      category: 'Food' as const,
      date: new Date('2026-05-30'),
      note: 'Fine Dining Note',
    };
    const result = transactionSchema.safeParse(validData);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.amount).toBe('150.00');
      expect(result.data.note).toBe('Fine Dining Note');
    }
  });
});

describe('AddTransactionScreen Integration & Interactions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders all core UI elements correctly', () => {
    const { getByPlaceholderText, getByText } = render(
      <AddTransactionScreen />
    );

    expect(getByPlaceholderText('0.00')).toBeTruthy();
    expect(getByPlaceholderText('e.g. Starbucks, Rent, Salary Dividend')).toBeTruthy();
    expect(getByText('RECORD TRANSACTION')).toBeTruthy();
    
    // Segmented Expense defaults
    const expenseSegment = getByText('DEBIT (EXPENSE)');
    expect(expenseSegment).toBeTruthy();
  });

  it('submits correctly on valid inputs and navigates back', async () => {
    const { getByPlaceholderText, getByText } = render(<AddTransactionScreen />);

    const amountInput = getByPlaceholderText('0.00');
    const noteInput = getByPlaceholderText('e.g. Starbucks, Rent, Salary Dividend');
    const saveButton = getByText('CONFIRM & SAVE TRANSACTION');

    // Fill in values
    fireEvent.changeText(amountInput, '450.75');
    fireEvent.changeText(noteInput, 'Premium Grocery Shopping');

    // Submit form
    await act(async () => {
      fireEvent.press(saveButton);
    });

    await waitFor(() => {
      expect(storage.addTransaction).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 450.75,
          note: 'Premium Grocery Shopping',
          type: 'expense',
          category: 'Food',
        })
      );
      expect(mockGoBack).toHaveBeenCalledTimes(1);
    });
  });

  it('prevents multiple rapid submissions with loading state', async () => {
    // Make storage call resolve slowly to simulate database saving
    let resolveSave: any;
    const pendingPromise = new Promise((resolve) => {
      resolveSave = resolve;
    });
    (storage.addTransaction as jest.Mock).mockReturnValue(pendingPromise);

    const { getByPlaceholderText, getByText } = render(<AddTransactionScreen />);

    const amountInput = getByPlaceholderText('0.00');
    const noteInput = getByPlaceholderText('e.g. Starbucks, Rent, Salary Dividend');
    const saveButton = getByText('CONFIRM & SAVE TRANSACTION');

    fireEvent.changeText(amountInput, '100');
    fireEvent.changeText(noteInput, 'Gas bill');

    // Click twice rapidly
    await act(async () => {
      fireEvent.press(saveButton);
      fireEvent.press(saveButton);
    });

    // Check storage called only once
    expect(storage.addTransaction).toHaveBeenCalledTimes(1);

    // Complete saving process
    await act(async () => {
      resolveSave({ id: 'tx-456' });
    });
  });
});
