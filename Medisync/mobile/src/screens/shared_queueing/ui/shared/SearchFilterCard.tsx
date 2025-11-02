import React, { useMemo, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ViewStyle } from 'react-native';
import { MediSyncColors } from '../../theme';

interface SearchFilterCardProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  categories: string[];
  containerStyle?: ViewStyle;
}

// Get category icon - stable function
const getCategoryIcon = (category: string): string => {
  switch (category) {
    case 'All': return '👨‍⚕️';
    case 'General': return '🩺';
    case 'Dental': return '🦷';
    case 'Pediatrics': return '👶';
    case 'Cardiology': return '❤️';
    case 'Dermatology': return '🧴';
    default: return '👨‍⚕️';
  }
};

// Memoized category chip component to prevent flicker
const CategoryChip = React.memo(({ 
  category, 
  isActive, 
  onPress 
}: { 
  category: string; 
  isActive: boolean; 
  onPress: () => void;
}) => {
  const icon = useMemo(() => getCategoryIcon(category), [category]);
  
  return (
    <TouchableOpacity
      style={[
        styles.categoryChip,
        isActive && styles.categoryChipActive
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={styles.categoryIcon}>{icon}</Text>
      <Text style={[
        styles.categoryChipText,
        isActive && styles.categoryChipTextActive
      ]}>
        {category}
      </Text>
    </TouchableOpacity>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.category === nextProps.category &&
    prevProps.isActive === nextProps.isActive
  );
});

const SearchFilterCard = React.memo(function SearchFilterCard({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  categories,
  containerStyle,
}: SearchFilterCardProps) {
  // Stable handler for category change
  const handleCategoryChange = useCallback((category: string) => {
    onCategoryChange(category);
  }, [onCategoryChange]);
  
  // Memoize category chips array - stable reference prevents flicker
  // Create stable key from categories array
  const categoriesKey = useMemo(() => categories.join('|'), [categories]);
  
  const categoryChips = useMemo(() => {
    return categories.map((category) => (
      <CategoryChip
        key={category}
        category={category}
        isActive={selectedCategory === category}
        onPress={() => handleCategoryChange(category)}
      />
    ));
  }, [categoriesKey, selectedCategory, handleCategoryChange]);

  return (
    <View style={[styles.container, containerStyle]}>
      {/* Search Section */}
      <View style={styles.searchSection}>
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search doctors..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={onSearchChange}
          />
        </View>
      </View>

      {/* Category Section */}
      <View style={styles.categorySection}>
        <View style={styles.filterHeader}>
          <Text style={styles.filterIcon}>🏥</Text>
          <Text style={styles.filterLabel}>Specialties</Text>
        </View>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.categoryScroll}
          contentContainerStyle={styles.categoryScrollContent}
        >
          {categoryChips}
        </ScrollView>
      </View>
    </View>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.searchQuery === nextProps.searchQuery &&
    prevProps.selectedCategory === nextProps.selectedCategory &&
    prevProps.categories?.length === nextProps.categories?.length &&
    prevProps.categories?.every((cat, i) => cat === nextProps.categories?.[i])
  );
});

SearchFilterCard.displayName = 'SearchFilterCard';
export default SearchFilterCard;

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    padding: 10,
    backgroundColor: MediSyncColors.background.card,
    borderWidth: 1,
    borderColor: MediSyncColors.border.light,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  
  // Search Section
  searchSection: {
    marginBottom: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: MediSyncColors.neutral.gray100,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: MediSyncColors.border.light,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: MediSyncColors.neutral.gray700,
    fontWeight: '500',
  },
  
  // Category Section
  categorySection: {
    marginTop: 4,
  },
  filterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  filterIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: MediSyncColors.neutral.gray500,
  },
  
  // Category Chips
  categoryScroll: {
    maxHeight: 50,
  },
  categoryScrollContent: {
    paddingRight: 4,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: MediSyncColors.neutral.gray100,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
    borderWidth: 1,
    borderColor: MediSyncColors.border.light,
    minWidth: 70,
  },
  categoryChipActive: {
    backgroundColor: MediSyncColors.primary.main,
    borderColor: MediSyncColors.primary.main,
  },
  categoryIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: MediSyncColors.neutral.gray500,
  },
  categoryChipTextActive: {
    color: '#fff',
  },
});
