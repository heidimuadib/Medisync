import React, { useState } from 'react';
import { Box, Typography, Snackbar, Alert } from '@mui/material';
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

  const [showAdd, setShowAdd] = useState(false);
  const handleAdd = () => setShowAdd(true);
  const handleEdit = (p: Product) => setEditing(p);
  const handleReceive = (p: Product) => setReceiveFor(p);
  const handleAdjust = (p: Product) => setAdjustFor(p);
  const handleSearch = () => {
    // TODO: implement search logic
    alert('Search for: ' + search);
  };

  const handleDelete = async (product: Product) => {
    if (window.confirm(`Are you sure you want to delete "${product.brand_name}"? This action cannot be undone.`)) {
      await deleteProduct(product.id);
      setToast('Product deleted');
    }
  };

  const sanitize = (payload: any) => {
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
  };

  const onSubmitAdd = async (payload: any) => {
    await addProduct(sanitize(payload));
    setShowAdd(false);
    setToast('Product added');
  };
  const onSubmitEdit = async (payload: any) => {
    if (!editing) return;
    await updateProduct(editing.id, sanitize(payload));
    setEditing(null);
    setToast('Product updated');
  };
  const onSubmitReceive = async (payload: any) => {
    if (!receiveFor) return;
    await receiveStock(receiveFor.id, payload);
    setReceiveFor(null);
    setToast('Stock received');
  };
  const onSubmitAdjust = async (payload: any) => {
    if (!adjustFor) return;
    await adjustStock(adjustFor.id, payload);
    setAdjustFor(null);
    setToast('Stock adjusted');
  };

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

      <AddEditProductModal open={showAdd} onClose={() => setShowAdd(false)} onSubmit={onSubmitAdd} categories={categories.map(c => ({ id: c, name: c }))} />
      <AddEditProductModal open={!!editing} onClose={() => setEditing(null)} onSubmit={onSubmitEdit} product={editing || undefined} categories={categories.map(c => ({ id: c, name: c }))} onDeleteImage={deleteProductImage} />
      <ReceiveStockModal open={!!receiveFor} onClose={() => setReceiveFor(null)} onSubmit={onSubmitReceive} />
      <AdjustStockModal open={!!adjustFor} onClose={() => setAdjustFor(null)} onSubmit={onSubmitAdjust} current={adjustFor?.qty_on_hand ?? 0} />

      <Snackbar open={!!toast} autoHideDuration={2500} onClose={() => setToast(null)}>
        <Alert onClose={() => setToast(null)} severity="success" variant="filled">{toast}</Alert>
      </Snackbar>
    </Box>
  );
}
