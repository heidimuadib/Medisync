import React, { useState, useEffect } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Grid, TextField, MenuItem } from '@mui/material';
import { Product } from '../brain/useProductList';

export const AddEditProductModal = ({ open, onClose, onSubmit, product, categories }: { open: boolean; onClose: () => void; onSubmit: (payload: any) => void; product?: Product | null; categories?: { id: string; name: string }[]; }) => {
  const [form, setForm] = useState<any>({ product_name: '', generic_name: '', description: '', category_id: '', supplier_id: '', cost_price: '', selling_price: '', reorder_point: '', quantity_on_hand: '' });
  useEffect(() => {
    if (product) {
      setForm({
        product_name: product.product_name || '',
        generic_name: product.generic_name || '',
        description: product.description || '',
        category_id: '',
        supplier_id: '',
        cost_price: product.cost_price ?? '',
        selling_price: product.selling_price ?? '',
        reorder_point: product.reorder_point ?? '',
        quantity_on_hand: product.quantity_on_hand ?? ''
      });
    } else {
      setForm({ product_name: '', generic_name: '', description: '', category_id: '', supplier_id: '', cost_price: '', selling_price: '', reorder_point: '', quantity_on_hand: '' });
    }
  }, [product, open]);
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));
  const handleSubmit = () => onSubmit({ ...form, cost_price: Number(form.cost_price), selling_price: Number(form.selling_price), reorder_point: Number(form.reorder_point), quantity_on_hand: form.quantity_on_hand === '' ? undefined : Number(form.quantity_on_hand) });
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{product ? 'Edit Product' : 'Add New Product'}</DialogTitle>
      <DialogContent>
        <Grid container spacing={2} sx={{ mt: 0 }}>
          <Grid item xs={12}><TextField fullWidth label="Product Name" value={form.product_name} onChange={e => set('product_name', e.target.value)} required /></Grid>
          <Grid item xs={12}><TextField fullWidth label="Generic Name" value={form.generic_name} onChange={e => set('generic_name', e.target.value)} /></Grid>
          <Grid item xs={12}><TextField fullWidth label="Description" value={form.description} onChange={e => set('description', e.target.value)} multiline rows={3} /></Grid>
          <Grid item xs={6}><TextField fullWidth label="Cost Price" type="number" value={form.cost_price} onChange={e => set('cost_price', e.target.value)} required /></Grid>
          <Grid item xs={6}><TextField fullWidth label="Selling Price" type="number" value={form.selling_price} onChange={e => set('selling_price', e.target.value)} required /></Grid>
          <Grid item xs={12}>
            <TextField select fullWidth label="Category" value={form.category_id} onChange={e => set('category_id', e.target.value)}>
              <MenuItem value="">None</MenuItem>
              {(categories || []).map(c => (
                <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={6}><TextField fullWidth label="Reorder Point" type="number" value={form.reorder_point} onChange={e => set('reorder_point', e.target.value)} /></Grid>
          <Grid item xs={6}><TextField fullWidth label="Qty On Hand" type="number" value={form.quantity_on_hand} onChange={e => set('quantity_on_hand', e.target.value)} /></Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={handleSubmit}>{product ? 'Save' : 'Add'}</Button>
      </DialogActions>
    </Dialog>
  );
};

export const ReceiveStockModal = ({ open, onClose, onSubmit }: { open: boolean; onClose: () => void; onSubmit: (payload: any) => void; }) => {
  const [form, setForm] = useState<any>({ quantity: '', batch_number: '', expiry_date: '' });
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));
  const handleSubmit = () => onSubmit({ quantity: Number(form.quantity), batch_number: form.batch_number, expiry_date: form.expiry_date });
  useEffect(() => { if (!open) setForm({ quantity: '', batch_number: '', expiry_date: '' }); }, [open]);
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Receive Stock</DialogTitle>
      <DialogContent>
        <Grid container spacing={2} sx={{ mt: 0 }}>
          <Grid item xs={12}><TextField fullWidth label="Quantity" type="number" value={form.quantity} onChange={e => set('quantity', e.target.value)} required /></Grid>
          <Grid item xs={12}><TextField fullWidth label="Batch Number" value={form.batch_number} onChange={e => set('batch_number', e.target.value)} required /></Grid>
          <Grid item xs={12}><TextField fullWidth label="Expiry Date" type="date" value={form.expiry_date} onChange={e => set('expiry_date', e.target.value)} InputLabelProps={{ shrink: true }} required /></Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={handleSubmit}>Add to Stock</Button>
      </DialogActions>
    </Dialog>
  );
};

export const AdjustStockModal = ({ open, onClose, onSubmit, current }: { open: boolean; onClose: () => void; onSubmit: (payload: any) => void; current: number; }) => {
  const [form, setForm] = useState<any>({ new_quantity: String(current ?? 0), reason: '' });
  useEffect(() => { setForm({ new_quantity: String(current ?? 0), reason: '' }); }, [current, open]);
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));
  const handleSubmit = () => onSubmit({ new_quantity: Number(form.new_quantity), reason: form.reason });
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Adjust Stock</DialogTitle>
      <DialogContent>
        <Grid container spacing={2} sx={{ mt: 0 }}>
          <Grid item xs={12}><TextField fullWidth label="New Quantity" type="number" value={form.new_quantity} onChange={e => set('new_quantity', e.target.value)} required /></Grid>
          <Grid item xs={12}><TextField fullWidth label="Reason" value={form.reason} onChange={e => set('reason', e.target.value)} /></Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={handleSubmit}>Submit Adjustment</Button>
      </DialogActions>
    </Dialog>
  );
};


