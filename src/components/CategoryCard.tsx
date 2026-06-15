/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { CategoryType, CategoryMeta } from '../services/storage';
import { CustomIcon } from './CustomIcon';
import { spacing, fontSizes } from '../theme/theme';

interface CategoryCardProps {
  catKey: CategoryType;
  item: CategoryMeta;
  isSelected: boolean;
  onSelect: (catKey: CategoryType) => void;
  theme: any;
}

const CategoryCardComponent: React.FC<CategoryCardProps> = ({
  catKey,
  item,
  isSelected,
  onSelect,
  theme,
}) => {
  const handlePress = () => onSelect(catKey);

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={handlePress}
      style={[
        styles.categoryCard,
        {
          borderColor: isSelected ? item.color : theme.border,
          backgroundColor: isSelected ? `${item.color}15` : theme.surface,
          borderWidth: isSelected ? 1.5 : 1,
        },
      ]}
      accessibilityLabel={`Select category ${item.name}`}
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected }}
      accessibilityHint={`Press to categorize transaction under ${item.name}`}
    >
      <View
        style={[
          styles.categoryIconBg,
          { backgroundColor: isSelected ? `${item.color}20` : theme.background },
        ]}
      >
        <CustomIcon
          name={item.icon as any}
          color={isSelected ? item.color : theme.textMuted}
          size={22}
        />
      </View>
      <Text
        style={[
          styles.categoryName,
          { color: isSelected ? theme.text : theme.textMuted },
        ]}
      >
        {item.name}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  categoryCard: {
    width: '31%',
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    marginBottom: spacing.sm,
    // Add micro-shadow for premium feel on iOS/Android
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  categoryIconBg: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  categoryName: {
    fontSize: fontSizes.xs - 2,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});

export const CategoryCard = React.memo(CategoryCardComponent);
