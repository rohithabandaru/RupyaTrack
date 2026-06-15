// src/screens/SignupScreen.tsx

import React, { useMemo, useRef, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView, 
  ActivityIndicator,
  Alert
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MotiView } from 'moti';

import { AuthStackParamList } from '../navigation/AppNavigator';
import { authService } from '../services/firebase';
import { useTrackerStore } from '../store/trackerStore';
import { spacing, fontSizes } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import GradientBackground from '../components/GradientBackground';
import FormInput from '../components/FormInput';

type NavigationProp = StackNavigationProp<AuthStackParamList, 'Signup'>;

const signupSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required'),
  email: z.string().trim().min(1, 'Email is required').email('Please enter a valid email address'),
  password: z.string()
    .min(6, 'Password must be at least 6 characters')
    .refine((val) => /[A-Z]/.test(val), 'Must contain at least one uppercase letter')
    .refine((val) => /[a-z]/.test(val), 'Must contain at least one lowercase letter')
    .refine((val) => /[0-9]/.test(val), 'Must contain at least one number')
    .refine((val) => /[^A-Za-z0-9\s]/.test(val), 'Must contain at least one special character'),
  confirmPassword: z.string().min(1, 'Confirm password is required'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type SignupFormData = z.infer<typeof signupSchema>;

export const SignupScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { isDarkMode: isDark, theme } = useTheme();
  const setUser = useTrackerStore((state) => state.setUser);

  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  const {
    control,
    handleSubmit,
    watch,
    setError,
    formState: { isSubmitting }
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
    }
  });

  const password = watch('password') || '';
  const confirmPassword = watch('confirmPassword') || '';

  // Live password strength validation rules for visual cues
  const passwordChecks = useMemo(() => ({
    minLength: password.length >= 6,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9\s]/.test(password),
  }), [password]);

  const onValidSubmit = async (data: SignupFormData) => {
    try {
      const trackerUser = await authService.signUp(data.email, data.password, data.fullName);
      if (isMounted.current) {
        setUser(trackerUser);
      }
    } catch (error: any) {
      if (isMounted.current) {
        const msg = error.message || 'Failed to create account. Please check parameters.';
        Alert.alert('Signup Failed', msg);
        setError('root', { message: msg });
      }
    }
  };

  const renderCheckItem = (label: string, passed: boolean) => (
    <View style={styles.checkRow} key={label}>
      {/* eslint-disable-next-line react-native/no-inline-styles */}
      <Text style={[styles.checkIcon, { color: passed ? '#2ED573' : theme.textMuted }]}>
        {passed ? '✓' : '○'}
      </Text>
      {/* eslint-disable-next-line react-native/no-inline-styles */}
      <Text style={[styles.checkLabel, { color: passed ? '#2ED573' : theme.textMuted }]}>
        {label}
      </Text>
    </View>
  );

  return (
    <GradientBackground theme={theme} isDark={isDark}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          
          {/* Header Block with Moti fade entry */}
          <MotiView
            from={{ opacity: 0, translateY: -20 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'spring', damping: 15 }}
            style={styles.headerBlock}
          >
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} disabled={isSubmitting}>
              <Text style={[styles.backText, { color: theme.primary }]}>← BACK TO SIGN IN</Text>
            </TouchableOpacity>
            <Text style={[styles.welcomeTitle, { color: theme.text }]}>
              Create account
            </Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>
              Join RupyaTrack today to start tracking your finances
            </Text>
          </MotiView>

          {/* Form Card with spring animation */}
          <MotiView
            from={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', damping: 20, delay: 100 }}
            style={[styles.formContainer, { backgroundColor: theme.surface, borderColor: theme.border }, theme.cardShadow]}
          >
            {/* Full Name Field */}
            <FormInput
              name="fullName"
              control={control}
              label="full name"
              iconName="account"
              autoCapitalize="words"
              editable={!isSubmitting}
            />

            {/* Email Field */}
            <FormInput
              name="email"
              control={control}
              label="email address"
              iconName="account"
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!isSubmitting}
            />

            {/* Password Field */}
            <FormInput
              name="password"
              control={control}
              label="password"
              iconName="file-document"
              isPassword
              autoCapitalize="none"
              editable={!isSubmitting}
            />

            {/* Live Password Restriction Indicators */}
            <View style={[styles.restrictionsBox, { backgroundColor: theme.background, borderColor: theme.border }]}>
              {renderCheckItem('At least 6 characters', passwordChecks.minLength)}
              {renderCheckItem('One uppercase letter (A-Z)', passwordChecks.hasUppercase)}
              {renderCheckItem('One lowercase letter (a-z)', passwordChecks.hasLowercase)}
              {renderCheckItem('One number (0-9)', passwordChecks.hasNumber)}
              {renderCheckItem('One special character (!@#$...)', passwordChecks.hasSpecial)}
            </View>

            {/* Confirm Password Field */}
            <FormInput
              name="confirmPassword"
              control={control}
              label="confirm password"
              iconName="file-document"
              isPassword
              autoCapitalize="none"
              editable={!isSubmitting}
            />

            {/* Passwords Matching Visual Feedback */}
            {confirmPassword.length > 0 && password !== confirmPassword && (
              <Text style={[styles.mismatchText, { color: theme.expense }]}>
                Passwords do not match
              </Text>
            )}
            {confirmPassword.length > 0 && password === confirmPassword && (
              <Text style={styles.matchText}>
                ✓ Passwords match
              </Text>
            )}

            {/* Submit */}
            <TouchableOpacity 
              activeOpacity={0.8} 
              onPress={handleSubmit(onValidSubmit)} 
              disabled={isSubmitting}
              style={styles.submitBtnWrapper}
              accessibilityLabel="Create account"
              accessibilityRole="button"
              accessibilityState={{ disabled: isSubmitting }}
            >
              <View style={[styles.submitBtn, { backgroundColor: theme.primary }]}>
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.submitBtnText}>CREATE ACCOUNT</Text>
                )}
              </View>
            </TouchableOpacity>
          </MotiView>

          {/* Footer Navigation */}
          <MotiView
            from={{ opacity: 0, translateY: 20 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', duration: 400, delay: 200 }}
            style={styles.footerBlock}
          >
            <Text style={[styles.footerPrompt, { color: theme.textMuted }]}>
              Already have an account?{' '}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')} disabled={isSubmitting}>
              <Text style={[styles.footerLink, { color: theme.primary }]}>
                Sign In
              </Text>
            </TouchableOpacity>
          </MotiView>

        </ScrollView>
      </KeyboardAvoidingView>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
    paddingVertical: spacing.xl,
  },
  headerBlock: {
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.xs,
  },
  backBtn: {
    marginBottom: spacing.md,
  },
  backText: {
    fontSize: fontSizes.xs - 1,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  welcomeTitle: {
    fontSize: fontSizes.xl + 4,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: fontSizes.sm,
    lineHeight: 20,
    marginTop: spacing.xs,
    fontWeight: '500',
  },
  formContainer: {
    borderRadius: 28,
    borderWidth: 1,
    padding: spacing.lg,
  },
  restrictionsBox: {
    marginTop: spacing.sm - 2,
    marginBottom: spacing.md,
    padding: spacing.sm + 2,
    borderRadius: 12,
    borderWidth: 1,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  checkIcon: {
    fontSize: fontSizes.xs,
    fontWeight: '800',
    marginRight: 8,
    width: 16,
  },
  checkLabel: {
    fontSize: fontSizes.xs - 1,
    fontWeight: '600',
  },
  mismatchText: {
    fontSize: fontSizes.xs - 1,
    fontWeight: '700',
    marginTop: -spacing.xs,
    marginBottom: spacing.sm,
    marginLeft: 4,
  },
  matchText: {
    fontSize: fontSizes.xs - 1,
    fontWeight: '700',
    marginTop: -spacing.xs,
    marginBottom: spacing.sm,
    marginLeft: 4,
    color: '#2ED573',
  },
  submitBtnWrapper: {
    marginTop: spacing.md,
  },
  submitBtn: {
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: fontSizes.sm,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  footerBlock: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  footerPrompt: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
  },
  footerLink: {
    fontSize: fontSizes.sm,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
});

export default SignupScreen;
