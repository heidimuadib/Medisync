import { useEffect, useState, useCallback, useRef } from 'react';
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

export function useInventoryDashboard(month?: number, year?: number) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lowStock, setLowStock] = useState<LowStockItem[]>([]);
  const [expiringSoon, setExpiringSoon] = useState<ExpiringBatch[]>([]);
  const [stockout, setStockout] = useState<StockoutItem[]>([]);
  const [totalValue, setTotalValue] = useState<number | undefined>(undefined);
  const [stockoutCount, setStockoutCount] = useState<number>(0);
  const [totalUnits, setTotalUnits] = useState<number>(0);
  const [categoryBreakdown, setCategoryBreakdown] = useState<CategoryBreakdown[]>([]);
  const [fastMoving, setFastMoving] = useState<any[]>([]);
  const [slowMoving, setSlowMoving] = useState<any[]>([]);
  const lastFetchTime = useRef<number>(0);
  const lastParams = useRef<string>('');

  const fetchDashboardData = useCallback(async (forceRefresh = false) => {
    // Implement simple caching - refresh only if data is older than 5 minutes or forced
    const now = Date.now();
    const fiveMinutes = 5 * 60 * 1000;
    
    const currentParams = JSON.stringify({ month, year });
    const isSameParams = lastParams.current === currentParams;

    // Cache logic: avoid fetching if not forced, within 5 mins, same params, and we have data
    if (!forceRefresh && isSameParams && (now - lastFetchTime.current) < fiveMinutes && (lowStock.length > 0 || expiringSoon.length > 0)) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const params: any = {};
      if (month) params.month = month;
      if (year) params.year = year;
      const response = await api.get('/inventory/dashboard', { params });
      const data = response.data;
      
      setLowStock(data.lowStock || []);
      setExpiringSoon(data.expiringSoon || []);
      setStockout(data.stockout || []);
      setTotalValue(data.totalValue);
      setStockoutCount(data.stockoutCount || 0);
      setTotalUnits(data.totalUnits || 0);
      setCategoryBreakdown(data.categoryBreakdown || []);
      setFastMoving(data.fastMoving || []);
      setSlowMoving(data.slowMoving || []);
      setError(null);
      lastFetchTime.current = now;
      lastParams.current = currentParams;
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load inventory dashboard');
    } finally {
      setLoading(false);
    }
  }, [month, year, lowStock.length, expiringSoon.length]);

  useEffect(() => { 
    // We don't force refresh here just because the component mounted,
    // the caching logic inside fetchDashboardData will decide if a fetch is needed.
    fetchDashboardData(false); 
  }, [fetchDashboardData]);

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
    fastMoving,
    slowMoving,
    refetch: () => fetchDashboardData(true) 
  };
}
