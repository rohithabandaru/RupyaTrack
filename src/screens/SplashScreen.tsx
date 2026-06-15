// src/screens/SplashScreen.tsx

import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Animated, Dimensions } from 'react-native';
import { spacing, fontSizes, darkTheme } from '../theme/theme';
import Svg, { G, Path } from 'react-native-svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const SplashScreen: React.FC = () => {
  const scaleAnim = useRef(new Animated.Value(0.3)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  // Let's use dark theme colors since splash screen usually looks ultra-premium in deep dark themes
  const theme = darkTheme;

  useEffect(() => {
    // Beautiful bounce and scale in sequence for the logo
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 15,
        friction: 6,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacityAnim, scaleAnim]);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Decorative Orbs */}
      { }
      <View style={[styles.orb, styles.orbTopLeft, { backgroundColor: theme.primary }]} />
      { }
      <View style={[styles.orb, styles.orbBottomRight, { backgroundColor: theme.secondary }]} />

      <Animated.View style={[styles.logoContainer, { opacity: opacityAnim, transform: [{ scale: scaleAnim }] }]}>
        <View style={[styles.logoOutline, { borderColor: theme.border, shadowColor: theme.primary }]}>
          {/* Custom Glowing SVG Logo */}
          <Svg width="80" height="80" viewBox="0 0 24 24">
            <G fill="none" stroke={theme.primary} strokeWidth="1.5">
              {/* Geometric outer hexagon representing finance security */}
              <Path d="M12 2L2 7v10l10 5 10-5V7L12 2z" />
              {/* Dynamic curved arrows for cashflows */}
              <Path d="M12 6v12M9 9l3-3 3 3M15 15l-3 3-3-3" stroke={theme.secondary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </G>
          </Svg>
        </View>

        <Text style={[styles.appName, { color: theme.text }]}>
          Rupya<Text style={{ color: theme.primary }}>Track</Text>
        </Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          THE FUTURE OF SMART WEALTH
        </Text>
      </Animated.View>

      <Text style={[styles.footerText, { color: theme.textMuted }]}>
        SECURELY LINKED WITH FIREBASE & CLIENT-ASYNC
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  orb: {
    position: 'absolute',
    width: SCREEN_WIDTH * 0.9,
    height: SCREEN_WIDTH * 0.9,
    borderRadius: SCREEN_WIDTH * 0.45,
  },
  orbTopLeft: {
    top: -100,
    left: -100,
    opacity: 0.15,
  },
  orbBottomRight: {
    bottom: -100,
    right: -100,
    opacity: 0.15,
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoOutline: {
    width: 130,
    height: 130,
    borderRadius: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(26, 26, 34, 0.6)',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 10,
    marginBottom: spacing.lg,
  },
  appName: {
    fontSize: fontSizes.xxl - 4,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  subtitle: {
    fontSize: fontSizes.xs - 2,
    fontWeight: '800',
    letterSpacing: 3,
    marginTop: spacing.sm,
  },
  footerText: {
    position: 'absolute',
    bottom: spacing.xl,
    fontSize: fontSizes.xs - 3,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
});

export default SplashScreen;
