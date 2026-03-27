import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Chip,
  Tooltip,
  Box,
  Typography,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import ToggleOnIcon from '@mui/icons-material/ToggleOn';
import ToggleOffIcon from '@mui/icons-material/ToggleOff';
import BusinessIcon from '@mui/icons-material/Business';
import { Supplier } from '../brain/useSupplierList';

interface SupplierTableProps {
  suppliers: Supplier[];
  onEdit: (id: string) => void;
  onToggleActive: (id: string) => void;
}

const SupplierTable: React.FC<SupplierTableProps> = ({ suppliers, onEdit, onToggleActive }) => (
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
          <TableCell sx={{ position: 'sticky', top: 0, zIndex: 10, background: 'linear-gradient(90deg, #f0f4ff 0%, #e8f0fe 100%)', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Supplier Name</TableCell>
          <TableCell sx={{ position: 'sticky', top: 0, zIndex: 10, background: 'linear-gradient(90deg, #e8f0fe 0%, #e0e7ef 100%)', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Contact Person</TableCell>
          <TableCell sx={{ position: 'sticky', top: 0, zIndex: 10, background: '#e0e7ef', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Phone Number</TableCell>
          <TableCell sx={{ position: 'sticky', top: 0, zIndex: 10, background: '#e0e7ef', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Email</TableCell>
          <TableCell sx={{ position: 'sticky', top: 0, zIndex: 10, background: '#e0e7ef', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Address</TableCell>
          <TableCell align="center" sx={{ position: 'sticky', top: 0, zIndex: 10, background: '#e0e7ef', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Status</TableCell>
          <TableCell align="center" sx={{ position: 'sticky', top: 0, zIndex: 10, background: 'linear-gradient(90deg, #e0e7ef 0%, #dbeafe 100%)', fontWeight: 800, color: '#0f172a', letterSpacing: 0.5, fontSize: '0.875rem', borderBottom: '2px solid #3b82f6', py: 1.5 }}>Actions</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {suppliers.length === 0 ? (
          <TableRow>
            <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                <BusinessIcon sx={{ fontSize: 48, color: '#cbd5e1' }} />
                <Typography variant="body1" sx={{ color: '#64748b', fontWeight: 600 }}>
                  No suppliers found
                </Typography>
                <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                  Add a new supplier to get started
                </Typography>
              </Box>
            </TableCell>
          </TableRow>
        ) : (
          suppliers.map((supplier) => (
            <TableRow
              key={supplier.id}
              sx={{
                transition: 'background-color 0.2s',
                '&:hover': { bgcolor: 'rgba(59,130,246,0.04)' },
                opacity: supplier.isActive ? 1 : 0.6,
              }}
            >
              <TableCell>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box
                    sx={{
                      width: 36,
                      height: 36,
                      borderRadius: 2,
                      background: supplier.isActive
                        ? 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)'
                        : 'linear-gradient(135deg, #94a3b8 0%, #64748b 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 2px 8px rgba(59,130,246,0.2)',
                    }}
                  >
                    <BusinessIcon sx={{ color: '#fff', fontSize: 18 }} />
                  </Box>
                  <Typography sx={{ fontWeight: 600, color: '#1e293b' }}>
                    {supplier.name}
                  </Typography>
                </Box>
              </TableCell>
              <TableCell sx={{ color: '#475569' }}>{supplier.contactPerson || '-'}</TableCell>
              <TableCell sx={{ color: '#475569' }}>{supplier.phoneNumber || '-'}</TableCell>
              <TableCell sx={{ color: '#475569' }}>{supplier.email || '-'}</TableCell>
              <TableCell sx={{ color: '#475569', maxWidth: 260, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {supplier.address || '—'}
              </TableCell>
              <TableCell align="center">
                <Chip
                  label={supplier.isActive ? 'Active' : 'Inactive'}
                  size="small"
                  sx={{
                    fontWeight: 700,
                    bgcolor: supplier.isActive ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
                    color: supplier.isActive ? '#15803d' : '#dc2626',
                    border: `1px solid ${supplier.isActive ? '#22c55e' : '#ef4444'}`,
                  }}
                />
              </TableCell>
              <TableCell align="center">
                <Tooltip title="Edit">
                  <IconButton color="primary" onClick={() => onEdit(supplier.id)} size="small">
                    <EditIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title={supplier.isActive ? 'Deactivate' : 'Activate'}>
                  <IconButton
                    onClick={() => onToggleActive(supplier.id)}
                    size="small"
                    sx={{
                      color: supplier.isActive ? '#f59e0b' : '#22c55e',
                    }}
                  >
                    {supplier.isActive ? <ToggleOffIcon /> : <ToggleOnIcon />}
                  </IconButton>
                </Tooltip>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  </TableContainer>
);

export default SupplierTable;
