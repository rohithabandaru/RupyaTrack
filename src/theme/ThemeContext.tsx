// src/theme/ThemeContext.tsx

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useColorScheme } from 'react-native';
import { storage } from '../services/storage';
import {
  lightTheme,
  darkTheme,
  paperLightTheme,
  paperDarkTheme,
  ThemeColors,
} from './theme';

interface ThemeContextValue {
  isDarkMode: boolean;
  theme: ThemeColors;
  paperTheme: typeof paperLightTheme | typeof paperDarkTheme;
  toggleTheme: (val: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  isDarkMode: false,
  theme: lightTheme,
  paperTheme: paperLightTheme,
  toggleTheme: () => {},
});

export const useTheme = () => useContext(ThemeContext);

interface ThemeProviderProps {
  children: React.ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const systemScheme = useColorScheme();
  const [isDarkMode, setIsDarkMode] = useState(systemScheme === 'dark');
  const [initialized, setInitialized] = useState(false);

  // Load saved theme preference on mount
  useEffect(() => {
    const loadTheme = async () => {
      const savedDark = await storage.getThemeMode();
      if (savedDark !== null) {
        setIsDarkMode(savedDark);
      } else {
        setIsDarkMode(systemScheme === 'dark');
      }
      setInitialized(true);
    };
    loadTheme();
  }, [systemScheme]);

  // If no saved preference and system scheme changes, follow the system
  useEffect(() => {
    if (initialized) {
      // Only follow system if user hasn't explicitly set a preference
      // This is handled by the initial load; subsequent system changes
      // won't override an explicit user choice
    }
  }, [systemScheme, initialized]);

  const toggleTheme = useCallback(async (val: boolean) => {
    setIsDarkMode(val);
    await storage.saveThemeMode(val);
  }, []);

  const theme = isDarkMode ? darkTheme : lightTheme;
  const paperTheme = isDarkMode ? paperDarkTheme : paperLightTheme;

  return (
    <ThemeContext.Provider value={{ isDarkMode, theme, paperTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export default ThemeContext;
