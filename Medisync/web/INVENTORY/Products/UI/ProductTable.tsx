import React from 'react';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { Product } from '../brain/useProductList';

interface ProductTableProps {
  products: Product[];
  onEdit: (p: Product) => void;
  onReceive: (p: Product) => void;
  onAdjust: (p: Product) => void;
  onDelete: (p: Product) => void;
}

const ProductTable: React.FC<ProductTableProps> = ({ products, onEdit, onReceive, onAdjust, onDelete }) => (
  <TableContainer component={Paper} sx={{ mb: 3, borderRadius: 4, boxShadow: '0 8px 32px rgba(59,130,246,0.10)', background: 'rgba(255,255,255,0.85)', border: '1px solid #e0e7ef' }}>
    <Table size="small" sx={{ minWidth: 900 }}>
      <TableHead>
        <TableRow sx={{ background: 'linear-gradient(90deg, #f0f4ff 0%, #e0e7ef 100%)' }}>
          <TableCell sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: 1, fontSize: '1rem', borderBottom: '2px solid #3b82f6' }}>Brand Name</TableCell>
          <TableCell sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: 1, fontSize: '1rem', borderBottom: '2px solid #3b82f6' }}>Generic Name</TableCell>
          <TableCell sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: 1, fontSize: '1rem', borderBottom: '2px solid #3b82f6' }}>Category</TableCell>
          <TableCell sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: 1, fontSize: '1rem', borderBottom: '2px solid #3b82f6' }}>Subcategory</TableCell>
          <TableCell sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: 1, fontSize: '1rem', borderBottom: '2px solid #3b82f6' }}>Supplier</TableCell>
          <TableCell align="right" sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: 1, fontSize: '1rem', borderBottom: '2px solid #3b82f6' }}>Qty On Hand</TableCell>
          <TableCell align="right" sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: 1, fontSize: '1rem', borderBottom: '2px solid #3b82f6' }}>Sell Price</TableCell>
          <TableCell align="center" width={220} sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: 1, fontSize: '1rem', borderBottom: '2px solid #3b82f6' }}>Actions</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {products.map((product) => (
          <TableRow key={product.id} sx={{ transition: 'background 0.2s', '&:hover': { background: 'rgba(59,130,246,0.07)' } }}>
            <TableCell>{product.brand_name}</TableCell>
            <TableCell>{product.generic_name}</TableCell>
            <TableCell>{product.category}</TableCell>
            <TableCell>{product.subcategory}</TableCell>
            <TableCell>{product.supplier || '-'}</TableCell>
            <TableCell align="right">{product.qty_on_hand}</TableCell>
            <TableCell align="right">₱{Number(product.sell_price).toFixed(2)}</TableCell>
            <TableCell align="center">
              <IconButton color="primary" onClick={() => onEdit(product)} size="small" title="Edit" sx={{ mx: 0.5, bgcolor: '#f0f4ff', borderRadius: 2, boxShadow: '0 2px 8px rgba(59,130,246,0.10)', transition: 'all 0.2s', '&:hover': { bgcolor: '#3b82f6', color: '#fff' } }}>
                <EditIcon />
              </IconButton>
              <IconButton color="error" onClick={() => onDelete(product)} size="small" title="Delete" sx={{ mx: 0.5, bgcolor: '#fff1f2', borderRadius: 2, boxShadow: '0 2px 8px rgba(239,68,68,0.10)', transition: 'all 0.2s', '&:hover': { bgcolor: '#ef4444', color: '#fff' } }}>
                <DeleteIcon />
              </IconButton>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </TableContainer>
);

export default ProductTable;
