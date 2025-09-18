import React, { useState } from 'react';
import { Box, Typography } from '@mui/material';
import ProductListToolbar from '../UI/ProductListToolbar';
import ProductTable from '../UI/ProductTable';
import { useProductList } from '../brain/useProductList';

export default function ProductList() {
  const { products, loading } = useProductList();
  const [search, setSearch] = useState('');

  const handleAdd = () => {
    // TODO: navigate to Add New Product screen
    alert('Go to Add New Product');
  };
  const handleEdit = (id: string) => {
    // TODO: navigate to Edit Product screen
    alert('Edit product ' + id);
  };
  const handleDelete = (id: string) => {
    // TODO: implement delete logic
    alert('Delete product ' + id);
  };
  const handleSearch = () => {
    // TODO: implement search logic
    alert('Search for: ' + search);
  };

  return (
    <Box sx={{ p: 3, bgcolor: '#f8fafc', minHeight: '100vh' }}>
      <Typography variant="h4" sx={{ fontWeight: 700, color: '#1e293b', mb: 3 }}>
        Product List
      </Typography>
      <ProductListToolbar
        search={search}
        setSearch={setSearch}
        onAdd={handleAdd}
        onSearch={handleSearch}
      />
      <ProductTable
        products={products}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
      {loading && <Typography variant="body2">Loading...</Typography>}
    </Box>
  );
}
