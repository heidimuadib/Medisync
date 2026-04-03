import { useState, useCallback, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export interface OperationalReportData {
  stats: {
    total_products: number;
    low_stock_count: number;
    stockout_count: number;
    expired_count: number;
    expiring_30_days: number;
    expiring_60_days: number;
  };
  low_stock: Array<{
    brand_name: string;
    category: string;
    stock: number;
    reorder_point: number;
    status: string;
  }>;
  expiring: Array<{
    brand_name: string;
    days_to_expiry: number;
    expiry_date: string;
    risk_level: string;
  }>;
  activity: Array<{
    date: string;
    activity: string;
    type: string;
    quantity: number;
    supplier?: string;
  }>;
  top_moving: Array<{
    brand_name: string;
    sold: number;
    current_stock: number;
  }>;
}

export function useStaffReports() {
  const [data, setData] = useState<OperationalReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [dateFrom, setDateFrom] = useState(
    new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0]
  );
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`${API_BASE_URL}/inventory/reports/operational`, {
        params: {
          date_from: dateFrom,
          date_to: dateTo
        },
        headers: {
          Authorization: `Bearer ${localStorage.getItem('access_token')}`
        }
      });
      setData(response.data);
    } catch (err: any) {
      console.error('Failed to fetch staff report:', err);
      setError(err.response?.data?.message || 'Failed to generate inventory report');
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  return {
    data,
    loading,
    error,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    fetchReport
  };
}
