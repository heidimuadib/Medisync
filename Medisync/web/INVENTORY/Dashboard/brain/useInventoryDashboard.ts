import { useEffect, useState } from 'react';
import api from '../../../src/services/api';

export interface LowStockItem {
  product_id: string;
  product_name: string;
  reorder_point: number;
  quantity_on_hand: number;
}
export interface ExpiringBatch {
  product_id: string;
  product_name: string;
  batch_number: string;
  expiry_date: string;
  quantity: number;
}

export function useInventoryDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lowStock, setLowStock] = useState<LowStockItem[]>([]);
  const [expiringSoon, setExpiringSoon] = useState<ExpiringBatch[]>([]);
  const [totalValue, setTotalValue] = useState<number>(0);
  const [stockoutCount, setStockoutCount] = useState<number>(0);
  const [totalUnits, setTotalUnits] = useState<number>(0);
  const [categoryBreakdown, setCategoryBreakdown] = useState<{ category: string; value: number }[]>([]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [lowStockRes, expiringRes, valueRes, stockoutRes, breakdownRes, unitsRes] = await Promise.all([
        api.get('/inventory/low-stock'),
        api.get('/inventory/expiring-soon'),
        api.get('/inventory/total-value'),
        api.get('/inventory/stockout'),
        api.get('/inventory/category-breakdown'),
        api.get('/inventory/total-units'),
      ]);
      setLowStock(lowStockRes.data || []);
      setExpiringSoon(expiringRes.data || []);
      setTotalValue(valueRes.data?.total_value || 0);
      setStockoutCount((stockoutRes.data || []).length);
      setCategoryBreakdown(breakdownRes.data || []);
      setTotalUnits(unitsRes.data?.total_units || 0);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load inventory dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  return { loading, error, lowStock, expiringSoon, totalValue, stockoutCount, totalUnits, categoryBreakdown, refetch: fetchAll };
}
