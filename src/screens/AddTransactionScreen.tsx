// src/screens/AddTransactionScreen.tsx

import React, { useMemo } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  KeyboardAvoidingView, 
  Platform,
  ActivityIndicator,
  Keyboard,
  TouchableWithoutFeedback,
  Modal
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import DateTimePicker from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import { MotiView } from 'moti';

import { RootStackParamList } from '../navigation/AppNavigator';
import { spacing, fontSizes } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import GradientBackground from '../components/GradientBackground';
import { CustomIcon } from '../components/CustomIcon';
import { CategoryGrid } from '../components/CategoryGrid';
import { useTransactionForm } from '../hooks/useTransactionForm';

type NavigationProp = StackNavigationProp<RootStackParamList, 'AddTransaction'>;
type RouteProps = RouteProp<RootStackParamList, 'AddTransaction'>;

export const AddTransactionScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProps>();
  const { isDarkMode: isDark, theme } = useTheme();

  // Unified hook using React Hook Form + Zod resolver + Zustand state persistence
  const {
    amount,
    type,
    category,
    note,
    date,
    isDatePickerVisible,
    isSaving,
    errors,
    setDatePickerVisibility,
    handleAmountChange,
    handleNoteChange,
    handleTypeChange,
    handleCategoryChange,
    handleDateConfirm,
    handleSave,
  } = useTransactionForm({
    initialType: route.params?.type || 'expense',
    transaction: route.params?.transaction,
    onSuccess: () => navigation.goBack(),
  });

  const dynamicStyles = useMemo(() => createStyles(theme), [theme]);

  const formattedDate = useMemo(() => {
    try {
      return format(date, 'MMMM dd, yyyy');
    } catch {
      return format(new Date(), 'MMMM dd, yyyy');
    }
  }, [date]);

  return (
    <GradientBackground theme={theme} isDark={isDark}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          {/* Header Row */}
          <View style={dynamicStyles.headerRow}>
            <TouchableOpacity 
              onPress={() => navigation.goBack()} 
              style={styles.closeBtn}
              disabled={isSaving}
              accessibilityLabel="Go back"
              accessibilityRole="button"
              accessibilityHint="Discards changes and returns to the dashboard"
            >
              <CustomIcon name="back" color={isSaving ? theme.textMuted : theme.text} size={24} />
            </TouchableOpacity>
            <Text style={[dynamicStyles.headerTitle, { color: theme.text }]}>
              {route.params?.transaction ? 'EDIT TRANSACTION' : 'RECORD TRANSACTION'}
            </Text>
            <TouchableOpacity 
              onPress={handleSave} 
              style={styles.saveBtn}
              disabled={isSaving}
              accessibilityLabel="Save transaction details"
              accessibilityRole="button"
              accessibilityState={{ disabled: isSaving }}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color={theme.primary} />
              ) : (
                <Text style={[styles.saveText, { color: theme.primary }]}>SAVE</Text>
              )}
            </TouchableOpacity>
          </View>

          <ScrollView 
            contentContainerStyle={styles.scrollContent} 
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Amount Card with Premium Entry Animation */}
            <MotiView
              from={{ opacity: 0, scale: 0.9, translateY: -20 }}
              animate={{ opacity: 1, scale: 1, translateY: 0 }}
              transition={{ type: 'spring', damping: 15 }}
              style={dynamicStyles.amountCard}
            >
              <Text style={[styles.amountMuted, { color: theme.textMuted }]}>
                ENTER TRANSACTION AMOUNT
              </Text>
              <View style={styles.amountInputRow}>
                <Text style={[styles.currencySymbol, { color: theme.text }]} importantForAccessibility="no">₹</Text>
                <TextInput
                  style={[styles.amountInput, { color: theme.text }]}
                  placeholder="0.00"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="decimal-pad"
                  value={amount}
                  onChangeText={handleAmountChange}
                  editable={!isSaving}
                  autoFocus
                  accessibilityLabel="Transaction amount in Rupees"
                  accessibilityHint="Input transaction value"
                />
              </View>
              {errors.amount && (
                <Text style={styles.errorText} accessibilityRole="alert">
                  {errors.amount.message}
                </Text>
              )}

              {/* Income/Expense Segmented Control */}
              <View style={dynamicStyles.segmentedWrapper}>
                <TouchableOpacity
                  onPress={() => handleTypeChange('expense')}
                  style={[
                    styles.segmentButton,
                    type === 'expense' && dynamicStyles.segmentButtonActiveExpense
                  ]}
                  disabled={isSaving}
                  accessibilityLabel="Expense type selected"
                  accessibilityRole="radio"
                  accessibilityState={{ checked: type === 'expense', disabled: isSaving }}
                >
                  <Text 
                    style={[
                      styles.segmentText, 
                      type === 'expense' ? dynamicStyles.expenseText : dynamicStyles.mutedText
                    ]}
                  >
                    DEBIT (EXPENSE)
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  onPress={() => handleTypeChange('income')}
                  style={[
                    styles.segmentButton,
                    type === 'income' && dynamicStyles.segmentButtonActiveIncome
                  ]}
                  disabled={isSaving}
                  accessibilityLabel="Income type selected"
                  accessibilityRole="radio"
                  accessibilityState={{ checked: type === 'income', disabled: isSaving }}
                >
                  <Text 
                    style={[
                      styles.segmentText, 
                      type === 'income' ? dynamicStyles.incomeText : dynamicStyles.mutedText
                    ]}
                  >
                    CREDIT (INCOME)
                  </Text>
                </TouchableOpacity>
              </View>
            </MotiView>

            {/* Form Section with Staggered Fade-in Animations */}
            <View style={styles.formSection}>
              
              {/* Note / Merchant Input */}
              <MotiView
                from={{ opacity: 0, translateY: 15 }}
                animate={{ opacity: 1, translateY: 0 }}
                transition={{ type: 'timing', duration: 400, delay: 100 }}
                style={styles.formGroup}
              >
                <Text style={[styles.formLabel, { color: theme.textMuted }]}>MERCHANT / NOTES</Text>
                <View style={dynamicStyles.inputWrapper}>
                  <CustomIcon name="note" color={theme.textMuted} size={18} />
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    placeholder="e.g. Starbucks, Rent, Salary Dividend"
                    placeholderTextColor={theme.textMuted}
                    value={note}
                    onChangeText={handleNoteChange}
                    editable={!isSaving}
                    maxLength={100}
                    returnKeyType="done"
                    accessibilityLabel="Merchant or note"
                  />
                </View>
                {errors.note && (
                  <Text style={styles.errorText} accessibilityRole="alert">
                    {errors.note.message}
                  </Text>
                )}
              </MotiView>

              {/* Date Input Card Trigger */}
              <MotiView
                from={{ opacity: 0, translateY: 15 }}
                animate={{ opacity: 1, translateY: 0 }}
                transition={{ type: 'timing', duration: 400, delay: 200 }}
                style={styles.formGroup}
              >
                <Text style={[styles.formLabel, { color: theme.textMuted }]}>TRANSACTION DATE</Text>
                <TouchableOpacity 
                  onPress={() => {
                    Keyboard.dismiss();
                    setDatePickerVisibility(true);
                  }}
                  style={dynamicStyles.inputWrapper}
                  disabled={isSaving}
                  accessibilityLabel="Transaction date"
                  accessibilityRole="button"
                  accessibilityHint="Launches date selector modal"
                >
                  <CustomIcon name="calendar" color={theme.textMuted} size={18} />
                  <View style={styles.dateTextContainer}>
                    <Text style={[styles.input, dynamicStyles.dateInputText]}>
                      {formattedDate}
                    </Text>
                  </View>
                </TouchableOpacity>
                {errors.date && (
                  <Text style={styles.errorText} accessibilityRole="alert">
                    {errors.date.message}
                  </Text>
                )}
              </MotiView>

              {/* High-Performance Category Grid Component */}
              <MotiView
                from={{ opacity: 0, translateY: 15 }}
                animate={{ opacity: 1, translateY: 0 }}
                transition={{ type: 'timing', duration: 400, delay: 300 }}
                style={styles.formGroup}
              >
                <Text style={[styles.formLabel, { color: theme.textMuted }]}>SELECT CATEGORY</Text>
                <CategoryGrid
                  selectedCategory={category}
                  onSelectCategory={handleCategoryChange}
                  theme={theme}
                />
              </MotiView>

              {/* Save Ledger Button */}
              <MotiView
                from={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'timing', duration: 400, delay: 400 }}
              >
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleSave}
                  style={[
                    styles.saveActionBtn, 
                    { backgroundColor: isSaving ? theme.border : theme.primary }
                  ]}
                  disabled={isSaving}
                  accessibilityLabel="Confirm and save transaction"
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isSaving }}
                >
                  {isSaving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.saveActionText}>
                      {route.params?.transaction ? 'CONFIRM & SAVE EDITS' : 'CONFIRM & SAVE TRANSACTION'}
                    </Text>
                  )}
                </TouchableOpacity>
              </MotiView>
            </View>
          </ScrollView>

          {/* DateTimePicker Modals - Native iOS Modal wrapping or simple Android trigger */}
          {Platform.OS === 'ios' ? (
            <Modal
              visible={isDatePickerVisible}
              transparent
              animationType="slide"
              onRequestClose={() => setDatePickerVisibility(false)}
            >
              <View style={styles.iosPickerModalContainer}>
                <View style={[styles.iosPickerContent, { backgroundColor: theme.surface }]}>
                  <View style={[styles.iosPickerHeader, { borderBottomColor: theme.border }]}>
                    <TouchableOpacity onPress={() => setDatePickerVisibility(false)}>
                      <Text style={[styles.iosDoneText, { color: theme.primary }]}>Done</Text>
                    </TouchableOpacity>
                  </View>
                  <DateTimePicker
                    value={date}
                    mode="date"
                    display="spinner"
                    onChange={(_, selectedDate) => {
                      if (selectedDate) handleDateConfirm(selectedDate);
                    }}
                    themeVariant={isDark ? 'dark' : 'light'}
                  />
                </View>
              </View>
            </Modal>
          ) : (
            isDatePickerVisible && (
              <DateTimePicker
                value={date}
                mode="date"
                display="default"
                onChange={(event, selectedDate) => {
                  if (event.type === 'set' && selectedDate) {
                    handleDateConfirm(selectedDate);
                  } else {
                    setDatePickerVisibility(false);
                  }
                }}
              />
            )
          )}
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },
  closeBtn: {
    padding: spacing.xs,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 44,
    minHeight: 44,
  },
  saveBtn: {
    padding: spacing.xs,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 44,
    minHeight: 44,
  },
  saveText: {
    fontSize: fontSizes.sm,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  scrollContent: {
    paddingBottom: spacing.xl,
  },
  amountMuted: {
    fontSize: fontSizes.xs - 3,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    width: '100%',
  },
  currencySymbol: {
    fontSize: fontSizes.xxl + 4,
    fontWeight: '800',
    marginRight: 4,
  },
  amountInput: {
    fontSize: fontSizes.xxl + 4,
    fontWeight: '800',
    minWidth: 120,
    textAlign: 'left',
    padding: 0,
  },
  segmentButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  segmentText: {
    fontSize: fontSizes.xs - 2,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  formSection: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },
  formGroup: {
    marginBottom: spacing.md + 4,
  },
  formLabel: {
    fontSize: fontSizes.xs - 2,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: spacing.sm,
  },
  input: {
    flex: 1,
    height: '100%',
    marginLeft: spacing.sm,
    fontSize: fontSizes.sm,
    fontWeight: '600',
  },
  dateTextContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  saveActionBtn: {
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    minHeight: 48,
  },
  saveActionText: {
    color: '#FFFFFF',
    fontSize: fontSizes.sm,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  errorText: {
    color: '#FF4757',
    fontSize: fontSizes.xs - 2,
    fontWeight: '700',
    marginTop: spacing.xs,
    marginLeft: spacing.xs,
  },
  iosPickerModalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  iosPickerContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 40,
    paddingHorizontal: spacing.md,
  },
  iosPickerHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  iosDoneText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
  },
});

const createStyles = (theme: any) => StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: Platform.OS === 'ios' ? spacing.sm : spacing.md + 10,
    paddingBottom: spacing.sm,
  },
  headerTitle: {
    fontSize: fontSizes.xs - 1,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  amountCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderRadius: 24,
    borderWidth: 1,
    padding: spacing.lg,
    alignItems: 'center',
    backgroundColor: theme.surface,
    borderColor: theme.border,
  },
  segmentedWrapper: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 16,
    padding: 4,
    width: '100%',
    height: 52,
    marginTop: spacing.md,
    backgroundColor: theme.background,
    borderColor: theme.border,
  },
  inputWrapper: {
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    backgroundColor: theme.surface,
    borderColor: theme.border,
  },
  segmentButtonActiveExpense: {
    backgroundColor: theme.expenseLight,
    borderRadius: 12,
  },
  segmentButtonActiveIncome: {
    backgroundColor: theme.incomeLight,
    borderRadius: 12,
  },
  expenseText: {
    color: theme.expense,
  },
  incomeText: {
    color: theme.income,
  },
  mutedText: {
    color: theme.textMuted,
  },
  dateInputText: {
    color: theme.text,
    lineHeight: 52,
  },
});

export default AddTransactionScreen;
