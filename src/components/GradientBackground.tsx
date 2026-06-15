// src/components/GradientBackground.tsx

import React from 'react';
import { StyleSheet, View, Dimensions, SafeAreaView, StatusBar } from 'react-native';
import { ThemeColors } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

interface GradientBackgroundProps {
  children: React.ReactNode;
  theme?: ThemeColors;
  isDark?: boolean;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export const GradientBackground: React.FC<GradientBackgroundProps> = ({ children, theme: themeProp, isDark: isDarkProp }) => {
  const themeCtx = useTheme();
  // Use props if provided (backward compat), otherwise use context
  const theme = themeProp || themeCtx.theme;
  const isDark = isDarkProp !== undefined ? isDarkProp : themeCtx.isDarkMode;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />
      
      {/* Mesh Gradient Decorative Glowing Orbs */}
      {isDark ? (
        <>
          <View style={[styles.glowOrb, styles.darkOrb1]} />
          <View style={[styles.glowOrb, styles.darkOrb2]} />
          <View style={[styles.glowOrb, styles.darkOrb3]} />
        </>
      ) : (
        <>
          <View style={[styles.glowOrb, styles.lightOrb1]} />
          <View style={[styles.glowOrb, styles.lightOrb2]} />
        </>
      )}

      {/* Main Content Safe Layout */}
      <SafeAreaView style={styles.safeArea}>
        {children}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  glowOrb: {
    position: 'absolute',
    borderRadius: 999,
  },
  darkOrb1: {
    top: -100,
    left: -100,
    width: SCREEN_WIDTH * 0.9,
    height: SCREEN_WIDTH * 0.9,
    backgroundColor: '#6C63FF',
    opacity: 0.15,
  },
  darkOrb2: {
    bottom: -50,
    right: -100,
    width: SCREEN_WIDTH * 0.9,
    height: SCREEN_WIDTH * 0.9,
    backgroundColor: '#4CC9F0',
    opacity: 0.12,
  },
  darkOrb3: {
    top: SCREEN_HEIGHT * 0.4,
    right: -150,
    width: SCREEN_WIDTH * 0.7,
    height: SCREEN_WIDTH * 0.7,
    backgroundColor: '#F72585',
    opacity: 0.08,
  },
  lightOrb1: {
    top: -150,
    left: -100,
    width: SCREEN_WIDTH * 1.1,
    height: SCREEN_WIDTH * 1.1,
    backgroundColor: '#E8E8FF',
    opacity: 0.7,
  },
  lightOrb2: {
    bottom: -100,
    right: -100,
    width: SCREEN_WIDTH * 0.9,
    height: SCREEN_WIDTH * 0.9,
    backgroundColor: '#E3FAFF',
    opacity: 0.6,
  },
  safeArea: {
    flex: 1,
  },
});
export default GradientBackground;
