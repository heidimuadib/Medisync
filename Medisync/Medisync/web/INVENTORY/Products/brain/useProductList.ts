import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../../../src/services/api';
import { useSocket } from '../../../src/context/SocketContext';

export interface Product {
  id: string;
  brand_name: string;
  generic_name: string;
  category: string;
  subcategory: string;
  supplier?: string; // from join
  qty_on_hand: number; // Aggregated from inventory_stock_items
  sell_price: number;
  cost_price: number;
  reorder_point: number;
  image_url?: string;
  is_active: boolean;
}

export function useProductList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [subcategories, setSubcategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('');

  const lastParams = useRef<string>('');

  const fetchProducts = useCallback(async (force = false) => {
    const currentParams = JSON.stringify({ category: selectedCategory, subcategory: selectedSubcategory });
    
    // Prevent redundant fetches if params haven't changed and not forcing
    if (!force && lastParams.current === currentParams && products.length > 0) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const params: any = {};
      if (selectedCategory) params.category = selectedCategory;
      if (selectedSubcategory) params.subcategory = selectedSubcategory;
      
      const { data } = await api.get('/inventory/products', { params });
      setProducts(data || []);
      setError(null);
      lastParams.current = currentParams;
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, selectedSubcategory, products.length]);

  const addProduct = useCallback(async (payload: any) => {
    const formData = new FormData();
    
    // Add all form fields to FormData
    Object.keys(payload).forEach(key => {
      if (key === 'image' && payload[key]) {
        formData.append('image', payload[key]);
      } else if (key !== 'image') {
        formData.append(key, payload[key]);
      }
    });

    const { data } = await api.post('/inventory/product', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    await fetchProducts(true);
    return data;
  }, [fetchProducts]);

  const updateProduct = useCallback(async (id: string, payload: any) => {
    const formData = new FormData();
    
    // Add all form fields to FormData
    Object.keys(payload).forEach(key => {
      if (key === 'image' && payload[key]) {
        formData.append('image', payload[key]);
      } else if (key !== 'image') {
        formData.append(key, payload[key]);
      }
    });

    await api.put(`/inventory/product/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    await fetchProducts(true);
  }, [fetchProducts]);

  const receiveStock = useCallback(async (id: string, payload: { quantity: number; batch_number: string; expiry_date: string; }) => {
    await api.post(`/inventory/product/${id}/receive`, payload);
    await fetchProducts(true);
  }, [fetchProducts]);

  const adjustStock = useCallback(async (id: string, payload: { new_quantity: number; reason?: string; }) => {
    await api.post(`/inventory/product/${id}/adjust`, payload);
    await fetchProducts(true);
  }, [fetchProducts]);

  const deleteProductImage = useCallback(async (id: string) => {
    await api.delete(`/inventory/product/${id}/image`);
    await fetchProducts(true);
  }, [fetchProducts]);

  const toggleProductActive = useCallback(async (id: string, isActive: boolean) => {
    await api.patch(`/inventory/product/${id}/toggle-active`, { is_active: isActive });
    await fetchProducts(true);
  }, [fetchProducts]);

  const fetchCategories = useCallback(async () => {
    try {
      const { data } = await api.get('/inventory/categories');
      setCategories(data?.map((c: any) => c.name) || []);
    } catch {}
  }, []);

  const fetchSubcategories = useCallback(async (category?: string) => {
    try {
      const { data } = await api.get('/inventory/subcategories', { params: category ? { category } : undefined });
      setSubcategories(data?.map((s: any) => s.name) || []);
    } catch {}
  }, []);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);
  
  useEffect(() => { 
    fetchSubcategories(selectedCategory); 
    setSelectedSubcategory(''); 
  }, [selectedCategory, fetchSubcategories]);
  
  useEffect(() => { 
    fetchProducts(); 
  }, [fetchProducts]);

  const { socket } = useSocket();
  useEffect(() => {
    if (!socket) return;
    const handleRefresh = () => fetchProducts(true);
    socket.on('inventory:updated', handleRefresh);
    socket.on('pos:updated', handleRefresh);
    return () => {
      socket.off('inventory:updated', handleRefresh);
      socket.off('pos:updated', handleRefresh);
    };
  }, [socket, fetchProducts]);

  return { products, loading, error, categories, subcategories, selectedCategory, setSelectedCategory, selectedSubcategory, setSelectedSubcategory, refetch: fetchProducts, addProduct, updateProduct, receiveStock, adjustStock, deleteProductImage, toggleProductActive };
}
