import { useState, useEffect } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export function usePOSDashboardStats(month?: number, year?: number) {
  const [stats, setStats] = useState({
    salesToday: 0,
    thisMonthSales: 0,
    totalTransactions: 0,
    totalCustomers: 0,
    avgSaleValue: 0,
    topProduct: { name: 'No sales', sales: 0 },
    dailyTarget: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (month !== undefined) params.append('month', month.toString());
        if (year !== undefined) params.append('year', year.toString());
        
        const token = localStorage.getItem('access_token');
        const response = await fetch(`${API_BASE_URL}/pos-dashboard/stats?${params}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (!response.ok) throw new Error('Failed to fetch stats');
        
        const data = await response.json();
        setStats(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
        console.error('Error fetching POS stats:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [month, year]);

  return { stats, loading, error };
}

export function useSalesTrends(month?: number, year?: number) {
  const [trends, setTrends] = useState<Array<{date: string, sales: number}>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTrends = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (month !== undefined) params.append('month', month.toString());
        if (year !== undefined) params.append('year', year.toString());
        
        const token = localStorage.getItem('access_token');
        const response = await fetch(`${API_BASE_URL}/pos-dashboard/sales-trends?${params}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (!response.ok) throw new Error('Failed to fetch trends');
        
        const data = await response.json();
        setTrends(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
        console.error('Error fetching sales trends:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchTrends();
  }, [month, year]);

  return { trends, loading, error };
}

export function useRecentTransactions() {
  const [transactions, setTransactions] = useState<Array<{id: string, time: string, product: string, amount: number, status: string}>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('access_token');
        const response = await fetch(`${API_BASE_URL}/pos-dashboard/recent-transactions?limit=10`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (!response.ok) throw new Error('Failed to fetch transactions');
        
        const data = await response.json();
        setTransactions(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
        console.error('Error fetching recent transactions:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
  }, []);

  return { transactions, loading, error };
}

export function useSalesByHourToday() {
  const [data, setData] = useState<Array<{ hour: number; sales: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('access_token');
        const response = await fetch(`${API_BASE_URL}/pos-dashboard/sales-by-hour-today`, {
          headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
        });
        if (!response.ok) throw new Error('Failed to fetch sales by hour');
        const json = await response.json();
        setData(Array.isArray(json) ? json : []);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
        setData([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return { data, loading, error };
}
