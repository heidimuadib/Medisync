import React, { useState, useEffect } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Grid, TextField, MenuItem, Box, Typography, IconButton } from '@mui/material';
import { Product } from '../brain/useProductList';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DeleteIcon from '@mui/icons-material/Delete';

export const AddEditProductModal = ({ open, onClose, onSubmit, product, categories, onDeleteImage }: { open: boolean; onClose: () => void; onSubmit: (payload: any) => void; product?: Product | null; categories?: { id: string; name: string }[]; onDeleteImage?: (id: string) => void; }) => {
  const [form, setForm] = useState<any>({ brand_name: '', generic_name: '', category: '', subcategory: '', supplier_id: '', cost_price: '', sell_price: '', reorder_point: '', qty_on_hand: '', image_url: '' });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  
  useEffect(() => {
    if (product) {
      setForm({
        brand_name: product.brand_name || '',
        generic_name: product.generic_name || '',
        category: product.category || '',
        subcategory: product.subcategory || '',
        supplier_id: '',
        cost_price: product.cost_price ?? '',
        sell_price: product.sell_price ?? '',
        reorder_point: product.reorder_point ?? '',
        qty_on_hand: product.qty_on_hand ?? '',
        image_url: product.image_url || ''
      });
      setImagePreview(product.image_url || '');
    } else {
      setForm({ brand_name: '', generic_name: '', category: '', subcategory: '', supplier_id: '', cost_price: '', sell_price: '', reorder_point: '', qty_on_hand: '', image_url: '' });
      setImagePreview('');
    }
    setImageFile(null);
  }, [product, open]);
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));
  
  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = async () => {
    setImageFile(null);
    setImagePreview('');
    set('image_url', '');
    
    // If editing an existing product with an image, delete it from server
    if (product?.id && product?.image_url && onDeleteImage) {
      try {
        await onDeleteImage(product.id);
      } catch (error) {
        console.error('Error deleting image:', error);
        // Still clear the UI even if server deletion fails
      }
    }
  };

  const handleSubmit = () => {
    const payload: any = { 
      ...form, 
      cost_price: Number(form.cost_price), 
      sell_price: Number(form.sell_price), 
      reorder_point: Number(form.reorder_point), 
      qty_on_hand: form.qty_on_hand === '' ? undefined : Number(form.qty_on_hand)
    };
    if (imageFile) payload.image = imageFile;
    // If image was deleted and no new image is uploaded, remove image_url from payload
    if (!imageFile && !form.image_url) {
      delete payload.image_url;
    }
    onSubmit(payload);
  };
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{product ? 'Edit Product' : 'Add New Product'}</DialogTitle>
      <DialogContent>
        <Grid container spacing={2} sx={{ mt: 0 }}>
          <Grid item xs={12}><TextField fullWidth label="Brand Name" value={form.brand_name} onChange={e => set('brand_name', e.target.value)} required /></Grid>
          <Grid item xs={12}><TextField fullWidth label="Generic Name" value={form.generic_name} onChange={e => set('generic_name', e.target.value)} required /></Grid>
          <Grid item xs={6}><TextField fullWidth label="Category" value={form.category} onChange={e => set('category', e.target.value)} required /></Grid>
          <Grid item xs={6}><TextField fullWidth label="Subcategory" value={form.subcategory} onChange={e => set('subcategory', e.target.value)} required /></Grid>
          
          {/* Image Upload Section */}
          <Grid item xs={12}>
            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>Product Image</Typography>
            <Box sx={{ border: '2px dashed #e0e0e0', borderRadius: 2, p: 2, textAlign: 'center', bgcolor: '#fafafa' }}>
              {imagePreview ? (
                <Box sx={{ position: 'relative', display: 'inline-block' }}>
                  <img 
                    src={imagePreview} 
                    alt="Product preview" 
                    style={{ 
                      maxWidth: '200px', 
                      maxHeight: '200px', 
                      objectFit: 'contain',
                      borderRadius: '8px'
                    }} 
                  />
                  <IconButton
                    onClick={handleRemoveImage}
                    sx={{ 
                      position: 'absolute', 
                      top: -10, 
                      right: -10, 
                      bgcolor: 'error.main', 
                      color: 'white',
                      '&:hover': { bgcolor: 'error.dark' }
                    }}
                    size="small"
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Box>
              ) : (
                <Box>
                  <CloudUploadIcon sx={{ fontSize: 48, color: '#9e9e9e', mb: 1 }} />
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Click to upload product image
                  </Typography>
                  <Button
                    variant="outlined"
                    component="label"
                    startIcon={<CloudUploadIcon />}
                    sx={{ textTransform: 'none' }}
                  >
                    Choose Image
                    <input
                      type="file"
                      hidden
                      accept="image/*"
                      onChange={handleImageUpload}
                    />
                  </Button>
                </Box>
              )}
            </Box>
          </Grid>
          
          <Grid item xs={6}><TextField fullWidth label="Cost Price" type="number" value={form.cost_price} onChange={e => set('cost_price', e.target.value)} required /></Grid>
          <Grid item xs={6}><TextField fullWidth label="Sell Price" type="number" value={form.sell_price} onChange={e => set('sell_price', e.target.value)} required /></Grid>
          <Grid item xs={6}><TextField fullWidth label="Reorder Point" type="number" value={form.reorder_point} onChange={e => set('reorder_point', e.target.value)} /></Grid>
          <Grid item xs={6}><TextField fullWidth label="Qty On Hand" type="number" value={form.qty_on_hand} onChange={e => set('qty_on_hand', e.target.value)} /></Grid>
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


