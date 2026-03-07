import React from 'react';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton, Chip } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { Product } from '../brain/useProductList';
import InventoryIcon from '@mui/icons-material/Inventory';
import TuneIcon from '@mui/icons-material/Tune';

interface ProductTableProps {
  products: Product[];
  onEdit: (p: Product) => void;
  onReceive: (p: Product) => void;
  onAdjust: (p: Product) => void;
  onToggleActive: (p: Product) => void;
}

const ProductTable: React.FC<ProductTableProps> = ({ products, onEdit, onReceive, onAdjust, onToggleActive }) => (
  <TableContainer component={Paper} sx={{ mb: 3, borderRadius: 4, boxShadow: '0 8px 32px rgba(59,130,246,0.10)', background: 'rgba(255,255,255,0.85)', border: '1px solid #e0e7ef' }}>
    <Table size="small" sx={{ minWidth: 900 }}>
      <TableHead>
        <TableRow sx={{ background: 'linear-gradient(90deg, #f0f4ff 0%, #e0e7ef 100%)' }}>
          <TableCell sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: 1, fontSize: '1rem', borderBottom: '2px solid #3b82f6' }}>Brand Name</TableCell>
          <TableCell sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: 1, fontSize: '1rem', borderBottom: '2px solid #3b82f6' }}>Generic Name</TableCell>
          <TableCell sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: 1, fontSize: '1rem', borderBottom: '2px solid #3b82f6' }}>Category</TableCell>
          <TableCell sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: 1, fontSize: '1rem', borderBottom: '2px solid #3b82f6' }}>Subcategory</TableCell>
          <TableCell sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: 1, fontSize: '1rem', borderBottom: '2px solid #3b82f6' }}>Supplier</TableCell>
          <TableCell align="right" sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: 1, fontSize: '1rem', borderBottom: '2px solid #3b82f6' }}>Stock</TableCell>
          <TableCell align="right" sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: 1, fontSize: '1rem', borderBottom: '2px solid #3b82f6' }}>Price</TableCell>
          <TableCell align="center" sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: 1, fontSize: '1rem', borderBottom: '2px solid #3b82f6' }}>Status</TableCell>
          <TableCell align="center" width={280} sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: 1, fontSize: '1rem', borderBottom: '2px solid #3b82f6' }}>Actions</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {products.map((product) => (
          <TableRow key={product.id} sx={{ transition: 'background 0.2s', '&:hover': { background: 'rgba(59,130,246,0.07)' } }}>
            <TableCell sx={{ opacity: product.is_active ? 1 : 0.5 }}>{product.brand_name}</TableCell>
            <TableCell sx={{ opacity: product.is_active ? 1 : 0.5 }}>{product.generic_name}</TableCell>
            <TableCell sx={{ opacity: product.is_active ? 1 : 0.5 }}>{product.category}</TableCell>
            <TableCell sx={{ opacity: product.is_active ? 1 : 0.5 }}>{product.subcategory}</TableCell>
            <TableCell sx={{ opacity: product.is_active ? 1 : 0.5 }}>{product.supplier || '-'}</TableCell>
            <TableCell align="right">
              <Chip
                label={product.qty_on_hand}
                color={product.qty_on_hand <= product.reorder_point ? 'warning' : 'info'}
                size="small"
                sx={{ fontWeight: 700, borderRadius: 1.5 }}
              />
            </TableCell>
            <TableCell align="right" sx={{ opacity: product.is_active ? 1 : 0.5, fontWeight: 600 }}>₱{Number(product.sell_price).toFixed(2)}</TableCell>
            <TableCell align="center">
              <Chip
                label={product.is_active ? 'Active' : 'Inactive'}
                color={product.is_active ? 'success' : 'default'}
                size="small"
                sx={{ fontWeight: 600, borderRadius: 1.5 }}
              />
            </TableCell>
            <TableCell align="center">
              <IconButton color="info" onClick={() => onReceive(product)} size="small" title="Receive Stock" sx={{ mx: 0.5, bgcolor: '#f0fdf4', borderRadius: 2, '&:hover': { bgcolor: '#22c55e', color: '#fff' } }}>
                <InventoryIcon />
              </IconButton>
              <IconButton color="secondary" onClick={() => onAdjust(product)} size="small" title="Adjust Stock" sx={{ mx: 0.5, bgcolor: '#fff7ed', borderRadius: 2, '&:hover': { bgcolor: '#f59e0b', color: '#fff' } }}>
                <TuneIcon />
              </IconButton>
              <IconButton color="primary" onClick={() => onEdit(product)} size="small" title="Edit" sx={{ mx: 0.5, bgcolor: '#f0f4ff', borderRadius: 2, '&:hover': { bgcolor: '#3b82f6', color: '#fff' } }}>
                <EditIcon />
              </IconButton>
              <IconButton
                color={product.is_active ? 'error' : 'success'}
                onClick={() => onToggleActive(product)}
                size="small"
                title={product.is_active ? 'Mark as Inactive' : 'Mark as Active'}
                sx={{
                  mx: 0.5,
                  bgcolor: product.is_active ? '#fff1f2' : '#f0fdf4',
                  borderRadius: 2,
                  boxShadow: product.is_active ? '0 2px 8px rgba(239,68,68,0.10)' : '0 2px 8px rgba(34,197,94,0.10)',
                  transition: 'all 0.2s',
                  '&:hover': {
                    bgcolor: product.is_active ? '#ef4444' : '#22c55e',
                    color: '#fff'
                  }
                }}
              >
                {product.is_active ? <BlockIcon /> : <CheckCircleIcon />}
              </IconButton>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </TableContainer>
);

export default ProductTable;
