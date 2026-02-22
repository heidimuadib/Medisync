import React, { useMemo, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ViewStyle, Platform } from 'react-native';
import { Search } from 'lucide-react-native';
import { GSYPharmaColors } from '../../theme';

interface SearchFilterCardProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  categories: string[];
  containerStyle?: ViewStyle;
}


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
  return (
    <TouchableOpacity
      style={[
        styles.categoryChip,
        isActive && styles.categoryChipActive
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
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
    <>
      {/* Search Section */}
      <View style={[styles.searchSection, containerStyle]}>
        <View style={styles.searchContainer}>
          {/* Gradient Overlay for Search */}
          <View style={styles.searchGradientOverlay} />
          <View style={styles.searchIconContainer}>
            <Search size={18} {...({ color: '#64748B' } as any)} />
          </View>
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
    </>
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
  // Search Section - Enhanced Modern 2025 Design
  searchSection: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 16,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  searchGradientOverlay: {
    display: 'none',
  },
  searchIconContainer: {
    marginRight: 14,
    position: 'relative',
    zIndex: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1E293B',
    fontWeight: '600',
    letterSpacing: 0.2,
    paddingVertical: 0,
    position: 'relative',
    zIndex: 1,
  },

  // Category Section - Enhanced Modern Design
  categorySection: {
    marginHorizontal: 16,
    marginBottom: 20,
  },
  filterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    paddingLeft: 2,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },

  // Category Chips - Enhanced Modern Pill Design
  categoryScroll: {
    maxHeight: 80,
  },
  categoryScrollContent: {
    paddingRight: 4,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 24,
    marginRight: 10,
    minWidth: 80,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    position: 'relative',
    overflow: 'hidden',
  },
  categoryChipActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    letterSpacing: 0.3,
    position: 'relative',
    zIndex: 1,
  },
  categoryChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
