import React from 'react';
import { Box, Button, TextField } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';

interface ProductListToolbarProps {
  search: string;
  setSearch: (s: string) => void;
  onAdd: () => void;
  onSearch: () => void;
}

const ProductListToolbar: React.FC<ProductListToolbarProps> = ({ search, setSearch, onAdd, onSearch }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, gap: 2 }}>
    <TextField
      size="small"
      variant="outlined"
      placeholder="Search products..."
      value={search}
      onChange={e => setSearch(e.target.value)}
      onKeyDown={e => { if (e.key === 'Enter') onSearch(); }}
      sx={{ flex: 1 }}
    />
    <Button
      variant="contained"
      color="primary"
      startIcon={<AddIcon />}
      onClick={onAdd}
      sx={{ fontWeight: 700, borderRadius: 2 }}
    >
      + Add New Product
    </Button>
  </Box>
);

export default ProductListToolbar;
