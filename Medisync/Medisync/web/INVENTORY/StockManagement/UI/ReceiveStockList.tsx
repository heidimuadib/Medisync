import React from 'react';
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Chip,
  IconButton,
  Tooltip,
  CircularProgress,
} from '@mui/material';
import { formatPHP } from '../../../src/services/currencyUtils';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ReceiptIcon from '@mui/icons-material/Receipt';

export interface ReceiveStockListItem {
  id: string;
  reference_no: string | null;
  receive_date: string;
  total_cost: number;
  remarks: string | null;
  created_at: string;
  supplier_name: string | null;
  created_by_email: string | null;
  item_count: number;
}

interface ReceiveStockListProps {
  items: ReceiveStockListItem[];
  onViewDetails?: (id: string) => void;
  loading?: boolean;
}

export default function ReceiveStockList({ items, onViewDetails, loading }: ReceiveStockListProps) {
  return (
    <TableContainer
      component={Paper}
      sx={{
        borderRadius: 4,
        flex: 1,
        height: '100%',
        overflow: 'auto',
        mb: 3,
        boxShadow: '0 8px 32px rgba(59,130,246,0.10)',
        background: 'rgba(255,255,255,0.85)',
        backdropFilter: 'blur(20px)',
        border: '1px solid #e0e7ef',
      }}
    >
      <Table stickyHeader size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={{ position: 'sticky', top: 0, zIndex: 10, background: 'linear-gradient(90deg, #f0f4ff 0%, #e8f0fe 100%)', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Reference No</TableCell>
            <TableCell sx={{ position: 'sticky', top: 0, zIndex: 10, background: 'linear-gradient(90deg, #e8f0fe 0%, #e0e7ef 100%)', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Date</TableCell>
            <TableCell sx={{ position: 'sticky', top: 0, zIndex: 10, background: '#e0e7ef', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Supplier</TableCell>
            <TableCell align="right" sx={{ position: 'sticky', top: 0, zIndex: 10, background: '#e0e7ef', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Items</TableCell>
            <TableCell align="right" sx={{ position: 'sticky', top: 0, zIndex: 10, background: '#e0e7ef', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Total Cost</TableCell>
            <TableCell sx={{ position: 'sticky', top: 0, zIndex: 10, background: '#e0e7ef', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Created By</TableCell>
            <TableCell align="center" sx={{ position: 'sticky', top: 0, zIndex: 10, background: 'linear-gradient(90deg, #e0e7ef 0%, #dbeafe 100%)', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={7} align="center" sx={{ py: 8 }}>
                <CircularProgress size={40} sx={{ color: '#3b82f6' }} />
              </TableCell>
            </TableRow>
          ) : items.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} align="center" sx={{ py: 8 }}>
                <ReceiptIcon sx={{ fontSize: 64, color: '#cbd5e1', mb: 2 }} />
                <Typography variant="h6" sx={{ color: '#64748b', mb: 1, fontWeight: 600 }}>
                  No Receiving Transactions
                </Typography>
                <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                  Click "Add New Receiving" to create your first receiving transaction
                </Typography>
              </TableCell>
            </TableRow>
          ) : (
            items.map((row) => (
              <TableRow
                key={row.id}
                hover
                sx={{
                  transition: 'all 0.2s',
                  '&:hover': {
                    background: 'rgba(59,130,246,0.06)',
                  },
                  '&:nth-of-type(even)': {
                    background: 'rgba(248,250,252,0.6)',
                  },
                  '&:last-child td, &:last-child th': { border: 0 },
                }}
              >
                <TableCell>
                  <Chip
                    label={row.reference_no || 'N/A'}
                    size="small"
                    sx={{ bgcolor: '#e0e7ff', color: '#3730a3', fontWeight: 600 }}
                  />
                </TableCell>
                <TableCell>
                  <Typography variant="body2" sx={{ color: '#1e293b' }}>
                    {new Date(row.receive_date).toLocaleDateString()}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" sx={{ color: '#475569', fontWeight: 500 }}>
                    {row.supplier_name || '-'}
                  </Typography>
                </TableCell>
                <TableCell align="right">
                  <Chip label={row.item_count} size="small" color="primary" sx={{ fontWeight: 700 }} />
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: '#059669' }}>
                  {formatPHP(row.total_cost)}
                </TableCell>
                <TableCell>
                  <Typography variant="body2" sx={{ color: '#64748b' }}>
                    {row.created_by_email || '-'}
                  </Typography>
                </TableCell>
                <TableCell align="center">
                  {onViewDetails && (
                    <Tooltip title="View Details">
                      <IconButton
                        size="small"
                        onClick={() => onViewDetails(row.id)}
                        sx={{
                          color: '#3b82f6',
                          '&:hover': {
                            bgcolor: '#e0e7ff',
                          },
                        }}
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

