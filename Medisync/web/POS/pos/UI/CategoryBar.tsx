import React from 'react';
import { Box, Chip, Paper, Typography } from '@mui/material';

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
    <Paper sx={{ 
      p: 2.5, 
      mb: 2, 
      bgcolor: '#fff', 
      borderRadius: 3, 
      boxShadow: 2,
      border: '1px solid #e2e8f0'
    }}>
      <Typography 
        variant="h6" 
        sx={{ 
          fontWeight: 700, 
          color: '#1e293b', 
          mb: 1.5, 
          display: 'flex', 
          alignItems: 'center',
          fontSize: '1.1rem'
        }}
      >
        📂 Categories
      </Typography>
      <Box sx={{ 
        display: 'flex', 
        gap: 1.5, 
        overflowX: 'auto', 
        pb: 1,
        minHeight: '60px',
        '&::-webkit-scrollbar': { 
          height: 8,
          borderRadius: 4
        }, 
        '&::-webkit-scrollbar-track': { 
          bgcolor: '#f1f5f9',
          borderRadius: 4
        }, 
        '&::-webkit-scrollbar-thumb': { 
          bgcolor: '#cbd5e1', 
          borderRadius: 4,
          '&:hover': {
            bgcolor: '#94a3b8'
          }
        }
      }}>
        {allCategories.map((category, idx) => (
          <Chip
            key={category.id || idx}
            label={category.name}
            onClick={() => onCategoryChange(category.id)}
            variant={selectedCategory === category.id ? 'filled' : 'outlined'}
            size="medium"
            sx={{
              bgcolor: selectedCategory === category.id ? '#3b82f6' : 'transparent',
              color: selectedCategory === category.id ? 'white' : '#475569',
              borderColor: selectedCategory === category.id ? '#3b82f6' : '#d1d5db',
              borderWidth: selectedCategory === category.id ? 0 : 1.5,
              fontWeight: selectedCategory === category.id ? 700 : 600,
              fontSize: '0.9rem',
              height: 40,
              px: 2,
              '&:hover': {
                bgcolor: selectedCategory === category.id ? '#2563eb' : '#f8fafc',
                borderColor: selectedCategory === category.id ? '#2563eb' : '#3b82f6',
                color: selectedCategory === category.id ? 'white' : '#3b82f6',
                transform: 'translateY(-1px)',
                boxShadow: selectedCategory === category.id 
                  ? '0 4px 12px rgba(59, 130, 246, 0.3)' 
                  : '0 2px 8px rgba(59, 130, 246, 0.15)',
              },
              transition: 'all 0.2s ease-in-out',
              minWidth: 'fit-content',
              whiteSpace: 'nowrap',
              cursor: 'pointer',
            }}
          />
        ))}
      </Box>
    </Paper>
  );
};

export default CategoryBar;
