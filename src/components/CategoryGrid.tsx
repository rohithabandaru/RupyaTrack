import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CategoryType, CATEGORIES } from '../services/storage';
import { CategoryCard } from './CategoryCard';

interface CategoryGridProps {
  selectedCategory: CategoryType;
  onSelectCategory: (category: CategoryType) => void;
  theme: any;
}

const CATEGORY_KEYS = Object.keys(CATEGORIES) as CategoryType[];

const CategoryGridComponent: React.FC<CategoryGridProps> = ({
  selectedCategory,
  onSelectCategory,
  theme,
}) => {
  return (
    <View style={styles.categoryGrid}>
      {CATEGORY_KEYS.map((catKey) => (
        <CategoryCard
          key={catKey}
          catKey={catKey}
          item={CATEGORIES[catKey]}
          isSelected={selectedCategory === catKey}
          onSelect={onSelectCategory}
          theme={theme}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    width: '100%',
  },
});

export const CategoryGrid = React.memo(CategoryGridComponent);
