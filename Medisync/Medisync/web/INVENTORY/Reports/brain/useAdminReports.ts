import { useState, useCallback, useEffect } from 'react';
import { reportsService } from '../services/reports.service';

export interface AdminMISData {
  stats: {
    total_products: number;
    total_cost_value: number;
    total_retail_value: number;
    low_stock_count: number;
    stockout_count: number;
    expiring_30_days: number;
    expired_count: number;
  };
  movement: {
    stock_in: number;
    stock_out: number;
  };
  categories: Array<{ category: string; count: number; value: number }>;
  top_moving: Array<{ brand_name: string; units_sold: number; current_stock: number }>;
  dead_stock: Array<{ brand_name: string; current_stock: number }>;
  trend: Array<{ label: string; units_sold: number; expired: number }>;
  low_stock: Array<{ brand_name: string; category: string; stock: number; reorder_point: number }>;
  expiring: Array<{ brand_name: string; expiry_date: string; quantity: number }>;
}

export function useAdminReports() {
  const [dateFrom, setDateFrom] = useState(new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0]);
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);
  const [data, setData] = useState<AdminMISData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await reportsService.getAdminMISReport({ dateFrom, dateTo });
      setData(res);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch admin MIS report');
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  return {
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    data,
    loading,
    error,
    fetchReport
  };
}
