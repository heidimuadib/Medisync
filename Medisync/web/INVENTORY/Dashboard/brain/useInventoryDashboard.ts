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

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get('/inventory/low-stock'),
      api.get('/inventory/expiring-soon'),
      api.get('/inventory/total-value'),
    ])
      .then(([lowStockRes, expiringRes, valueRes]) => {
        setLowStock(lowStockRes.data);
        setExpiringSoon(expiringRes.data);
        setTotalValue(valueRes.data.total_value || 0);
        setError(null);
      })
      .catch((err) => {
        setError(err.message || 'Failed to load inventory dashboard');
      })
      .finally(() => setLoading(false));
  }, []);

  return { loading, error, lowStock, expiringSoon, totalValue };
}
