import { useEffect, useState } from 'react';
import api from '../../../src/services/api';

export interface LowStockItem {
  product_id: string;
  brand_name: string;
  generic_name: string;
  category: string;
  subcategory: string;
  qty_on_hand: number;
  reorder_point: number;
}

export interface ExpiringBatch {
  product_id: string;
  brand_name: string;
  generic_name: string;
  category: string;
  subcategory: string;
  batch_number: string;
  expiry_date: string;
  quantity: number;
}

export interface StockoutItem {
  product_id: string;
  brand_name: string;
  generic_name: string;
  category: string;
  subcategory: string;
}

export interface CategoryBreakdown {
  category: string;
  value: number;
}

export function useInventoryDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lowStock, setLowStock] = useState<LowStockItem[]>([]);
  const [expiringSoon, setExpiringSoon] = useState<ExpiringBatch[]>([]);
  const [stockout, setStockout] = useState<StockoutItem[]>([]);
  const [totalValue, setTotalValue] = useState<number | undefined>(undefined);
  const [stockoutCount, setStockoutCount] = useState<number>(0);
  const [totalUnits, setTotalUnits] = useState<number>(0);
  const [categoryBreakdown, setCategoryBreakdown] = useState<CategoryBreakdown[]>([]);
  const [lastFetchTime, setLastFetchTime] = useState<number>(0);

  const fetchDashboardData = async (forceRefresh = false) => {
    // Implement simple caching - refresh only if data is older than 5 minutes or forced
    const now = Date.now();
    const fiveMinutes = 5 * 60 * 1000;
    
    if (!forceRefresh && (now - lastFetchTime) < fiveMinutes && !loading) {
      return;
    }

    setLoading(true);
    try {
      const response = await api.get('/inventory/dashboard');
      const data = response.data;
      
      setLowStock(data.lowStock || []);
      setExpiringSoon(data.expiringSoon || []);
      setStockout(data.stockout || []);
      setTotalValue(data.totalValue);
      setStockoutCount(data.stockoutCount || 0);
      setTotalUnits(data.totalUnits || 0);
      setCategoryBreakdown(data.categoryBreakdown || []);
      setError(null);
      setLastFetchTime(now);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load inventory dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    fetchDashboardData(); 
  }, []);

  return { 
    loading, 
    error, 
    lowStock, 
    expiringSoon, 
    stockout,
    totalValue, 
    stockoutCount, 
    totalUnits, 
    categoryBreakdown, 
    refetch: () => fetchDashboardData(true) 
  };
}
