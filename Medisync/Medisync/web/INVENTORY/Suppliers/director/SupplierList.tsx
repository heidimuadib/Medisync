import React, { useState } from 'react';
import { Box, Typography, Button, Grid, Paper, CircularProgress, Alert } from '@mui/material';
import BusinessIcon from '@mui/icons-material/Business';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import SupplierTable from '../UI/SupplierTable';
import SupplierModal from '../UI/SupplierModal';
import { useSupplierList, Supplier } from '../brain/useSupplierList';

export default function SupplierList() {
  const { suppliers, loading, error, toggleActive, addSupplier, updateSupplier } = useSupplierList();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);

  const handleAdd = () => {
    setEditingSupplier(null);
    setIsModalOpen(true);
  };

  const handleEdit = (supplierId: string) => {
    const supplier = suppliers.find(s => s.id === supplierId);
    if (supplier) {
      setEditingSupplier(supplier);
      setIsModalOpen(true);
    }
  };

  const handleModalSubmit = async (data: any) => {
    if (editingSupplier) {
      await updateSupplier(editingSupplier.id, data);
    } else {
      await addSupplier(data);
    }
  };

  const activeCount = suppliers.filter(s => s.isActive).length;
  const inactiveCount = suppliers.filter(s => !s.isActive).length;

  return (
    <Box sx={{ p: 3, bgcolor: '#f8fafc', minHeight: '100vh' }}>
      {/* Header Section */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: 3,
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 14px rgba(59, 130, 246, 0.25)',
            }}
          >
            <BusinessIcon sx={{ color: '#fff', fontSize: 28 }} />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#1e293b', lineHeight: 1.2 }}>
              Suppliers
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b', mt: 0.5 }}>
              Manage your inventory suppliers
            </Typography>
          </Box>
          <Button
            variant="contained"
            sx={{
              fontWeight: 700,
              borderRadius: 2,
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              boxShadow: '0 4px 14px rgba(59, 130, 246, 0.3)',
              '&:hover': {
                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
              },
            }}
            onClick={handleAdd}
          >
            + Add New Supplier
          </Button>
        </Box>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={4}>
          <Paper
            sx={{
              p: 3,
              borderRadius: 3,
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              color: 'white',
              boxShadow: '0 8px 24px rgba(37,99,235,0.35)',
              position: 'relative',
              overflow: 'hidden',
              '&::before': {
                content: '""',
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(135deg, rgba(255,255,255,0.12) 0%, transparent 50%, rgba(255,255,255,0.08) 100%)',
                pointerEvents: 'none',
              },
            }}
          >
            <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 700, mb: 0.5 }}>
              Total Suppliers
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5 }}>
              {suppliers.length}
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.85 }}>
              All registered suppliers
            </Typography>
          </Paper>
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <Paper
            sx={{
              p: 3,
              borderRadius: 3,
              background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
              color: 'white',
              boxShadow: '0 8px 24px rgba(34,197,94,0.35)',
              position: 'relative',
              overflow: 'hidden',
              '&::before': {
                content: '""',
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(135deg, rgba(255,255,255,0.14) 0%, transparent 50%, rgba(255,255,255,0.08) 100%)',
                pointerEvents: 'none',
              },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
              <CheckCircleIcon sx={{ fontSize: 20, opacity: 0.9 }} />
              <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 700 }}>
                Active Suppliers
              </Typography>
            </Box>
            <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5 }}>
              {activeCount}
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.85 }}>
              Currently active
            </Typography>
          </Paper>
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <Paper
            sx={{
              p: 3,
              borderRadius: 3,
              background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
              color: 'white',
              boxShadow: '0 8px 24px rgba(245,158,11,0.35)',
              position: 'relative',
              overflow: 'hidden',
              '&::before': {
                content: '""',
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(135deg, rgba(255,255,255,0.12) 0%, transparent 50%, rgba(255,255,255,0.06) 100%)',
                pointerEvents: 'none',
              },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
              <CancelIcon sx={{ fontSize: 20, opacity: 0.9 }} />
              <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 700 }}>
                Inactive Suppliers
              </Typography>
            </Box>
            <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5 }}>
              {inactiveCount}
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.85 }}>
              Currently inactive
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Error State */}
      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 3 }}>
          {error}
        </Alert>
      )}

      {/* Loading State */}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 8 }}>
          <CircularProgress size={40} sx={{ color: '#3b82f6' }} />
        </Box>
      ) : (
        <SupplierTable
          suppliers={suppliers}
          onEdit={handleEdit}
          onToggleActive={toggleActive}
        />
      )}

      {/* Supplier Modal */}
      <SupplierModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleModalSubmit}
        supplier={editingSupplier}
      />
    </Box>
  );
}
