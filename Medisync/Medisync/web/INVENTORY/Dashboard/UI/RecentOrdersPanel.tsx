import React from 'react';
import { Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, Tooltip, IconButton } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import AddBoxIcon from '@mui/icons-material/AddBox';
import { formatPHP } from '../../../src/services/currencyUtils';
import { RecentOrder } from '../brain/useInventoryDashboard';

export default function RecentOrdersPanel({ orders }: { orders: RecentOrder[] }) {
  const navigate = useNavigate();

  return (
    <Paper sx={{ 
      p: 3, 
      borderRadius: '24px', 
      height: '100%', 
      boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
      border: '1px solid rgba(226, 232, 240, 0.8)',
      background: 'rgba(255, 255, 255, 0.8)',
      backdropFilter: 'blur(20px)',
    }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Box sx={{ 
            p: 1.2, 
            borderRadius: 2, 
            bgcolor: 'rgba(59, 130, 246, 0.1)', 
            mr: 2,
            display: 'flex'
          }}>
            <ReceiptLongIcon sx={{ color: '#3b82f6' }} />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b' }}>
              Recent Orders
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 500 }}>
              Newly received stock transactions
            </Typography>
          </Box>
        </Box>
        <Tooltip title="Go to Receive Stock">
          <IconButton 
            onClick={() => navigate('/inventory/receive')}
            sx={{ bgcolor: '#f8fafc', color: '#64748b', '&:hover': { bgcolor: '#eff6ff', color: '#3b82f6' } }}
          >
            <AddBoxIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {orders.length === 0 ? (
        <Box sx={{ 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          justifyContent: 'center',
          py: 8,
          opacity: 0.7,
          textAlign: 'center'
        }}>
          <ReceiptLongIcon sx={{ fontSize: 48, color: '#cbd5e1', mb: 2 }} />
          <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600 }}>
            No recent orders found.
          </Typography>
          <Typography variant="caption" sx={{ color: '#94a3b8', mt: 1 }}>
            Any stocks you receive will automatically show up here.
          </Typography>
        </Box>
      ) : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, color: '#64748b', borderBottom: '1px solid #f1f5f9' }}>Date</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#64748b', borderBottom: '1px solid #f1f5f9' }}>Supplier</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#64748b', borderBottom: '1px solid #f1f5f9' }}>Ref No.</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#64748b', borderBottom: '1px solid #f1f5f9' }} align="right">Items</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#64748b', borderBottom: '1px solid #f1f5f9' }} align="right">Total</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id} sx={{ '&:last-child td': { border: 0 } }}>
                  <TableCell sx={{ color: '#1e293b', borderBottom: '1px solid #f1f5f9' }}>
                    {new Date(order.receive_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: '#1e293b', borderBottom: '1px solid #f1f5f9' }}>
                    {order.supplier_name || 'Generic Supplier'}
                  </TableCell>
                  <TableCell sx={{ color: '#64748b', borderBottom: '1px solid #f1f5f9' }}>
                    <Chip label={order.reference_no || 'N/A'} size="small" sx={{ height: 20, fontSize: '0.65rem', fontWeight: 600 }} />
                  </TableCell>
                  <TableCell sx={{ color: '#1e293b', borderBottom: '1px solid #f1f5f9' }} align="right">
                    {order.items_count}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#3b82f6', borderBottom: '1px solid #f1f5f9' }} align="right">
                    {formatPHP(order.total_cost)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Paper>
  );
}
