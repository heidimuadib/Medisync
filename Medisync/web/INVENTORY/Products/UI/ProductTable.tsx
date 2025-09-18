import React from 'react';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { Product } from '../brain/useProductList';

interface ProductTableProps {
  products: Product[];
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

const ProductTable: React.FC<ProductTableProps> = ({ products, onEdit, onDelete }) => (
  <TableContainer component={Paper} sx={{ mb: 3 }}>
    <Table size="small">
      <TableHead>
        <TableRow>
          <TableCell>Product Name</TableCell>
          <TableCell>Category</TableCell>
          <TableCell>Supplier</TableCell>
          <TableCell align="right">Quantity on Hand</TableCell>
          <TableCell align="right">Selling Price</TableCell>
          <TableCell align="center">Actions</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {products.map((product) => (
          <TableRow key={product.id}>
            <TableCell>{product.productName}</TableCell>
            <TableCell>{product.category}</TableCell>
            <TableCell>{product.supplier}</TableCell>
            <TableCell align="right">{product.quantityOnHand}</TableCell>
            <TableCell align="right">₱{product.sellingPrice.toFixed(2)}</TableCell>
            <TableCell align="center">
              <IconButton color="primary" onClick={() => onEdit(product.id)} size="small">
                <EditIcon />
              </IconButton>
              <IconButton color="error" onClick={() => onDelete(product.id)} size="small">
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
