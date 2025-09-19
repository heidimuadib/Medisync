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
}

const ProductTable: React.FC<ProductTableProps> = ({ products, onEdit, onReceive, onAdjust }) => (
  <TableContainer component={Paper} sx={{ mb: 3 }}>
    <Table size="small">
      <TableHead>
        <TableRow>
          <TableCell>Brand Name</TableCell>
          <TableCell>Generic Name</TableCell>
          <TableCell>Category</TableCell>
          <TableCell>Subcategory</TableCell>
          <TableCell>Supplier</TableCell>
          <TableCell align="right">Qty On Hand</TableCell>
          <TableCell align="right">Sell Price</TableCell>
          <TableCell align="center" width={220}>Actions</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {products.map((product) => (
          <TableRow key={product.id}>
            <TableCell>{product.product_name}</TableCell>
            <TableCell>{product.generic_name || '-'}</TableCell>
            <TableCell>{product.category || '-'}</TableCell>
            <TableCell>{product.subcategory || '-'}</TableCell>
            <TableCell>{product.supplier || '-'}</TableCell>
            <TableCell align="right">{product.quantity_on_hand ?? 0}</TableCell>
            <TableCell align="right">₱{Number(product.selling_price ?? 0).toFixed(2)}</TableCell>
            <TableCell align="center">
              <IconButton color="primary" onClick={() => onEdit(product)} size="small" title="Edit">
                <EditIcon />
              </IconButton>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </TableContainer>
);

export default ProductTable;
