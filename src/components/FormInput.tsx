// src/components/FormInput.tsx

import React, { useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  TouchableOpacity, 
  TextInputProps,
} from 'react-native';
import { useController } from 'react-hook-form';
import { CustomIcon, IconType } from './CustomIcon';
import { useTheme } from '../theme/ThemeContext';
import { spacing, fontSizes } from '../theme/theme';

interface FormInputProps extends Omit<TextInputProps, 'value' | 'onChangeText'> {
  name: string;
  control: any;
  label: string;
  iconName?: IconType;
  isPassword?: boolean;
}

export const FormInput: React.FC<FormInputProps> = ({
  name,
  control,
  label,
  iconName,
  isPassword = false,
  ...textInputProps
}) => {
  const { theme } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    field: { onChange, onBlur, value },
    fieldState: { error }
  } = useController({
    name,
    control,
    defaultValue: '',
  });

  const hasError = !!error;

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: theme.textMuted }]}>
        {label.toUpperCase()}
      </Text>
      
      <View 
        style={[
          styles.inputWrapper, 
          { 
            borderColor: hasError 
              ? theme.expense 
              : isFocused 
                ? theme.primary 
                : theme.border, 
            backgroundColor: theme.background 
          }
        ]}
      >
        {iconName && (
          <View style={styles.leftIcon}>
            <CustomIcon 
              name={iconName} 
              color={hasError ? theme.expense : isFocused ? theme.primary : theme.textMuted} 
              size={18} 
            />
          </View>
        )}

        <TextInput
          style={[styles.input, { color: theme.text }]}
          value={value}
          onChangeText={onChange}
          onBlur={() => {
            onBlur();
            setIsFocused(false);
          }}
          onFocus={() => setIsFocused(true)}
          secureTextEntry={isPassword && !showPassword}
          placeholderTextColor={theme.textMuted}
          accessibilityLabel={`${label} input field`}
          accessibilityHint={error?.message}
          {...textInputProps}
        />

        {isPassword && (
          <TouchableOpacity 
            onPress={() => setShowPassword(!showPassword)}
            style={styles.eyeIcon}
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            accessibilityRole="button"
          >
            <CustomIcon 
              name={showPassword ? 'eye-off' : 'eye'} 
              color={theme.primary} 
              size={20} 
            />
          </TouchableOpacity>
        )}
      </View>

      {hasError && (
        <Text style={[styles.errorText, { color: theme.expense }]} accessibilityRole="alert">
          {error?.message}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
    width: '100%',
  },
  label: {
    fontSize: fontSizes.xs - 2,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: spacing.sm,
  },
  inputWrapper: {
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  leftIcon: {
    marginRight: spacing.sm - 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: fontSizes.sm + 1,
    fontWeight: '600',
    paddingVertical: 0,
  },
  eyeIcon: {
    padding: spacing.xs,
  },
  errorText: {
    fontSize: fontSizes.xs - 2,
    fontWeight: '700',
    marginTop: spacing.xs,
    marginLeft: spacing.xs,
  },
});

export default FormInput;
