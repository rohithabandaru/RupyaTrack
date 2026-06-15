// src/components/FloatingAddButton.tsx

import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ThemeColors, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { CustomIcon } from './CustomIcon';

interface FloatingAddButtonProps {
  theme?: ThemeColors;
  onPress: () => void;
}

export const FloatingAddButton: React.FC<FloatingAddButtonProps> = ({ theme: themeProp, onPress }) => {
  const themeCtx = useTheme();
  const theme = themeProp || themeCtx.theme;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[
        styles.touchable,
        {
          shadowColor: theme.primary,
        }
      ]}
    >
      <View style={[styles.buttonContainer, { backgroundColor: theme.primary }]}>
        {/* Glow inner layer */}
        <View style={styles.glowOverlay} />
        
        {/* Centered Add Icon */}
        <CustomIcon name="plus" color="#FFFFFF" size={28} />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  touchable: {
    position: 'absolute',
    bottom: spacing.lg,
    right: spacing.lg,
    borderRadius: 30,
    elevation: 8,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    zIndex: 99,
  },
  buttonContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  glowOverlay: {
    position: 'absolute',
    top: -10,
    left: -10,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
});
export default FloatingAddButton;
