import React, { useState, useEffect } from 'react';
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
} from '@mui/material';

import api from '../../../src/services/api';
import { formatPHP } from '../../../src/services/currencyUtils';

type SaleItem = {
  id: string;
  productId: string | null;
  productName: string;
  genericName: string | null;
  productCode: string | null;
  batchNo: string | null;
  quantity: number;
  sellPrice: number;
  subtotal: number;
};

type SaleDetails = {
  sale: {
    id: string;
    saleDate: string;
    totalAmount: number;
    paymentType: string;
    cashReceived: number;
    changeGiven: number;
    cashierId: string;
    cashierName: string;
    cashierEmail: string;
  };
  items: SaleItem[];
};

export default function SaleDetailsModal({
  open,
  saleId,
  onClose,
}: {
  open: boolean;
  saleId: string;
  onClose: () => void;
}) {
  const [details, setDetails] = useState<SaleDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (open && saleId) {
      fetchSaleDetails();
    } else {
      setDetails(null);
    }
  }, [open, saleId]);

  const fetchSaleDetails = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/pos/sales/${saleId}`);
      setDetails(response.data);
    } catch (error: any) {
      console.error('Error fetching sale details:', error);
      alert('Failed to load sale details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatCurrency = (amount: number) => {
    return formatPHP(amount);
  };

  const getShortId = (id: string) => {
    return id.substring(0, 8) + '...';
  };

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="md" 
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
        }
      }}
    >
      <DialogTitle sx={{ 
        fontWeight: 800, 
        color: '#1e293b', 
        pb: 2,
        pt: 3,
        px: 3,
        bgcolor: 'rgba(59, 130, 246, 0.05)',
        borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
      }}>
        Sale Details
      </DialogTitle>
      <DialogContent sx={{ px: 3, pt: 3, pb: 2 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : details ? (
          <Box>
            {/* Sale Header Info */}
            <Box sx={{ 
              mb: 3,
              p: 2.5,
              bgcolor: 'rgba(248, 250, 252, 0.6)',
              borderRadius: 2,
              border: '1px solid rgba(0, 0, 0, 0.05)',
            }}>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                <Box>
                  <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.7rem' }}>
                    Sale ID
                  </Typography>
                  <Typography variant="body1" sx={{ fontFamily: 'monospace', color: '#3b82f6', fontWeight: 700, mt: 0.5 }}>
                    {getShortId(details.sale.id)}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.7rem' }}>
                    Date & Time
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#1e293b', fontWeight: 600, mt: 0.5 }}>
                    {formatDate(details.sale.saleDate)}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.7rem' }}>
                    Cashier
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#1e293b', fontWeight: 700, mt: 0.5 }}>
                    {details.sale.cashierName}
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.75rem' }}>
                    {details.sale.cashierEmail}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.7rem' }}>
                    Payment Method
                  </Typography>
                  <Box sx={{ mt: 0.5 }}>
                    <Chip
                      label={details.sale.paymentType.toUpperCase()}
                      size="small"
                      sx={{
                        fontWeight: 700,
                        bgcolor: 'rgba(59, 130, 246, 0.1)',
                        color: '#1e40af',
                        border: '1px solid rgba(59, 130, 246, 0.2)',
                        fontSize: '0.75rem',
                        height: 24,
                      }}
                    />
                  </Box>
                  {details.sale.paymentType === 'cash' && (
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.7rem', display: 'block' }}>
                        Received: {formatCurrency(details.sale.cashReceived)}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.7rem', display: 'block' }}>
                        Change: {formatCurrency(details.sale.changeGiven)}
                      </Typography>
                    </Box>
                  )}
                </Box>
              </Box>
            </Box>

            <Divider sx={{ my: 2 }} />

            {/* Line Items */}
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, color: '#1e293b' }}>
              Items ({details.items.length})
            </Typography>
            
            <TableContainer 
              component={Paper} 
              sx={{
                border: '1px solid rgba(0, 0, 0, 0.1)',
                borderRadius: 2,
                boxShadow: 'none',
                overflow: 'hidden',
              }}
            >
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: '#f8fafc' }}>
                    <TableCell sx={{ 
                      fontWeight: 800, 
                      color: '#475569',
                      fontSize: '0.875rem',
                      borderBottom: '2px solid rgba(0, 0, 0, 0.1)',
                    }}>
                      Product
                    </TableCell>
                    <TableCell sx={{ 
                      fontWeight: 800, 
                      color: '#475569',
                      fontSize: '0.875rem',
                      borderBottom: '2px solid rgba(0, 0, 0, 0.1)',
                    }}>
                      Batch
                    </TableCell>
                    <TableCell align="right" sx={{ 
                      fontWeight: 800, 
                      color: '#475569',
                      fontSize: '0.875rem',
                      borderBottom: '2px solid rgba(0, 0, 0, 0.1)',
                    }}>
                      Qty
                    </TableCell>
                    <TableCell align="right" sx={{ 
                      fontWeight: 800, 
                      color: '#475569',
                      fontSize: '0.875rem',
                      borderBottom: '2px solid rgba(0, 0, 0, 0.1)',
                    }}>
                      Price
                    </TableCell>
                    <TableCell align="right" sx={{ 
                      fontWeight: 800, 
                      color: '#475569',
                      fontSize: '0.875rem',
                      borderBottom: '2px solid rgba(0, 0, 0, 0.1)',
                    }}>
                      Subtotal
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {details.items.map((item, index) => (
                    <TableRow 
                      key={item.id} 
                      hover
                      sx={{
                        bgcolor: index % 2 === 0 ? 'white' : 'rgba(248, 250, 252, 0.5)',
                        '&:hover': {
                          bgcolor: 'rgba(59, 130, 246, 0.04)',
                        },
                      }}
                    >
                      <TableCell>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: '#1e293b' }}>
                            {item.productName}
                          </Typography>
                          {item.genericName && (
                            <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.75rem' }}>
                              {item.genericName}
                            </Typography>
                          )}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ 
                          color: item.batchNo ? '#3b82f6' : '#94a3b8', 
                          fontFamily: 'monospace',
                          fontWeight: item.batchNo ? 600 : 400,
                          fontSize: '0.875rem',
                        }}>
                          {item.batchNo || '—'}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" sx={{ color: '#1e293b', fontWeight: 600 }}>
                          {item.quantity}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" sx={{ color: '#475569', fontWeight: 500 }}>
                          {formatCurrency(item.sellPrice)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#059669', fontSize: '0.9375rem' }}>
                          {formatCurrency(item.subtotal)}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            {/* Total */}
            <Box sx={{ 
              mt: 3, 
              display: 'flex', 
              justifyContent: 'flex-end',
              p: 2,
              bgcolor: 'rgba(59, 130, 246, 0.05)',
              borderRadius: 2,
              border: '1px solid rgba(59, 130, 246, 0.1)',
            }}>
              <Box sx={{ textAlign: 'right' }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.7rem' }}>
                  Grand Total
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#059669', mt: 0.5 }}>
                  {formatCurrency(details.sale.totalAmount)}
                </Typography>
              </Box>
            </Box>
          </Box>
        ) : (
          <Typography sx={{ color: '#64748b', p: 2 }}>
            No details available
          </Typography>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3, pt: 2, borderTop: '1px solid rgba(0, 0, 0, 0.1)' }}>
        <Button 
          onClick={onClose} 
          variant="contained"
          sx={{ 
            fontWeight: 700,
            borderRadius: 2,
            px: 3,
            bgcolor: '#3b82f6',
            boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
            '&:hover': {
              bgcolor: '#2563eb',
              boxShadow: '0 6px 16px rgba(59, 130, 246, 0.4)',
            },
          }}
        >
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}

