// src/hooks/useTransactionForm.ts

import { useCallback, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTrackerStore } from '../store/trackerStore';
import { CategoryType } from '../services/storage';
import { transactionSchema, TransactionFormData } from '../schemas/transactionSchema';

interface UseTransactionFormProps {
  initialType?: 'income' | 'expense';
  transaction?: import('../services/storage').Transaction;
  onSuccess: () => void;
}

export const useTransactionForm = ({ initialType = 'expense', transaction, onSuccess }: UseTransactionFormProps) => {
  const addTransaction = useTrackerStore((state) => state.addTransaction);
  const editTransaction = useTrackerStore((state) => state.editTransaction);
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting }
  } = useForm<TransactionFormData>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      amount: transaction ? String(transaction.amount) : '',
      type: transaction ? transaction.type : initialType,
      category: transaction ? transaction.category : 'Food',
      note: transaction ? transaction.note : '',
      date: transaction ? new Date(transaction.date) : new Date(),
    }
  });

  // Watch fields for component styling states
  const amount = watch('amount');
  const type = watch('type');
  const category = watch('category');
  const note = watch('note');
  const date = watch('date');

  // Double-tap safety
  const isSavingRef = useRef(false);

  // Clear specific field error or sanitize input
  const handleAmountChange = useCallback((text: string) => {
    // Strip everything except digits and dots
    let sanitized = text.replace(/[^0-9.]/g, '');

    // Prevent leading dot
    if (sanitized.startsWith('.')) {
      sanitized = sanitized.substring(1);
    }

    // Allow only one decimal point
    const parts = sanitized.split('.');
    if (parts.length > 2) {
      sanitized = parts[0] + '.' + parts.slice(1).join('');
    }

    // Limit to 2 decimal places
    if (parts.length === 2 && parts[1].length > 2) {
      sanitized = parts[0] + '.' + parts[1].substring(0, 2);
    }

    // Cap total length
    if (sanitized.length <= 12) {
      setValue('amount', sanitized, { shouldValidate: true });
    }
  }, [setValue]);

  const handleNoteChange = useCallback((text: string) => {
    setValue('note', text, { shouldValidate: true });
  }, [setValue]);

  const handleTypeChange = useCallback((selectedType: 'income' | 'expense') => {
    setValue('type', selectedType);
  }, [setValue]);

  const handleCategoryChange = useCallback((selectedCategory: CategoryType) => {
    setValue('category', selectedCategory);
  }, [setValue]);

  const handleDateConfirm = useCallback((selectedDate: Date) => {
    setDatePickerVisibility(false);
    if (Platform.OS === 'android') {
      requestAnimationFrame(() => {
        setValue('date', selectedDate, { shouldValidate: true });
      });
    } else {
      setValue('date', selectedDate, { shouldValidate: true });
    }
  }, [setValue]);

  const onValidSubmit = useCallback(async (data: TransactionFormData) => {
    if (isSavingRef.current) return;

    try {
      isSavingRef.current = true;

      // Save directly to the Zustand store (handles AsyncStorage + state logic)
      if (transaction) {
        await editTransaction({
          id: transaction.id,
          amount: Number(data.amount.trim().replace(/,/g, '.')),
          type: data.type,
          category: data.category,
          date: data.date.toISOString(),
          note: data.note,
        });
      } else {
        await addTransaction({
          amount: Number(data.amount.trim().replace(/,/g, '.')),
          type: data.type,
          category: data.category,
          date: data.date.toISOString(),
          note: data.note,
        });
      }

      onSuccess();
    } catch (error) {
      isSavingRef.current = false;
      console.error('[useTransactionForm] Failed to save transaction:', error);
      Alert.alert(
        'Transaction Failed',
        'We encountered an error saving your transaction. Please check your data and try again.'
      );
    }
  }, [addTransaction, editTransaction, transaction, onSuccess]);

  const onInvalidSubmit = useCallback((fieldErrors: any) => {
    const errorKeys = Object.keys(fieldErrors);
    if (errorKeys.length > 0) {
      const firstErrorKey = errorKeys[0] as keyof TransactionFormData;
      const firstErrorMessage = fieldErrors[firstErrorKey]?.message;
      if (firstErrorMessage) {
        Alert.alert('Validation Error', firstErrorMessage);
      }
    }
  }, []);

  const handleSave = useCallback(() => {
    handleSubmit(onValidSubmit, onInvalidSubmit)();
  }, [handleSubmit, onValidSubmit, onInvalidSubmit]);

  return {
    control,
    amount,
    type,
    category,
    note,
    date,
    isDatePickerVisible,
    isSaving: isSubmitting || isSavingRef.current,
    errors,
    setDatePickerVisibility,
    handleAmountChange,
    handleNoteChange,
    handleTypeChange,
    handleCategoryChange,
    handleDateConfirm,
    handleSave,
  };
};
