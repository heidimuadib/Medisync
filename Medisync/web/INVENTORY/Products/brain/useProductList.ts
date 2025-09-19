import { useState, useEffect } from 'react';
import api from '../../../src/services/api';

export interface Product {
  id: string;
  product_name: string;
  generic_name?: string;
  description?: string;
  category?: string; // from view
  supplier?: string; // from view
  quantity_on_hand: number;
  selling_price: number;
  cost_price: number;
  reorder_point: number;
}

export function useProductList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [subcategories, setSubcategories] = useState<{ id: string; name: string }[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<string>('');

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (selectedCategoryId) params.category_id = selectedCategoryId;
      if (selectedSubcategoryId) params.subcategory_id = selectedSubcategoryId;
      const { data } = await api.get('/inventory/products', { params });
      setProducts(data || []);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const addProduct = async (payload: any) => {
    const { data } = await api.post('/inventory/products', payload);
    await fetchProducts();
    return data;
  };

  const updateProduct = async (id: string, payload: any) => {
    await api.put(`/inventory/products/${id}`, payload);
    await fetchProducts();
  };

  const receiveStock = async (id: string, payload: { quantity: number; batch_number: string; expiry_date: string; }) => {
    await api.post(`/inventory/products/${id}/receive`, payload);
    await fetchProducts();
  };

  const adjustStock = async (id: string, payload: { new_quantity: number; reason?: string; }) => {
    await api.post(`/inventory/products/${id}/adjust`, payload);
    await fetchProducts();
  };

  const fetchCategories = async () => {
    try {
      const { data } = await api.get('/inventory/categories');
      setCategories(data || []);
    } catch {}
  };
  const fetchSubcategories = async (categoryId?: string) => {
    try {
      const { data } = await api.get('/inventory/subcategories', { params: categoryId ? { category_id: categoryId } : undefined });
      setSubcategories(data || []);
    } catch {}
  };

  useEffect(() => { fetchCategories(); }, []);
  useEffect(() => { fetchSubcategories(selectedCategoryId); setSelectedSubcategoryId(''); }, [selectedCategoryId]);
  useEffect(() => { fetchProducts(); }, [selectedCategoryId, selectedSubcategoryId]);

  return { products, loading, error, categories, subcategories, selectedCategoryId, setSelectedCategoryId, selectedSubcategoryId, setSelectedSubcategoryId, refetch: fetchProducts, addProduct, updateProduct, receiveStock, adjustStock };
}
