import { useEffect, useState, useCallback } from 'react';
import api from '../../../src/services/api';
import { useSocket } from '../../../src/context/SocketContext';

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
  const { socket } = useSocket();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [totalValue, setTotalValue] = useState<number | undefined>(undefined);
  const [retailValue, setRetailValue] = useState<number | undefined>(undefined);
  const [totalUnits, setTotalUnits] = useState<number>(0);
  const [stockoutCount, setStockoutCount] = useState<number>(0);
  const [expiredCount, setExpiredCount] = useState<number>(0);
  const [criticalStockCount, setCriticalStockCount] = useState<number>(0);
  const [lowStockCount, setLowStockCount] = useState<number>(0);
  const [totalProducts, setTotalProducts] = useState<number>(0);
  const [monthly, setMonthly] = useState<any>(null);
  const [expiring30Days, setExpiring30Days] = useState<number>(0);
  const [expiring60Days, setExpiring60Days] = useState<number>(0);
  const [categories, setCategories] = useState<any[]>([]);
  const [topMoving, setTopMoving] = useState<any[]>([]);
  const [deadStock, setDeadStock] = useState<any[]>([]);

  const fetchDashboardData = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const response = await api.get('/inventory/dashboard');
      const data = response.data;
      
      setActionItems(data.actionItems || []);
      setRecentOrders(data.recentOrders || []);
      setTotalValue(data.totalValue);
      setRetailValue(data.retailValue);
      setTotalUnits(data.totalUnits || 0);
      setStockoutCount(data.stockoutCount || 0);
      setExpiredCount(data.expiredCount || 0);
      setCriticalStockCount(data.criticalStockCount || 0);
      setLowStockCount(data.lowStockCount || 0);
      setTotalProducts(data.totalProducts || 0);
      setMonthly(data.monthly);
      setExpiring30Days(data.expiring30Days || 0);
      setExpiring60Days(data.expiring60Days || 0);
      setCategories(data.categories || []);
      setTopMoving(data.topMoving || []);
      setDeadStock(data.deadStock || []);
      
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load inventory dashboard');
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, []);

  // Initial fetch and real-time listeners
  useEffect(() => { 
    fetchDashboardData(false);
    
    // Listen for real-time updates
    if (socket) {
      socket.on('inventory:updated', () => {
        console.log('Real-time dashboard update triggered');
        fetchDashboardData(true);
      });
    }

    // Auto-refresh every 15 seconds (fallback)
    const timer = setInterval(() => {
      fetchDashboardData(true);
    }, 15000);
    
    return () => {
      if (socket) socket.off('inventory:updated');
      clearInterval(timer);
    };
  }, [fetchDashboardData, socket]);

  return { 
    loading, 
    error, 
    actionItems,
    recentOrders,
    totalValue, 
    retailValue,
    totalUnits, 
    stockoutCount,
    expiredCount,
    criticalStockCount,
    lowStockCount,
    totalProducts,
    monthly,
    expiring30Days,
    expiring60Days,
    categories,
    topMoving,
    deadStock,
    refetch: () => fetchDashboardData(true) 
  };
}
