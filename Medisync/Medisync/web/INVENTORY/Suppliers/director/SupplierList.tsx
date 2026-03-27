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
    <Box sx={{ bgcolor: '#f0f4f8', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Sticky Modern Header Container */}
      <Box sx={{
        position: 'sticky',
        top: 0,
        zIndex: 20,
        px: 3,
        pt: 3,
        pb: 1,
        background: 'rgba(240, 244, 248, 0.8)',
        backdropFilter: 'blur(12px)',
      }}>
        <Box sx={{
          px: 3,
          py: 1.5,
          borderRadius: '24px',
          background: 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(20px) saturate(180%)',
          border: '1px solid rgba(255, 255, 255, 0.5)',
          boxShadow: '0 8px 32px rgba(31, 38, 135, 0.07)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 3
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: 3,
                background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 14px rgba(59, 130, 246, 0.25)',
              }}
            >
              <BusinessIcon sx={{ color: '#fff', fontSize: 24 }} />
            </Box>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b', lineHeight: 1.2, letterSpacing: '-0.02em' }}>
                Suppliers
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 500 }}>
                Manage your inventory suppliers
              </Typography>
            </Box>
          </Box>

          <Button
            variant="contained"
            sx={{
              fontWeight: 700,
              borderRadius: 2,
              px: 3,
              py: 1.2,
              whiteSpace: 'nowrap',
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              boxShadow: '0 4px 14px rgba(59, 130, 246, 0.3)',
              '&:hover': {
                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                boxShadow: '0 6px 20px rgba(59, 130, 246, 0.35)',
                transform: 'translateY(-1px)',
              },
              transition: 'all 0.2s ease',
            }}
            onClick={handleAdd}
          >
            + Add New Supplier
          </Button>
        </Box>
      </Box>

      {/* Main Scrollable Content */}
      <Box sx={{ px: 3, pb: 0, pt: 2, flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={4}>
          <Paper
            sx={{
              p: 2.5,
              borderRadius: 4,
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 50%, #1d4ed8 100%)',
              color: 'white',
              boxShadow: '0 8px 32px rgba(59, 130, 246, 0.4), 0 4px 16px rgba(59, 130, 246, 0.2)',
              position: 'relative',
              overflow: 'hidden',
              transition: 'all 0.3s ease',
              '&::before': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.12) 0%, transparent 50%, rgba(255, 255, 255, 0.06) 100%)',
                pointerEvents: 'none',
              },
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: '0 12px 40px rgba(59, 130, 246, 0.55), 0 6px 20px rgba(59, 130, 246, 0.35)',
              },
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
              <Box>
                <Typography variant="body2" sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.75rem' }}>
                  Total Suppliers
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5, fontSize: '1.5rem', letterSpacing: '-0.02em' }}>
                  {suppliers.length}
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.8, fontSize: '0.65rem' }}>
                  All registered suppliers
                </Typography>
              </Box>
              <Box sx={{ bgcolor: 'rgba(255, 255, 255, 0.24)', borderRadius: 2, p: 1.2, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(10px)' }}>
                <BusinessIcon sx={{ fontSize: 24 }} />
              </Box>
            </Box>
          </Paper>
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <Paper
            sx={{
              p: 2.5,
              borderRadius: 4,
              background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 50%, #15803d 100%)',
              color: 'white',
              boxShadow: '0 8px 32px rgba(34, 197, 94, 0.4), 0 4px 16px rgba(34, 197, 94, 0.2)',
              position: 'relative',
              overflow: 'hidden',
              transition: 'all 0.3s ease',
              '&::before': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.12) 0%, transparent 50%, rgba(255, 255, 255, 0.06) 100%)',
                pointerEvents: 'none',
              },
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: '0 12px 40px rgba(34, 197, 94, 0.55), 0 6px 20px rgba(34, 197, 94, 0.35)',
              },
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
              <Box>
                <Typography variant="body2" sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.75rem' }}>
                  Active Suppliers
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5, fontSize: '1.5rem', letterSpacing: '-0.02em' }}>
                  {activeCount}
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.8, fontSize: '0.65rem' }}>
                  Currently active
                </Typography>
              </Box>
              <Box sx={{ bgcolor: 'rgba(255, 255, 255, 0.24)', borderRadius: 2, p: 1.2, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(10px)' }}>
                <CheckCircleIcon sx={{ fontSize: 24 }} />
              </Box>
            </Box>
          </Paper>
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <Paper
            sx={{
              p: 2.5,
              borderRadius: 4,
              background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 50%, #b45309 100%)',
              color: 'white',
              boxShadow: '0 8px 32px rgba(245, 158, 11, 0.4), 0 4px 16px rgba(245, 158, 11, 0.2)',
              position: 'relative',
              overflow: 'hidden',
              transition: 'all 0.3s ease',
              '&::before': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.12) 0%, transparent 50%, rgba(255, 255, 255, 0.06) 100%)',
                pointerEvents: 'none',
              },
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: '0 12px 40px rgba(245, 158, 11, 0.55), 0 6px 20px rgba(245, 158, 11, 0.35)',
              },
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
              <Box>
                <Typography variant="body2" sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.75rem' }}>
                  Inactive Suppliers
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5, fontSize: '1.5rem', letterSpacing: '-0.02em' }}>
                  {inactiveCount}
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.8, fontSize: '0.65rem' }}>
                  Currently inactive
                </Typography>
              </Box>
              <Box sx={{ bgcolor: 'rgba(255, 255, 255, 0.24)', borderRadius: 2, p: 1.2, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(10px)' }}>
                <CancelIcon sx={{ fontSize: 24 }} />
              </Box>
            </Box>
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
    </Box>
  );
}
