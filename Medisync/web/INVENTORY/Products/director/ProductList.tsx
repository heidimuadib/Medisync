import React, { useState, useCallback } from 'react';
import { Box, Typography, Snackbar, Alert, Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material';
import ProductListToolbar from '../UI/ProductListToolbar';
import ProductTable from '../UI/ProductTable';
import { useProductList, Product } from '../brain/useProductList';
import { AddEditProductModal, ReceiveStockModal, AdjustStockModal } from '../UI/ProductModals';

export default function ProductList() {
  const { products, loading, error, categories, subcategories, selectedCategory, setSelectedCategory, selectedSubcategory, setSelectedSubcategory, addProduct, updateProduct, receiveStock, adjustStock, deleteProductImage, deleteProduct } = useProductList();
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [editing, setEditing] = useState<Product | null>(null);
  const [receiveFor, setReceiveFor] = useState<Product | null>(null);
  const [adjustFor, setAdjustFor] = useState<Product | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Product | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const handleAdd = useCallback(() => setShowAdd(true), []);
  const handleEdit = useCallback((p: Product) => setEditing(p), []);
  const handleReceive = useCallback((p: Product) => setReceiveFor(p), []);
  const handleAdjust = useCallback((p: Product) => setAdjustFor(p), []);
  const handleSearch = useCallback(() => {
    // TODO: implement search logic
    alert('Search for: ' + search);
  }, [search]);

  const handleDelete = useCallback((product: Product) => {
    setPendingDelete(product);
    setDeleteDialogOpen(true);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (pendingDelete) {
      await deleteProduct(pendingDelete.id);
      setToast('Product deleted');
    }
    setDeleteDialogOpen(false);
    setPendingDelete(null);
  }, [pendingDelete, deleteProduct]);

  const cancelDelete = useCallback(() => {
    setDeleteDialogOpen(false);
    setPendingDelete(null);
  }, []);

  const sanitize = useCallback((payload: any) => {
    const numeric = ['cost_price','sell_price','reorder_point','qty_on_hand'];
    const out: any = {};
    for (const [k, v] of Object.entries(payload)) {
      if (v === '' || v === null || v === undefined) continue;
      if (numeric.includes(k)) {
        const n = Number(v);
        if (!Number.isNaN(n)) out[k] = n;
        continue;
      }
      if (['supplier_id'].includes(k)) {
        if (typeof v === 'string' && v.trim().length === 0) continue;
      }
      out[k] = v;
    }
    return out;
  }, []);

  const onSubmitAdd = useCallback(async (payload: any) => {
    await addProduct(sanitize(payload));
    setShowAdd(false);
    setToast('Product added');
  }, [addProduct, sanitize]);
  
  const onSubmitEdit = useCallback(async (payload: any) => {
    if (!editing) return;
    await updateProduct(editing.id, sanitize(payload));
    setEditing(null);
    setToast('Product updated');
  }, [editing, updateProduct, sanitize]);
  
  const onSubmitReceive = useCallback(async (payload: any) => {
    if (!receiveFor) return;
    await receiveStock(receiveFor.id, payload);
    setReceiveFor(null);
    setToast('Stock received');
  }, [receiveFor, receiveStock]);
  
  const onSubmitAdjust = useCallback(async (payload: any) => {
    if (!adjustFor) return;
    await adjustStock(adjustFor.id, payload);
    setAdjustFor(null);
    setToast('Stock adjusted');
  }, [adjustFor, adjustStock]);

  return (
    <Box sx={{ p: 3, bgcolor: '#f8fafc', minHeight: '100vh' }}>
      <Typography variant="h4" sx={{ fontWeight: 700, color: '#1e293b', mb: 3 }}>
        Inventory List
      </Typography>
      <ProductListToolbar
        search={search}
        setSearch={setSearch}
        onAdd={handleAdd}
        onSearch={handleSearch}
        categories={categories.map(c => ({ id: c, name: c }))}
        selectedCategoryId={selectedCategory}
        setSelectedCategoryId={setSelectedCategory}
        subcategories={subcategories.map(s => ({ id: s, name: s }))}
        selectedSubcategoryId={selectedSubcategory}
        setSelectedSubcategoryId={setSelectedSubcategory}
      />
      <ProductTable
        products={products}
        onEdit={handleEdit}
        onReceive={handleReceive}
        onAdjust={handleAdjust}
        onDelete={handleDelete}
      />
      {loading && <Typography variant="body2">Loading...</Typography>}
      {error && <Typography color="error" variant="body2">{error}</Typography>}

      <AddEditProductModal 
        open={showAdd} 
        onClose={() => setShowAdd(false)} 
        onSubmit={onSubmitAdd} 
        categories={categories.map(c => ({ id: c, name: c }))} 
      />
      <AddEditProductModal 
        open={!!editing} 
        onClose={() => setEditing(null)} 
        onSubmit={onSubmitEdit} 
        product={editing || undefined} 
        categories={categories.map(c => ({ id: c, name: c }))} 
        onDeleteImage={deleteProductImage} 
      />
      <ReceiveStockModal 
        open={!!receiveFor} 
        onClose={() => setReceiveFor(null)} 
        onSubmit={onSubmitReceive} 
      />
      <AdjustStockModal 
        open={!!adjustFor} 
        onClose={() => setAdjustFor(null)} 
        onSubmit={onSubmitAdjust} 
        current={adjustFor?.qty_on_hand ?? 0} 
      />

      <Snackbar open={!!toast} autoHideDuration={2500} onClose={() => setToast(null)}>
        <Alert onClose={() => setToast(null)} severity="success" variant="filled">{toast}</Alert>
      </Snackbar>

      <Dialog 
        open={deleteDialogOpen} 
        onClose={cancelDelete}
        PaperProps={{
          sx: {
            background: 'rgba(255,255,255,0.95)',
            backdropFilter: 'blur(20px)',
            borderRadius: 4,
            boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
            border: '1px solid rgba(255,255,255,0.2)',
            minWidth: 400,
            maxWidth: 500,
          }
        }}
      >
        <DialogTitle sx={{
          fontWeight: 800,
          fontSize: '1.5rem',
          color: '#0f172a',
          letterSpacing: '-0.02em',
          pb: 1,
          textAlign: 'center',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}>
          ⚠️ Delete Product
        </DialogTitle>
        <DialogContent sx={{ px: 4, py: 2, textAlign: 'center' }}>
          <Typography variant="body1" sx={{ 
            color: '#64748b', 
            fontWeight: 500,
            fontSize: '1.1rem',
            lineHeight: 1.6,
            mb: 1
          }}>
            Are you sure you want to delete
          </Typography>
          <Typography variant="h6" sx={{ 
            color: '#ef4444', 
            fontWeight: 700,
            fontSize: '1.2rem',
            mb: 2,
            background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
            "{pendingDelete?.brand_name}"?
          </Typography>
          <Typography variant="body2" sx={{ 
            color: '#94a3b8', 
            fontWeight: 400,
            fontSize: '0.95rem',
            fontStyle: 'italic'
          }}>
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ 
          px: 4, 
          pb: 3, 
          pt: 1, 
          justifyContent: 'center', 
          gap: 2 
        }}>
          <Button 
            onClick={cancelDelete} 
            sx={{ 
              borderRadius: 3, 
              fontWeight: 700, 
              color: '#64748b', 
              bgcolor: 'transparent', 
              border: '2px solid #e2e8f0',
              px: 3,
              py: 1,
              textTransform: 'none',
              fontSize: '1rem',
              transition: 'all 0.3s ease',
              '&:hover': { 
                bgcolor: '#f8fafc', 
                borderColor: '#cbd5e1',
                transform: 'translateY(-1px)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
              } 
            }}
          >
            Cancel
          </Button>
          <Button 
            onClick={confirmDelete} 
            sx={{ 
              borderRadius: 3, 
              fontWeight: 700, 
              bgcolor: '#ef4444', 
              color: 'white',
              px: 3,
              py: 1,
              textTransform: 'none',
              fontSize: '1rem',
              boxShadow: '0 4px 20px rgba(239,68,68,0.3)',
              transition: 'all 0.3s ease',
              '&:hover': { 
                bgcolor: '#dc2626',
                transform: 'translateY(-1px)',
                boxShadow: '0 6px 25px rgba(239,68,68,0.4)'
              } 
            }}
          >
            Delete Product
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
