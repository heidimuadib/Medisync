import React, { useState, useCallback } from 'react';
import { Box, Typography, Snackbar, Alert, Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material';
import ProductListToolbar from '../UI/ProductListToolbar';
import ProductTable from '../UI/ProductTable';
import { useProductList, Product } from '../brain/useProductList';
import { AddEditProductModal, ReceiveStockModal, AdjustStockModal } from '../UI/ProductModals';

export default function ProductList() {
  const { products, loading, error, categories, subcategories, selectedCategory, setSelectedCategory, selectedSubcategory, setSelectedSubcategory, addProduct, updateProduct, receiveStock, adjustStock, deleteProductImage, toggleProductActive } = useProductList();
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [editing, setEditing] = useState<Product | null>(null);
  const [receiveFor, setReceiveFor] = useState<Product | null>(null);
  const [adjustFor, setAdjustFor] = useState<Product | null>(null);
  const [toggleDialogOpen, setToggleDialogOpen] = useState(false);
  const [pendingToggle, setPendingToggle] = useState<Product | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const handleAdd = useCallback(() => setShowAdd(true), []);
  const handleEdit = useCallback((p: Product) => setEditing(p), []);
  const handleReceive = useCallback((p: Product) => setReceiveFor(p), []);
  const handleAdjust = useCallback((p: Product) => setAdjustFor(p), []);
  const handleSearch = useCallback(() => {
    // TODO: implement search logic
    alert('Search for: ' + search);
  }, [search]);

  const handleToggleActive = useCallback((product: Product) => {
    setPendingToggle(product);
    setToggleDialogOpen(true);
  }, []);

  const confirmToggle = useCallback(async () => {
    if (pendingToggle) {
      await toggleProductActive(pendingToggle.id, !pendingToggle.is_active);
      setToast(pendingToggle.is_active ? 'Product marked as inactive' : 'Product marked as active');
    }
    setToggleDialogOpen(false);
    setPendingToggle(null);
  }, [pendingToggle, toggleProductActive]);

  const cancelToggle = useCallback(() => {
    setToggleDialogOpen(false);
    setPendingToggle(null);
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
    setIsSubmitting(true);
    try {
      await addProduct(sanitize(payload));
      setShowAdd(false);
      setToast('Product added');
    } catch (err: any) {
      console.error('Add product error:', err);
    } finally {
      setIsSubmitting(false);
    }
  }, [addProduct, sanitize]);
  
  const onSubmitEdit = useCallback(async (payload: any) => {
    if (!editing) return;
    setIsSubmitting(true);
    try {
      await updateProduct(editing.id, sanitize(payload));
      setEditing(null);
      setToast('Product updated');
    } catch (err: any) {
      console.error('Update product error:', err);
    } finally {
      setIsSubmitting(false);
    }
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
    <Box sx={{ bgcolor: '#f0f4f8', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Sticky Modern Header Container */}
      <Box sx={{
        position: 'sticky',
        top: 0,
        zIndex: 20,
        px: 3,
        pt: 3,
        pb: 1,
        background: 'rgba(240, 244, 248, 0.8)',
        backdropFilter: 'blur(12px)',
      }}>
        <Box sx={{
          px: 3,
          py: 1.5,
          borderRadius: '24px',
          background: 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(20px) saturate(180%)',
          border: '1px solid rgba(255, 255, 255, 0.5)',
          boxShadow: '0 8px 32px rgba(31, 38, 135, 0.07)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2
        }}>
          <Typography variant="h5" sx={{ 
            fontWeight: 800, 
            color: '#1e293b', 
            letterSpacing: '-0.02em',
            ml: 1
          }}>
            Inventory Products
          </Typography>
          <Box sx={{ flex: 1, display: 'flex', justifyContent: 'flex-end' }}>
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
          </Box>
        </Box>
      </Box>

      {/* Scrollable Products Table Area */}
      <Box sx={{ px: 3, pb: 0, pt: 1, flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <ProductTable
          products={products}
          onEdit={handleEdit}
          onReceive={handleReceive}
          onAdjust={handleAdjust}
          onToggleActive={handleToggleActive}
        />
        {loading && <Typography variant="body2" sx={{ mt: 2 }}>Loading...</Typography>}
        {error && <Typography color="error" variant="body2" sx={{ mt: 2 }}>{error}</Typography>}
      </Box>

      <AddEditProductModal 
        open={showAdd} 
        onClose={() => setShowAdd(false)} 
        onSubmit={onSubmitAdd} 
        categories={categories.map(c => ({ id: c, name: c }))} 
        submitting={isSubmitting}
      />
      <AddEditProductModal 
        open={!!editing} 
        onClose={() => setEditing(null)} 
        onSubmit={onSubmitEdit} 
        product={editing || undefined} 
        categories={categories.map(c => ({ id: c, name: c }))} 
        onDeleteImage={deleteProductImage} 
        submitting={isSubmitting}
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
        open={toggleDialogOpen} 
        onClose={cancelToggle}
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
          background: pendingToggle?.is_active 
            ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' 
            : 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}>
          {pendingToggle?.is_active ? '⚠️ Mark as Inactive' : '✓ Mark as Active'}
        </DialogTitle>
        <DialogContent sx={{ px: 4, py: 2, textAlign: 'center' }}>
          <Typography variant="body1" sx={{ 
            color: '#64748b', 
            fontWeight: 500,
            fontSize: '1.1rem',
            lineHeight: 1.6,
            mb: 1
          }}>
            {pendingToggle?.is_active 
              ? 'Are you sure you want to mark this product as inactive?' 
              : 'Are you sure you want to mark this product as active?'}
          </Typography>
          <Typography variant="h6" sx={{ 
            color: pendingToggle?.is_active ? '#ef4444' : '#22c55e', 
            fontWeight: 700,
            fontSize: '1.2rem',
            mb: 2,
            background: pendingToggle?.is_active 
              ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' 
              : 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
            "{pendingToggle?.brand_name}"
          </Typography>
          <Typography variant="body2" sx={{ 
            color: '#94a3b8', 
            fontWeight: 400,
            fontSize: '0.95rem',
            fontStyle: 'italic'
          }}>
            {pendingToggle?.is_active 
              ? 'Inactive products will not appear in POS or sales.' 
              : 'Active products will be available in POS and sales.'}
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
            onClick={cancelToggle} 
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
            onClick={confirmToggle} 
            sx={{ 
              borderRadius: 3, 
              fontWeight: 700, 
              bgcolor: pendingToggle?.is_active ? '#ef4444' : '#22c55e', 
              color: 'white',
              px: 3,
              py: 1,
              textTransform: 'none',
              fontSize: '1rem',
              boxShadow: pendingToggle?.is_active 
                ? '0 4px 20px rgba(239,68,68,0.3)' 
                : '0 4px 20px rgba(34,197,94,0.3)',
              transition: 'all 0.3s ease',
              '&:hover': { 
                bgcolor: pendingToggle?.is_active ? '#dc2626' : '#16a34a',
                transform: 'translateY(-1px)',
                boxShadow: pendingToggle?.is_active 
                  ? '0 6px 25px rgba(239,68,68,0.4)' 
                  : '0 6px 25px rgba(34,197,94,0.4)'
              } 
            }}
          >
            {pendingToggle?.is_active ? 'Mark Inactive' : 'Mark Active'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
