import React, { useEffect, useState } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Divider,
  Chip,
  CircularProgress,
  IconButton,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ReceiptIcon from '@mui/icons-material/Receipt';
import { formatPHP } from '../../../src/services/currencyUtils';

interface ReceiveStockDetailItem {
  id: string;
  product_id: string;
  batch_no: string | null;
  expiry_date: string | null;
  quantity: number;
  cost_price: number;
  subtotal: number;
  brand_name: string;
  generic_name: string;
  category: string;
  subcategory: string;
}

interface ReceiveStockDetail {
  receive: {
    id: string;
    supplier_id: string | null;
    reference_no: string | null;
    receive_date: string;
    total_cost: number;
    remarks: string | null;
    created_at: string;
    supplier_name: string | null;
    created_by_email: string | null;
  };
  items: ReceiveStockDetailItem[];
}

interface ReceiveStockDetailsModalProps {
  open: boolean;
  receiveId: string | null;
  onClose: () => void;
}

export default function ReceiveStockDetailsModal({
  open,
  receiveId,
  onClose,
}: ReceiveStockDetailsModalProps) {
  const [loading, setLoading] = useState(false);
  const [details, setDetails] = useState<ReceiveStockDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && receiveId) {
      fetchDetails();
    } else {
      setDetails(null);
      setError(null);
    }
  }, [open, receiveId]);

  const fetchDetails = async () => {
    if (!receiveId) return;
    
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('access_token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${API_BASE_URL}/inventory/receive/${receiveId}`, { headers });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.message || 'Failed to fetch details');
      }

      const data = await res.json();
      setDetails(data);
    } catch (e: any) {
      setError(e?.message || 'Failed to load details');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ReceiptIcon sx={{ color: '#3b82f6', fontSize: 28 }} />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Receiving Transaction Details
            </Typography>
          </Box>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress sx={{ color: '#3b82f6' }} />
          </Box>
        ) : error ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography color="error">{error}</Typography>
            <Button onClick={fetchDetails} sx={{ mt: 2 }} variant="outlined">
              Retry
            </Button>
          </Box>
        ) : details ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {/* Header Info */}
            <Paper variant="outlined" sx={{ p: 3, bgcolor: '#f8fafc' }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2, color: '#1e293b' }}>
                Transaction Information
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2 }}>
                <Box>
                  <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mb: 0.5 }}>
                    Reference No.
                  </Typography>
                  <Chip
                    label={details.receive.reference_no || 'N/A'}
                    size="small"
                    sx={{ bgcolor: '#e0e7ff', color: '#3730a3', fontWeight: 600 }}
                  />
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mb: 0.5 }}>
                    Receive Date
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {formatDate(details.receive.receive_date)}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mb: 0.5 }}>
                    Supplier
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {details.receive.supplier_name || '-'}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mb: 0.5 }}>
                    Created By
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {details.receive.created_by_email || '-'}
                  </Typography>
                </Box>
                {details.receive.remarks && (
                  <Box sx={{ gridColumn: '1 / -1' }}>
                    <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mb: 0.5 }}>
                      Remarks
                    </Typography>
                    <Typography variant="body2">{details.receive.remarks}</Typography>
                  </Box>
                )}
              </Box>
            </Paper>

            {/* Items Table */}
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2, color: '#1e293b' }}>
                Items ({details.items.length})
              </Typography>
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow
                      sx={{
                        background: 'linear-gradient(90deg, #f0f4ff 0%, #e0e7ef 100%)',
                        '& .MuiTableCell-head': {
                          fontWeight: 800,
                          color: '#0f172a',
                          fontSize: '0.875rem',
                        },
                      }}
                    >
                      <TableCell>Product</TableCell>
                      <TableCell>Generic Name</TableCell>
                      <TableCell>Batch No.</TableCell>
                      <TableCell>Expiry Date</TableCell>
                      <TableCell align="right">Quantity</TableCell>
                      <TableCell align="right">Cost Price</TableCell>
                      <TableCell align="right">Subtotal</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {details.items.map((item) => (
                      <TableRow key={item.id} hover>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {item.brand_name}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#64748b' }}>
                            {item.category} / {item.subcategory}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{item.generic_name}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography
                            variant="body2"
                            sx={{ fontFamily: 'monospace', fontWeight: 600 }}
                          >
                            {item.batch_no || '-'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {item.expiry_date ? formatDate(item.expiry_date) : '-'}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Chip label={item.quantity} size="small" color="primary" />
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="body2">{formatPHP(item.cost_price)}</Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="body2" sx={{ fontWeight: 700, color: '#059669' }}>
                            {formatPHP(item.subtotal || item.quantity * item.cost_price)}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>

            {/* Total */}
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', pt: 2 }}>
              <Box
                sx={{
                  p: 2,
                  bgcolor: '#f0f4ff',
                  borderRadius: 2,
                  minWidth: 200,
                  textAlign: 'right',
                }}
              >
                <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mb: 0.5 }}>
                  Total Cost
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#059669' }}>
                  {formatPHP(details.receive.total_cost)}
                </Typography>
              </Box>
            </Box>
          </Box>
        ) : null}
      </DialogContent>

      <DialogActions sx={{ p: 2.5, borderTop: '1px solid #e2e8f0' }}>
        <Button onClick={onClose} variant="contained" sx={{ fontWeight: 700 }}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}

