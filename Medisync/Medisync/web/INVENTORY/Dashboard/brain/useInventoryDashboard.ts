import { useEffect, useState, useCallback, useRef } from 'react';
import api from '../../../src/services/api';

export interface ActionItem {
  name: string;
  issue: string;
  detail: string;
  priority: number;
}

export interface RecentOrder {
  id: string;
  supplier_name: string;
  reference_no: string;
  receive_date: string;
  total_cost: number;
  items_count: number;
}

export function useInventoryDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [totalValue, setTotalValue] = useState<number | undefined>(undefined);
  const [totalUnits, setTotalUnits] = useState<number>(0);
  const [stockoutCount, setStockoutCount] = useState<number>(0);
  const [expiredCount, setExpiredCount] = useState<number>(0);
  const [criticalStockCount, setCriticalStockCount] = useState<number>(0);
  const [lowStockCount, setLowStockCount] = useState<number>(0);
  const [totalProducts, setTotalProducts] = useState<number>(0);
  const [monthly, setMonthly] = useState<any>(null);

  const fetchDashboardData = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const response = await api.get('/inventory/dashboard');
      const data = response.data;
      
      setActionItems(data.actionItems || []);
      setRecentOrders(data.recentOrders || []);
      setTotalValue(data.totalValue);
      setTotalUnits(data.totalUnits || 0);
      setStockoutCount(data.stockoutCount || 0);
      setExpiredCount(data.expiredCount || 0);
      setCriticalStockCount(data.criticalStockCount || 0);
      setLowStockCount(data.lowStockCount || 0);
      setTotalProducts(data.totalProducts || 0);
      setMonthly(data.monthly);
      
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load inventory dashboard');
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, []);

  // Initial fetch and periodic refresh
  useEffect(() => { 
    fetchDashboardData(false);
    
    // Auto-refresh every 15 seconds to keep it dynamic
    const timer = setInterval(() => {
      fetchDashboardData(true);
    }, 15000);
    
    return () => clearInterval(timer);
  }, [fetchDashboardData]);

  return { 
    loading, 
    error, 
    actionItems,
    recentOrders,
    totalValue, 
    totalUnits, 
    stockoutCount,
    expiredCount,
    criticalStockCount,
    lowStockCount,
    totalProducts,
    monthly,
    refetch: () => fetchDashboardData(true) 
  };
}
