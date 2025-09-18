import React from 'react';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { Supplier } from '../brain/useSupplierList';

interface SupplierTableProps {
  suppliers: Supplier[];
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

const SupplierTable: React.FC<SupplierTableProps> = ({ suppliers, onEdit, onDelete }) => (
  <TableContainer component={Paper} sx={{ mb: 3 }}>
    <Table size="small">
      <TableHead>
        <TableRow>
          <TableCell>Supplier Name</TableCell>
          <TableCell>Contact Person</TableCell>
          <TableCell>Phone Number</TableCell>
          <TableCell align="center">Actions</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {suppliers.map((supplier) => (
          <TableRow key={supplier.id}>
            <TableCell>{supplier.name}</TableCell>
            <TableCell>{supplier.contactPerson}</TableCell>
            <TableCell>{supplier.phoneNumber}</TableCell>
            <TableCell align="center">
              <IconButton color="primary" onClick={() => onEdit(supplier.id)} size="small">
                <EditIcon />
              </IconButton>
              <IconButton color="error" onClick={() => onDelete(supplier.id)} size="small">
                <DeleteIcon />
              </IconButton>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </TableContainer>
);

export default SupplierTable;
