import React from 'react';
import { Box, Chip, Paper } from '@mui/material';

interface CategoryBarProps {
  selectedCategory: string;
  onCategoryChange: (categoryId: string) => void;
  categories: { id: string; name: string }[];
}

const CategoryBar: React.FC<CategoryBarProps> = ({ selectedCategory, onCategoryChange, categories }) => {
  // Filter out any existing 'all' category to avoid duplicates
  const filteredCategories = categories.filter(cat => cat.id !== 'all');
  const allCategories = [
    { id: 'all', name: 'All Products' },
    ...filteredCategories
  ];

  return (
    <Paper sx={{ p: 2, mb: 2, bgcolor: '#fff', borderRadius: 2, boxShadow: 1 }}>
      <Box sx={{ display: 'flex', gap: 1, overflowX: 'auto', '&::-webkit-scrollbar': { height: 6 }, '&::-webkit-scrollbar-track': { bgcolor: '#f1f5f9' }, '&::-webkit-scrollbar-thumb': { bgcolor: '#cbd5e1', borderRadius: 3 } }}>
        {allCategories.map((category, idx) => (
          <Chip
            key={category.id || idx}
            label={category.name}
            onClick={() => onCategoryChange(category.id)}
            variant={selectedCategory === category.id ? 'filled' : 'outlined'}
            sx={{
              bgcolor: selectedCategory === category.id ? '#3b82f6' : 'transparent',
              color: selectedCategory === category.id ? 'white' : '#64748b',
              borderColor: selectedCategory === category.id ? '#3b82f6' : '#e2e8f0',
              fontWeight: selectedCategory === category.id ? 600 : 500,
              '&:hover': {
                bgcolor: selectedCategory === category.id ? '#2563eb' : '#f8fafc',
              },
              minWidth: 'fit-content',
              whiteSpace: 'nowrap',
            }}
          />
        ))}
      </Box>
    </Paper>
  );
};

export default CategoryBar;
