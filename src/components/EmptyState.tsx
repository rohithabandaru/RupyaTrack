// src/components/EmptyState.tsx

import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { MotiView } from 'moti';
import Svg, { Circle, Path, G } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { spacing, fontSizes } from '../theme/theme';

interface EmptyStateProps {
  title: string;
  description: string;
  iconName?: 'chart' | 'ledger' | 'general';
  actionLabel?: string;
  onActionPress?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  iconName = 'general',
  actionLabel,
  onActionPress,
}) => {
  const { theme } = useTheme();

  const renderGraphic = () => {
    const strokeColor = theme.primary;
    const accentColor = theme.secondary;

    switch (iconName) {
      case 'chart':
        return (
          <Svg width="120" height="120" viewBox="0 0 100 100">
            <G fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <Circle cx="50" cy="50" r="40" stroke={theme.border} strokeWidth="1.5" />
              {/* Animated Chart Lines */}
              <Path d="M25 65l15-15 12 10 23-25" stroke={strokeColor} strokeWidth="3" />
              <Circle cx="25" cy="65" r="4" fill={strokeColor} />
              <Circle cx="40" cy="50" r="4" fill={strokeColor} />
              <Circle cx="52" cy="60" r="4" fill={strokeColor} />
              <Circle cx="75" cy="35" r="4" fill={accentColor} />
              
              {/* Question bubble */}
              <Path d="M70 50c0-6-5-10-10-10s-10 4-10 10c0 4 3 7 7 9v3h6v-3c4-2 7-5 7-9z" fill={theme.border + '30'} />
            </G>
          </Svg>
        );
      case 'ledger':
        return (
          <Svg width="120" height="120" viewBox="0 0 100 100">
            <G fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <Path d="M30 20h40v60H30z" stroke={theme.border} strokeWidth="2" />
              <Path d="M30 35h40M30 50h40M30 65h25" stroke={theme.border} strokeWidth="1.5" />
              {/* Magnifying Glass looking at transactions */}
              <Circle cx="65" cy="65" r="14" stroke={strokeColor} strokeWidth="3" fill={theme.card} />
              <Path d="M75 75l10 10" stroke={strokeColor} strokeWidth="3.5" />
              {/* Small dollar/rupee symbol */}
              <Path d="M62 60v10M60 62h10M60 67h10" stroke={accentColor} strokeWidth="1.5" />
            </G>
          </Svg>
        );
      default:
        return (
          <Svg width="120" height="120" viewBox="0 0 100 100">
            <G fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <Circle cx="50" cy="50" r="35" stroke={theme.border} strokeWidth="2" />
              {/* Abstract safe box lock representing wallet security */}
              <Circle cx="50" cy="50" r="15" stroke={strokeColor} strokeWidth="3" />
              <Path d="M50 15v10M50 75v10M15 50h10M75 50h10" stroke={theme.border} strokeWidth="1.5" />
              <Path d="M50 50l10-10" stroke={accentColor} strokeWidth="2.5" />
            </G>
          </Svg>
        );
    }
  };

  return (
    <MotiView
      from={{ opacity: 0, scale: 0.95, translateY: 15 }}
      animate={{ opacity: 1, scale: 1, translateY: 0 }}
      transition={{ type: 'spring', damping: 15 }}
      style={[
        styles.container,
        {
          backgroundColor: theme.card,
          borderColor: theme.border,
        },
        theme.cardShadow,
      ]}
    >
      <View style={styles.graphicContainer}>{renderGraphic()}</View>

      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      <Text style={[styles.description, { color: theme.textMuted }]}>{description}</Text>

      {actionLabel && onActionPress && (
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onActionPress}
          style={[styles.button, { backgroundColor: theme.primary }]}
        >
          <Text style={styles.buttonText}>{actionLabel.toUpperCase()}</Text>
        </TouchableOpacity>
      )}
    </MotiView>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    borderRadius: 24,
    borderWidth: 1,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  graphicContainer: {
    marginBottom: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: fontSizes.md + 1,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  description: {
    fontSize: fontSizes.sm - 1,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.md,
  },
  button: {
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.lg,
    borderRadius: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: fontSizes.xs - 1,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
});

export default EmptyState;
