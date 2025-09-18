import React from 'react';
import { Box, Typography, Button } from '@mui/material';
import SupplierTable from '../UI/SupplierTable';
import { useSupplierList } from '../brain/useSupplierList';

export default function SupplierList() {
  const { suppliers, loading } = useSupplierList();

  const handleAdd = () => {
    // TODO: navigate to Add New Supplier screen
    alert('Go to Add New Supplier');
  };
  const handleEdit = (id: string) => {
    // TODO: navigate to Edit Supplier screen
    alert('Edit supplier ' + id);
  };
  const handleDelete = (id: string) => {
    // TODO: implement delete logic
    alert('Delete supplier ' + id);
  };

  return (
    <Box sx={{ p: 3, bgcolor: '#f8fafc', minHeight: '100vh' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: '#1e293b' }}>
          Suppliers
        </Typography>
        <Button variant="contained" color="primary" sx={{ fontWeight: 700, borderRadius: 2 }} onClick={handleAdd}>
          + Add New Supplier
        </Button>
      </Box>
      <SupplierTable
        suppliers={suppliers}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
      {loading && <Typography variant="body2">Loading...</Typography>}
    </Box>
  );
}
