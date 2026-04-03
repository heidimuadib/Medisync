import React, { useEffect, useState, useCallback } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
import { useSocket } from '../../../src/context/SocketContext';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  InputAdornment,
  Chip,
  CircularProgress,
  Grid,
} from '@mui/material';
import InventoryIcon from '@mui/icons-material/Inventory';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import LayersIcon from '@mui/icons-material/Layers';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SearchIcon from '@mui/icons-material/Search';
import WarningIcon from '@mui/icons-material/Warning';

interface StockRow {
  id: string;
  product_id: string;
  brand_name: string;
  generic_name: string;
  category: string;
  subcategory: string;
  supplier: string | null;
  qty_on_hand: number; // Quantity for this specific batch
  reorder_point: number;
  cost_price: number;
  next_expiry: string | null;
  batch_no: string | null;
  receive_date: string | null;
  receive_reference_no: string | null;
}

export default function StockItems() {
  const [rows, setRows] = useState<StockRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const { socket } = useSocket();

  // Load stock items function
  const loadStockItems = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('access_token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const url = search 
        ? `${API_BASE_URL}/inventory/stock-items?search=${encodeURIComponent(search)}` 
        : `${API_BASE_URL}/inventory/stock-items`;
      const res = await fetch(url, { headers });
      if (res.ok) {
        const data = await res.json();
        setRows(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error('Failed to load stock items:', e);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [search]);

  // Initial load and reload when search changes
  useEffect(() => {
    loadStockItems();
  }, [loadStockItems]);

  // Listen for stock updates via WebSocket
  useEffect(() => {
    if (!socket) return;

    const handleRefresh = () => {
      console.log('Real-time stock items refresh triggered');
      loadStockItems();
    };

    socket.on('stock:updated', handleRefresh);
    socket.on('payment:processed', handleRefresh);
    socket.on('inventory:updated', handleRefresh);

    return () => {
      socket.off('stock:updated', handleRefresh);
      socket.off('payment:processed', handleRefresh);
      socket.off('inventory:updated', handleRefresh);
    };
  }, [socket, loadStockItems]);

  const getStockStatus = (qty: number, reorder: number) => {
    if (qty === 0) return { label: 'Out of Stock', color: 'error', icon: <WarningIcon fontSize="small" /> };
    if (qty <= reorder) return { label: 'Low Stock', color: 'warning', icon: <WarningIcon fontSize="small" /> };
    return { label: 'In Stock', color: 'success', icon: <CheckCircleIcon fontSize="small" /> };
  };

  const formatExpiry = (date: string | null): '-' | { text: string; color: string } => {
    if (!date) return '-';
    const expDate = new Date(date);
    const today = new Date();
    const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return { text: 'Expired', color: 'error' };
    if (diffDays <= 30) return { text: `${diffDays} days`, color: 'warning' };
    if (diffDays <= 60) return { text: `${diffDays} days`, color: 'info' };
    return { text: new Date(date).toLocaleDateString(), color: 'default' };
  };

  // Filter is now handled by backend API, but keep client-side filter for additional refinement if needed
  const filteredRows = rows;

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
              <InventoryIcon sx={{ color: '#fff', fontSize: 24 }} />
            </Box>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b', lineHeight: 1.2, letterSpacing: '-0.02em' }}>
                Stock Items
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 500 }}>
                Live inventory tracking and monitoring
              </Typography>
            </Box>
          </Box>

          <Box sx={{ flex: 1, maxWidth: 500 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search by product, category, or supplier..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: '#94a3b8' }} />
                  </InputAdornment>
                ),
              }}
              sx={{
                bgcolor: '#fff',
                borderRadius: 2,
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                  '&:hover': {
                    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                  },
                  '&.Mui-focused': {
                    boxShadow: '0 4px 16px rgba(59,130,246,0.15)',
                  },
                },
              }}
            />
          </Box>
        </Box>
      </Box>

      {/* Scrollable Content Area */}
      <Box sx={{ px: 3, pb: 3, pt: 1, flex: 1, display: 'flex', flexDirection: 'column' }}>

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
                  Total Products
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5, fontSize: '1.5rem', letterSpacing: '-0.02em' }}>
                  {new Set(rows.map(r => r.product_id)).size}
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.8, fontSize: '0.65rem' }}>
                  Active inventory items
                </Typography>
              </Box>
              <Box sx={{ bgcolor: 'rgba(255, 255, 255, 0.24)', borderRadius: 2, p: 1.2, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(10px)' }}>
                <InventoryIcon sx={{ fontSize: 24 }} />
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
                  Low Stock Batches
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5, fontSize: '1.5rem', letterSpacing: '-0.02em' }}>
                  {rows.filter(r => r.qty_on_hand <= r.reorder_point && r.qty_on_hand > 0).length}
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.8, fontSize: '0.65rem' }}>
                  Items below reorder point
                </Typography>
              </Box>
              <Box sx={{ bgcolor: 'rgba(255, 255, 255, 0.24)', borderRadius: 2, p: 1.2, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(10px)' }}>
                <WarningAmberIcon sx={{ fontSize: 24 }} />
              </Box>
            </Box>
          </Paper>
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <Paper
            sx={{
              p: 2.5,
              borderRadius: 4,
              background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 50%, #b91c1c 100%)',
              color: 'white',
              boxShadow: '0 8px 32px rgba(239, 68, 68, 0.4), 0 4px 16px rgba(239, 68, 68, 0.2)',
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
                boxShadow: '0 12px 40px rgba(239, 68, 68, 0.55), 0 6px 20px rgba(239, 68, 68, 0.35)',
              },
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
              <Box>
                <Typography variant="body2" sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.75rem' }}>
                  Total Batches
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5, fontSize: '1.5rem', letterSpacing: '-0.02em' }}>
                  {rows.length}
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.8, fontSize: '0.65rem' }}>
                  All tracked stock batches
                </Typography>
              </Box>
              <Box sx={{ bgcolor: 'rgba(255, 255, 255, 0.24)', borderRadius: 2, p: 1.2, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(10px)' }}>
                <LayersIcon sx={{ fontSize: 24 }} />
              </Box>
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Table */}
      <TableContainer
        component={Paper}
        sx={{
          borderRadius: 4,
          flex: 1,
          boxShadow: '0 8px 32px rgba(59,130,246,0.10)',
          background: 'rgba(255,255,255,0.85)',
          backdropFilter: 'blur(20px)',
          border: '1px solid #e0e7ef',
          mb: 0,
          /* Custom Premium Scrollbar */
          '&::-webkit-scrollbar': {
            width: '8px',
            height: '8px',
          },
          '&::-webkit-scrollbar-track': {
            background: '#f1f5f9',
            borderRadius: '10px',
          },
          '&::-webkit-scrollbar-thumb': {
            background: '#cbd5e1',
            borderRadius: '10px',
            border: '2px solid #f1f5f9',
          },
          '&::-webkit-scrollbar-thumb:hover': {
            background: '#94a3b8',
          },
        }}
      >
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 8 }}>
            <CircularProgress size={40} sx={{ color: '#3b82f6' }} />
          </Box>
        ) : filteredRows.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <InventoryIcon sx={{ fontSize: 64, color: '#cbd5e1', mb: 2 }} />
            <Typography variant="h6" sx={{ color: '#64748b', mb: 1, fontWeight: 600 }}>
              {search ? 'No matching batches found' : 'No stock batches available'}
            </Typography>
            <Typography variant="body2" sx={{ color: '#94a3b8' }}>
              {search ? 'Try adjusting your search criteria' : 'Batches will appear here once stock is received'}
            </Typography>
          </Box>
        ) : (
          <Table stickyHeader size="small" sx={{ minWidth: 1200 }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ position: 'sticky', top: 0, zIndex: 10, background: 'linear-gradient(90deg, #f0f4ff 0%, #e8f0fe 100%)', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Product</TableCell>
                <TableCell sx={{ position: 'sticky', top: 0, zIndex: 10, background: 'linear-gradient(90deg, #e8f0fe 0%, #e0e7ef 100%)', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Generic Name</TableCell>
                <TableCell sx={{ position: 'sticky', top: 0, zIndex: 10, background: '#e0e7ef', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Category</TableCell>
                <TableCell sx={{ position: 'sticky', top: 0, zIndex: 10, background: '#e0e7ef', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Supplier</TableCell>
                <TableCell sx={{ position: 'sticky', top: 0, zIndex: 10, background: '#e0e7ef', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Batch</TableCell>
                <TableCell align="right" sx={{ position: 'sticky', top: 0, zIndex: 10, background: '#e0e7ef', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Quantity on Hand</TableCell>
                <TableCell align="right" sx={{ position: 'sticky', top: 0, zIndex: 10, background: '#e0e7ef', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Reorder Point</TableCell>
                <TableCell align="right" sx={{ position: 'sticky', top: 0, zIndex: 10, background: '#e0e7ef', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Cost Price</TableCell>
                <TableCell sx={{ position: 'sticky', top: 0, zIndex: 10, background: '#e0e7ef', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Expiry Date</TableCell>
                <TableCell align="center" sx={{ position: 'sticky', top: 0, zIndex: 10, background: 'linear-gradient(90deg, #e0e7ef 0%, #dbeafe 100%)', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredRows.map((r) => {
                const status = getStockStatus(r.qty_on_hand, r.reorder_point);
                const expiry = formatExpiry(r.next_expiry);
                return (
                  <TableRow
                    key={r.id}
                    sx={{
                      transition: 'all 0.2s',
                      '&:hover': {
                        background: 'rgba(59,130,246,0.06)',
                        transform: 'scale(1.001)',
                      },
                      '&:nth-of-type(even)': {
                        background: 'rgba(248,250,252,0.6)',
                      },
                    }}
                  >
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: '#1e293b' }}>
                        {r.brand_name}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ color: '#64748b' }}>
                        {r.generic_name}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={r.category}
                        size="small"
                        sx={{
                          bgcolor: '#e0e7ff',
                          color: '#3730a3',
                          fontWeight: 600,
                          fontSize: '0.75rem',
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ color: '#475569' }}>
                        {r.supplier || '-'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>
                        {r.batch_no || '-'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Chip
                        label={r.qty_on_hand}
                        size="small"
                        color={status.color as any}
                        sx={{ fontWeight: 700, minWidth: 60 }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600 }}>
                        {r.reorder_point}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" sx={{ fontWeight: 600, color: '#059669' }}>
                        ₱{Number(r.cost_price).toFixed(2)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {expiry === '-' ? (
                        <Typography variant="body2" sx={{ color: '#94a3b8' }}>-</Typography>
                      ) : (
                        <Chip
                          label={expiry.text}
                          size="small"
                          color={expiry.color as any}
                          sx={{ fontWeight: 600 }}
                        />
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        icon={status.icon}
                        label={status.label}
                        size="small"
                        color={status.color as any}
                        sx={{ fontWeight: 600 }}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </TableContainer>
      </Box>
    </Box>
  );
}


