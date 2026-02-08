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
import SearchIcon from '@mui/icons-material/Search';
import InventoryIcon from '@mui/icons-material/Inventory';
import WarningIcon from '@mui/icons-material/Warning';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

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

    const handleStockUpdated = () => {
      // Refetch stock items when stock is updated (e.g., after POS sale)
      loadStockItems();
    };

    const handlePaymentProcessed = () => {
      // Refetch stock items when payment is processed
      loadStockItems();
    };

    socket.on('stock:updated', handleStockUpdated);
    socket.on('payment:processed', handlePaymentProcessed);

    return () => {
      socket.off('stock:updated', handleStockUpdated);
      socket.off('payment:processed', handlePaymentProcessed);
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
            <InventoryIcon sx={{ color: '#fff', fontSize: 28 }} />
          </Box>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#1e293b', lineHeight: 1.2 }}>
              Stock Items
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b', mt: 0.5 }}>
              Live inventory tracking and monitoring
            </Typography>
          </Box>
        </Box>

        {/* Search Bar */}
        <TextField
          fullWidth
          size="medium"
          placeholder="Search by product name, generic name, category, or supplier..."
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
            borderRadius: 3,
            '& .MuiOutlinedInput-root': {
              borderRadius: 3,
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
              '&:hover': {
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              },
              '&.Mui-focused': {
                boxShadow: '0 4px 16px rgba(59,130,246,0.15)',
              },
            },
          }}
        />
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
                pointerEvents: 'none'
              }
            }}
          >
            <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 700, mb: 0.5 }}>
              Total Products
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5 }}>
              {new Set(rows.map(r => r.product_id)).size}
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.85 }}>
              Active inventory items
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
                background: 'linear-gradient(135deg, rgba(255,255,255,0.14) 0%, transparent 50%, rgba(255,255,255,0.08) 100%)',
                pointerEvents: 'none'
              }
            }}
          >
            <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 700, mb: 0.5 }}>
              Low Stock Batches
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5 }}>
              {rows.filter(r => r.qty_on_hand <= r.reorder_point && r.qty_on_hand > 0).length}
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.85 }}>
              Items below reorder point
            </Typography>
          </Paper>
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <Paper
            sx={{
              p: 3,
              borderRadius: 3,
              background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
              color: 'white',
              boxShadow: '0 8px 24px rgba(220,38,38,0.35)',
              position: 'relative',
              overflow: 'hidden',
              '&::before': {
                content: '""',
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(135deg, rgba(255,255,255,0.12) 0%, transparent 50%, rgba(255,255,255,0.06) 100%)',
                pointerEvents: 'none'
              }
            }}
          >
            <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 700, mb: 0.5 }}>
              Total Batches
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5 }}>
              {rows.length}
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.85 }}>
              All tracked stock batches
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Table */}
      <TableContainer
        component={Paper}
        sx={{
          borderRadius: 4,
          boxShadow: '0 8px 32px rgba(59,130,246,0.10)',
          background: 'rgba(255,255,255,0.95)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(59,130,246,0.10)',
          overflow: 'hidden',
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
          <Table size="small" sx={{ minWidth: 1200 }}>
            <TableHead>
              <TableRow
                sx={{
                  background: 'linear-gradient(90deg, #f0f4ff 0%, #e0e7ef 100%)',
                  '& .MuiTableCell-head': {
                    fontWeight: 800,
                    color: '#0f172a',
                    letterSpacing: 0.5,
                    fontSize: '0.875rem',
                    borderBottom: '2px solid #3b82f6',
                    py: 2,
                  },
                }}
              >
                <TableCell>Product</TableCell>
                <TableCell>Generic Name</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Supplier</TableCell>
                <TableCell>Batch</TableCell>
                <TableCell align="right">Quantity on Hand</TableCell>
                <TableCell align="right">Reorder Point</TableCell>
                <TableCell align="right">Cost Price</TableCell>
                <TableCell>Expiry Date</TableCell>
                <TableCell align="center">Status</TableCell>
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
  );
}


