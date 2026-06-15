// src/screens/LoginScreen.tsx

import React, { useRef, useEffect } from 'react';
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

type NavigationProp = StackNavigationProp<AuthStackParamList, 'Login'>;

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export const LoginScreen: React.FC = () => {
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
    setError,
    formState: { isSubmitting }
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    }
  });

  const onValidSubmit = async (data: LoginFormData) => {
    try {
      const trackerUser = await authService.signIn(data.email, data.password);
      if (isMounted.current) {
        setUser(trackerUser);
      }
    } catch (error: any) {
      if (isMounted.current) {
        const msg = error.message || 'Authentication failed. Please check inputs.';
        Alert.alert('Login Failed', msg);
        setError('root', { message: msg });
      }
    }
  };

  return (
    <GradientBackground theme={theme} isDark={isDark}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          
          {/* Header Branding Panel with Moti slide down animation */}
          <MotiView
            from={{ opacity: 0, translateY: -30 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'spring', damping: 15 }}
            style={styles.headerBlock}
          >
            <Text style={[styles.brandLabel, { color: theme.text }]}>
              Rupya<Text style={{ color: theme.primary }}>Track</Text>
            </Text>
            <Text style={[styles.welcomeTitle, { color: theme.text }]}>
              Welcome back
            </Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>
              Enter credentials to securely access your portfolio
            </Text>
          </MotiView>

          {/* Form Container with spring scaling animation */}
          <MotiView
            from={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', damping: 20, delay: 100 }}
            style={[styles.formContainer, { backgroundColor: theme.surface, borderColor: theme.border }, theme.cardShadow]}
          >
            {/* Email Field using FormInput */}
            <FormInput
              name="email"
              control={control}
              label="email address"
              iconName="account"
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!isSubmitting}
            />

            {/* Password Field using FormInput */}
            <FormInput
              name="password"
              control={control}
              label="password"
              iconName="file-document"
              isPassword
              autoCapitalize="none"
              editable={!isSubmitting}
            />

            {/* Submit Button */}
            <TouchableOpacity 
              activeOpacity={0.8} 
              onPress={handleSubmit(onValidSubmit)} 
              disabled={isSubmitting}
              style={styles.submitBtnWrapper}
              accessibilityLabel="Log in"
              accessibilityRole="button"
              accessibilityState={{ disabled: isSubmitting }}
            >
              <View style={[styles.submitBtn, { backgroundColor: theme.primary }]}>
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.submitBtnText}>LOGIN</Text>
                )}
              </View>
            </TouchableOpacity>
          </MotiView>

          {/* Footer Actions with slide up transition */}
          <MotiView
            from={{ opacity: 0, translateY: 20 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', duration: 400, delay: 250 }}
            style={styles.footerBlock}
          >
            <Text style={[styles.footerPrompt, { color: theme.textMuted }]}>
              New to RupyaTrack?{' '}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Signup')} disabled={isSubmitting}>
              <Text style={[styles.footerLink, { color: theme.primary }]}>
                Create an account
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
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.xs,
  },
  brandLabel: {
    fontSize: fontSizes.lg,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: spacing.md,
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

export default LoginScreen;
