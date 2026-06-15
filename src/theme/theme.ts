// src/theme/theme.ts

import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';

export interface ThemeColors {
  primary: string;
  primaryGradient: string[];
  secondary: string;
  background: string;
  surface: string;
  card: string;
  text: string;
  textMuted: string;
  income: string;
  incomeLight: string;
  expense: string;
  expenseLight: string;
  border: string;
  glow: string;
  accent: string;
  cardShadow: {
    shadowColor: string;
    shadowOffset: { width: number; height: number };
    shadowOpacity: number;
    shadowRadius: number;
    elevation: number;
  };
}

export const lightTheme: ThemeColors = {
  primary: '#6C63FF',
  primaryGradient: ['#6C63FF', '#3F37C9'],
  secondary: '#4CC9F0',
  background: '#F8F9FA',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  text: '#1E1E24',
  textMuted: '#7F8C8D',
  income: '#2ECC71',
  incomeLight: '#E8F8F0',
  expense: '#E74C3C',
  expenseLight: '#FDEDEC',
  border: '#E2E8F0',
  glow: 'rgba(108, 99, 255, 0.1)',
  accent: '#F72585',
  cardShadow: {
    shadowColor: '#1E1E24',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 4,
  },
};

export const darkTheme: ThemeColors = {
  primary: '#8A81FF',
  primaryGradient: ['#8A81FF', '#4CC9F0'],
  secondary: '#4CC9F0',
  background: '#0F0F14',
  surface: '#1A1A22',
  card: '#16161F',
  text: '#F5F6FA',
  textMuted: '#8E8E9F',
  income: '#2ECC71',
  incomeLight: 'rgba(46, 204, 113, 0.1)',
  expense: '#FF5A5F',
  expenseLight: 'rgba(255, 90, 95, 0.1)',
  border: '#2A2A38',
  glow: 'rgba(138, 129, 255, 0.15)',
  accent: '#F72585',
  cardShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
};

// Integrate with React Native Paper themes
export const paperLightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: lightTheme.primary,
    background: lightTheme.background,
    surface: lightTheme.surface,
  },
};

export const paperDarkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: darkTheme.primary,
    background: darkTheme.background,
    surface: darkTheme.surface,
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const fontSizes = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 24,
  xxl: 36,
};
