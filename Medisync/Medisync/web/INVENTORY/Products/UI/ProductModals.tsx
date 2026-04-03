import React, { useState, useEffect } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Grid, TextField, MenuItem, Box, Typography, IconButton, CircularProgress } from '@mui/material';
import { Product } from '../brain/useProductList';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DeleteIcon from '@mui/icons-material/Delete';

export const AddEditProductModal = ({ open, onClose, onSubmit, product, categories, onDeleteImage, submitting }: { open: boolean; onClose: () => void; onSubmit: (payload: any) => void; product?: Product | null; categories?: { id: string; name: string }[]; onDeleteImage?: (id: string) => void; submitting?: boolean; }) => {
  const [form, setForm] = useState<any>({ brand_name: '', generic_name: '', category: '', subcategory: '', supplier_id: '', sell_price: '', cost_price: '0', reorder_point: '0', image_url: '' });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [fetching, setFetching] = useState(false);

  const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace('/api', '');

  useEffect(() => {
    if (product) {
      setForm({
        brand_name: product.brand_name || '',
        generic_name: product.generic_name || '',
        category: product.category || '',
        subcategory: product.subcategory || '',
        supplier_id: '',
        sell_price: product.sell_price ?? '',
        cost_price: product.cost_price ?? '0',
        reorder_point: product.reorder_point ?? '0',
        image_url: product.image_url || ''
      });

      // Construct full preview URL
      if (product.image_url) {
        if (product.image_url.startsWith('http')) {
          setImagePreview(product.image_url);
        } else {
          setImagePreview(`${API_URL}${product.image_url}`);
        }
      } else {
        setImagePreview('');
      }
    } else {
      setForm({ brand_name: '', generic_name: '', category: '', subcategory: '', supplier_id: '', sell_price: '', cost_price: '0', reorder_point: '0', image_url: '' });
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

  const fetchDrugImage = async () => {
    const query = form.brand_name || form.generic_name;
    if (!query) return;
    
    setFetching(true);
    try {
      // Use our backend proxy to avoid CORS issues
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/inventory/products/fetch-medicine-image?query=${encodeURIComponent(query)}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const data = await response.json();
      
      if (response.ok && data.imageUrl) {
        setImagePreview(data.imageUrl);
        set('image_url', data.imageUrl);
        setImageFile(null);
      } else {
        alert(data.message || 'Could not find medicine photo in database.');
      }
    } catch (error: any) {
      console.error('Error fetching drug image:', error);
      alert('Failed to connect to the medicine image service.');
    } finally {
      setFetching(false);
    }
  };

  const handleSubmit = () => {
    const payload: any = {
      ...form,
      sell_price: Number(form.sell_price),
      cost_price: Number(form.cost_price),
      reorder_point: Number(form.reorder_point)
    };
    if (imageFile) payload.image = imageFile;
    // If image was deleted and no new image is uploaded, remove image_url from payload
    if (!imageFile && !form.image_url) {
      delete payload.image_url;
    }
    onSubmit(payload);
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      PaperProps={{
        sx: {
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          borderRadius: 4,
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
          border: '1px solid rgba(0, 0, 0, 0.08)',
          overflow: 'hidden',
        }
      }}
    >
      {/* Header */}
      <DialogTitle
        sx={{
          fontWeight: 800,
          fontSize: '1.75rem',
          color: '#1e293b',
          letterSpacing: '-0.02em',
          pb: 1.5,
          pt: 3,
          px: 3,
          background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.05) 0%, rgba(147, 51, 234, 0.05) 100%)',
          borderBottom: '1px solid rgba(0, 0, 0, 0.06)',
        }}
      >
        {product ? 'Edit Product' : 'Add New Product'}
      </DialogTitle>

      <DialogContent sx={{ px: 3, py: 3 }}>
        <Grid container spacing={3}>
          {/* Basic Information Section */}
          <Grid item xs={12}>
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: 700,
                color: '#1e293b',
                mb: 2,
                fontSize: '1rem',
                letterSpacing: '-0.01em'
              }}
            >
              Basic Information
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Brand Name"
              value={form.brand_name}
              onChange={e => set('brand_name', e.target.value)}
              required
              variant="outlined"
              InputProps={{
                sx: {
                  borderRadius: 2.5,
                  bgcolor: '#ffffff',
                  fontSize: '0.95rem',
                  fontWeight: 500,
                  '&:focus-within': {
                    bgcolor: '#ffffff',
                  }
                }
              }}
              InputLabelProps={{
                sx: {
                  fontWeight: 600,
                  color: '#64748b',
                }
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  '& fieldset': {
                    borderColor: 'rgba(0, 0, 0, 0.12)',
                    borderWidth: '1.5px',
                  },
                  '&:hover fieldset': {
                    borderColor: '#3b82f6',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#3b82f6',
                    borderWidth: '2px',
                  },
                },
              }}
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <TextField
                fullWidth
                label="Generic Name"
                value={form.generic_name}
                onChange={e => set('generic_name', e.target.value)}
                required
                variant="outlined"
                InputProps={{
                  sx: {
                    borderRadius: 2.5,
                    bgcolor: '#ffffff',
                    fontSize: '0.95rem',
                    fontWeight: 500,
                  }
                }}
                InputLabelProps={{
                  sx: {
                    fontWeight: 600,
                    color: '#64748b',
                  }
                }}
                sx={{
                  flex: 1,
                  '& .MuiOutlinedInput-root': {
                    '& fieldset': {
                      borderColor: 'rgba(0, 0, 0, 0.12)',
                      borderWidth: '1.5px',
                    },
                    '&:hover fieldset': {
                      borderColor: '#3b82f6',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: '#3b82f6',
                      borderWidth: '2px',
                    },
                  },
                }}
              />
              <Button
                variant="contained"
                onClick={fetchDrugImage}
                disabled={fetching || (!form.brand_name && !form.generic_name)}
                startIcon={fetching ? <CircularProgress size={16} color="inherit" /> : <CloudUploadIcon />}
                sx={{
                  minWidth: 120,
                  borderRadius: 2.5,
                  textTransform: 'none',
                  fontWeight: 700,
                  bgcolor: '#3b82f6',
                  boxShadow: '0 4px 12px rgba(59, 130, 246, 0.2)',
                }}
              >
                {fetching ? 'Fetching...' : 'Fetch Photo'}
              </Button>
            </Box>
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Category"
              value={form.category}
              onChange={e => set('category', e.target.value)}
              required
              variant="outlined"
              InputProps={{
                sx: {
                  borderRadius: 2.5,
                  bgcolor: '#ffffff',
                  fontSize: '0.95rem',
                  fontWeight: 500,
                }
              }}
              InputLabelProps={{
                sx: {
                  fontWeight: 600,
                  color: '#64748b',
                }
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  '& fieldset': {
                    borderColor: 'rgba(0, 0, 0, 0.12)',
                    borderWidth: '1.5px',
                  },
                  '&:hover fieldset': {
                    borderColor: '#3b82f6',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#3b82f6',
                    borderWidth: '2px',
                  },
                },
              }}
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Subcategory"
              value={form.subcategory}
              onChange={e => set('subcategory', e.target.value)}
              required
              variant="outlined"
              InputProps={{
                sx: {
                  borderRadius: 2.5,
                  bgcolor: '#ffffff',
                  fontSize: '0.95rem',
                  fontWeight: 500,
                }
              }}
              InputLabelProps={{
                sx: {
                  fontWeight: 600,
                  color: '#64748b',
                }
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  '& fieldset': {
                    borderColor: 'rgba(0, 0, 0, 0.12)',
                    borderWidth: '1.5px',
                  },
                  '&:hover fieldset': {
                    borderColor: '#3b82f6',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#3b82f6',
                    borderWidth: '2px',
                  },
                },
              }}
            />
          </Grid>

          {/* Pricing Section */}
          <Grid item xs={12}>
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: 700,
                color: '#1e293b',
                mb: 2,
                mt: 1,
                fontSize: '1rem',
                letterSpacing: '-0.01em'
              }}
            >
              Pricing
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Sell Price"
              type="number"
              value={form.sell_price}
              onChange={e => set('sell_price', e.target.value)}
              required
              variant="outlined"
              InputProps={{
                sx: {
                  borderRadius: 2.5,
                  bgcolor: '#ffffff',
                  fontSize: '0.95rem',
                  fontWeight: 600,
                },
                startAdornment: <Typography sx={{ color: '#64748b', mr: 1, fontWeight: 600 }}>₱</Typography>
              }}
              InputLabelProps={{ shrink: true, sx: { fontWeight: 600, color: '#64748b' } }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  '& fieldset': { borderColor: 'rgba(0, 0, 0, 0.12)', borderWidth: '1.5px' },
                  '&:hover fieldset': { borderColor: '#10b981' },
                  '&.Mui-focused fieldset': { borderColor: '#10b981', borderWidth: '2px' },
                },
              }}
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Reorder Point"
              type="number"
              value={form.reorder_point}
              onChange={e => set('reorder_point', e.target.value)}
              required
              variant="outlined"
              helperText="Alert when stock falls below this level"
              InputProps={{
                sx: {
                  borderRadius: 2.5,
                  bgcolor: '#ffffff',
                  fontSize: '0.95rem',
                  fontWeight: 600,
                }
              }}
              InputLabelProps={{ shrink: true, sx: { fontWeight: 600, color: '#64748b' } }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  '& fieldset': { borderColor: 'rgba(0, 0, 0, 0.12)', borderWidth: '1.5px' },
                  '&:hover fieldset': { borderColor: '#3b82f6' },
                  '&.Mui-focused fieldset': { borderColor: '#3b82f6', borderWidth: '2px' },
                },
              }}
            />
          </Grid>

          {/* Image Upload Section */}
          <Grid item xs={12}>
            <Box sx={{ mt: 1 }}>
              <Typography
                variant="subtitle1"
                sx={{
                  fontWeight: 700,
                  color: '#1e293b',
                  mb: 2,
                  fontSize: '1rem',
                  letterSpacing: '-0.01em'
                }}
              >
                Product Image
              </Typography>
              <Box
                sx={{
                  border: '2px dashed rgba(59, 130, 246, 0.3)',
                  borderRadius: 3,
                  p: 3,
                  textAlign: 'center',
                  bgcolor: 'rgba(59, 130, 246, 0.02)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    borderColor: '#3b82f6',
                    bgcolor: 'rgba(59, 130, 246, 0.05)',
                    transform: 'translateY(-2px)',
                  }
                }}
              >
                {imagePreview ? (
                  <Box sx={{ position: 'relative', display: 'inline-block' }}>
                    <img
                      src={imagePreview}
                      alt="Product preview"
                      style={{
                        maxWidth: '240px',
                        maxHeight: '240px',
                        objectFit: 'contain',
                        borderRadius: '12px',
                        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)'
                      }}
                    />
                    <IconButton
                      onClick={handleRemoveImage}
                      sx={{
                        position: 'absolute',
                        top: -8,
                        right: -8,
                        bgcolor: '#ef4444',
                        color: 'white',
                        boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)',
                        width: 32,
                        height: 32,
                        '&:hover': {
                          bgcolor: '#dc2626',
                          transform: 'scale(1.1)',
                        }
                      }}
                      size="small"
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                ) : (
                  <Box>
                    <CloudUploadIcon sx={{ fontSize: 56, color: '#3b82f6', mb: 1.5, opacity: 0.8 }} />
                    <Typography
                      variant="body2"
                      sx={{
                        mb: 2.5,
                        color: '#64748b',
                        fontWeight: 500,
                        fontSize: '0.95rem'
                      }}
                    >
                      Click to upload product image
                    </Typography>
                    <Button
                      variant="outlined"
                      component="label"
                      startIcon={<CloudUploadIcon />}
                      sx={{
                        textTransform: 'none',
                        borderRadius: 2.5,
                        borderColor: '#3b82f6',
                        color: '#3b82f6',
                        fontWeight: 600,
                        px: 3,
                        py: 1,
                        borderWidth: '1.5px',
                        '&:hover': {
                          borderColor: '#2563eb',
                          bgcolor: 'rgba(59, 130, 246, 0.08)',
                          borderWidth: '1.5px',
                        }
                      }}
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
            </Box>
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions
        sx={{
          px: 3,
          pb: 3,
          pt: 2,
          justifyContent: 'flex-end',
          gap: 2,
          borderTop: '1px solid rgba(0, 0, 0, 0.06)',
          bgcolor: 'rgba(248, 250, 252, 0.5)',
        }}
      >
        <Button
          onClick={onClose}
          disabled={submitting}
          sx={{
            borderRadius: 2.5,
            fontWeight: 600,
            color: '#64748b',
            bgcolor: 'transparent',
            px: 3,
            py: 1,
            textTransform: 'none',
            fontSize: '0.95rem',
            '&:hover': {
              bgcolor: '#f1f5f9',
              color: '#475569',
            }
          }}
        >
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={submitting}
          startIcon={submitting ? <CircularProgress size={20} color="inherit" /> : null}
          sx={{
            borderRadius: 2.5,
            fontWeight: 600,
            bgcolor: '#3b82f6',
            px: 3,
            py: 1,
            textTransform: 'none',
            fontSize: '0.95rem',
            boxShadow: '0 4px 12px rgba(59, 130, 246, 0.25)',
            '&:hover': {
              bgcolor: '#2563eb',
              boxShadow: '0 6px 16px rgba(59, 130, 246, 0.35)',
              transform: 'translateY(-1px)',
            },
            transition: 'all 0.2s ease',
            '&.Mui-disabled': {
              bgcolor: 'rgba(59, 130, 246, 0.5)',
              color: 'rgba(255, 255, 255, 0.8)',
            }
          }}
        >
          {submitting ? (product ? 'Saving...' : 'Adding...') : (product ? 'Save Changes' : 'Add Product')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export const ReceiveStockModal = ({ open, onClose, onSubmit }: { open: boolean; onClose: () => void; onSubmit: (payload: any) => void; }) => {
  const [form, setForm] = useState<any>({ quantity: '', batch_number: '', expiry_month: '', expiry_year: '', cost_price: '' });
  
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 10 }, (_, i) => currentYear + i);

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));
  
  const handleSubmit = () => {
    // Construct expiry date string (YYYY-MM-DD), defaulting to last day of month or 28th for safety
    const expiryDate = form.expiry_year && form.expiry_month 
      ? `${form.expiry_year}-${String(form.expiry_month).padStart(2, '0')}-01`
      : '';
      
    onSubmit({ 
      quantity: Number(form.quantity), 
      batch_number: form.batch_number, 
      expiry_date: expiryDate, 
      cost_price: Number(form.cost_price) 
    });
  };

  useEffect(() => { 
    if (!open) setForm({ quantity: '', batch_number: '', expiry_month: '', expiry_year: '', cost_price: '' }); 
  }, [open]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>Receive Stock</DialogTitle>
      <DialogContent>
        <Grid container spacing={3} sx={{ mt: 0.5 }}>
          <Grid item xs={12} sm={6}>
            <TextField 
              fullWidth 
              label="Quantity" 
              type="number" 
              value={form.quantity} 
              onChange={e => set('quantity', e.target.value)} 
              required 
              InputProps={{ sx: { fontSize: '1.1rem', fontWeight: 600 } }}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField 
              fullWidth 
              label="Cost Price" 
              type="number" 
              value={form.cost_price} 
              onChange={e => set('cost_price', e.target.value)} 
              required 
              InputProps={{ 
                sx: { fontSize: '1.1rem', fontWeight: 600 },
                startAdornment: <Typography sx={{ mr: 0.5, fontWeight: 700, color: '#64748b' }}>₱</Typography>
              }}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField 
              fullWidth 
              label="Batch Number" 
              value={form.batch_number} 
              onChange={e => set('batch_number', e.target.value)} 
              required 
              placeholder="e.g. BATCH-2024-001"
            />
          </Grid>
          <Grid item xs={12}>
            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600, color: '#64748b' }}>Expiry Date</Typography>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <TextField
                  select
                  fullWidth
                  label="Month"
                  value={form.expiry_month}
                  onChange={e => set('expiry_month', e.target.value)}
                  required
                >
                  {months.map((m, i) => (
                    <MenuItem key={m} value={i + 1}>{m}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={6}>
                <TextField
                  select
                  fullWidth
                  label="Year"
                  value={form.expiry_year}
                  onChange={e => set('expiry_year', e.target.value)}
                  required
                >
                  {years.map(y => (
                    <MenuItem key={y} value={y}>{y}</MenuItem>
                  ))}
                </TextField>
              </Grid>
            </Grid>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions sx={{ p: 3, pt: 1 }}>
        <Button onClick={onClose} sx={{ fontWeight: 600, color: '#64748b' }}>Cancel</Button>
        <Button 
          variant="contained" 
          onClick={handleSubmit}
          sx={{ 
            fontWeight: 700,
            background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
            px: 3
          }}
        >
          Add to Stock
        </Button>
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


