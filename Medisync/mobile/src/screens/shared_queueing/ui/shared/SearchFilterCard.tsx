import React, { useMemo, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ViewStyle, Platform } from 'react-native';
import { Search } from 'lucide-react-native';
import { MediSyncColors } from '../../theme';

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
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12, // Enhanced opacity
    shadowRadius: 16, // Increased radius
    elevation: 8, // Increased elevation
    position: 'relative',
    overflow: 'hidden',
    ...Platform.select({
      web: {
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        background: 'linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        boxShadow: '0 4px 16px rgba(59, 130, 246, 0.15)',
      },
    }),
  },
  searchGradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '100%',
    backgroundColor: 'rgba(59, 130, 246, 0.02)',
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.04) 0%, rgba(59, 130, 246, 0.01) 50%, transparent 100%)',
      },
    }),
  },
  searchIconContainer: {
    marginRight: 14,
    position: 'relative',
    zIndex: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#0F172A',
    fontWeight: '600',
    letterSpacing: 0.2,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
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
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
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
    backgroundColor: '#FFFFFF', // Changed from transparent/subtle to white for better contrast
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 24,
    marginRight: 10,
    minWidth: 80,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    shadowColor: '#64748B', // Added shadow color
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, // Enhanced opacity
    shadowRadius: 6, // Increased radius
    elevation: 3, // Increased elevation
    position: 'relative',
    overflow: 'hidden',
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%)',
        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        boxShadow: '0 2px 4px rgba(100, 116, 139, 0.06)',
        '&:hover': {
          transform: 'translateY(-1px)',
          borderColor: '#CBD5E1',
          boxShadow: '0 4px 6px rgba(100, 116, 139, 0.1)',
        },
      },
    }),
  },
  categoryChipActive: {
    backgroundColor: '#3B82F6',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 }, // Enhanced shadow
    shadowOpacity: 0.3, // Increased opacity
    shadowRadius: 8, // Increased radius
    elevation: 6, // Increased elevation
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)',
        boxShadow: '0 4px 12px rgba(59, 130, 246, 0.4)',
        '&:hover': {
          transform: 'translateY(-1px)',
          boxShadow: '0 6px 16px rgba(59, 130, 246, 0.5)',
        },
      },
    }),
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569', // Darker text
    letterSpacing: 0.3,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
    position: 'relative',
    zIndex: 1,
  },
  categoryChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700', // Keep bold for active
  },
});
