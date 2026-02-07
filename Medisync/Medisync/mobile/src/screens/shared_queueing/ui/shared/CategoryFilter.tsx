import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';

interface CategoryFilterProps {
  categories: string[];
  selectedCategory: string;
  onCategorySelect: (category: string) => void;
}

export default function CategoryFilter({ 
  categories, 
  selectedCategory, 
  onCategorySelect 
}: CategoryFilterProps) {
  return (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false}
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      {categories.map((category) => (
        <TouchableOpacity
          key={category}
          style={[
            styles.button,
            selectedCategory === category && styles.buttonSelected
          ]}
          onPress={() => onCategorySelect(category)}
        >
          <Text style={[
            styles.text,
            selectedCategory === category && styles.textSelected
          ]}>
            {category}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
    maxHeight: 40,
  },
  content: {
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  button: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    marginRight: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
    minHeight: 32,
    justifyContent: 'center',
  },
  buttonSelected: {
    backgroundColor: '#3b82f6',
  },
  text: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6b7280',
  },
  textSelected: {
    color: '#ffffff',
    fontWeight: '600',
  },
});

