import React from 'react';
import { Box, Button, TextField, MenuItem } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';

interface ProductListToolbarProps {
  search: string;
  setSearch: (s: string) => void;
  onAdd: () => void;
  onSearch: () => void;
  categories: { id: string; name: string }[];
  selectedCategoryId: string;
  setSelectedCategoryId: (id: string) => void;
  subcategories: { id: string; name: string }[];
  selectedSubcategoryId: string;
  setSelectedSubcategoryId: (id: string) => void;
}

const ProductListToolbar: React.FC<ProductListToolbarProps> = ({ search, setSearch, onAdd, onSearch, categories, selectedCategoryId, setSelectedCategoryId, subcategories, selectedSubcategoryId, setSelectedSubcategoryId }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
    <TextField
      size="small"
      variant="outlined"
      placeholder="Search inventory..."
      value={search}
      onChange={e => setSearch(e.target.value)}
      onKeyDown={e => { if (e.key === 'Enter') onSearch(); }}
      sx={{ flex: 1, minWidth: 200 }}
    />
    <TextField
      select
      size="small"
      label="Category"
      value={selectedCategoryId}
      onChange={e => setSelectedCategoryId(e.target.value)}
      sx={{ minWidth: 150 }}
    >
      <MenuItem value="">All</MenuItem>
      {categories.map(c => (
        <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
      ))}
    </TextField>
    <TextField
      select
      size="small"
      label="Subcategory"
      value={selectedSubcategoryId}
      onChange={e => setSelectedSubcategoryId(e.target.value)}
      sx={{ minWidth: 150 }}
      disabled={!selectedCategoryId}
    >
      <MenuItem value="">All</MenuItem>
      {subcategories.map(sc => (
        <MenuItem key={sc.id} value={sc.id}>{sc.name}</MenuItem>
      ))}
    </TextField>
    <Button
      variant="contained"
      color="primary"
      startIcon={<AddIcon />}
      onClick={onAdd}
      sx={{ fontWeight: 700, borderRadius: 2, whiteSpace: 'nowrap' }}
    >
      + Add Item
    </Button>
  </Box>
);

export default ProductListToolbar;
