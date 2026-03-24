import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../../../src/services/api';

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phoneNumber: string;
  email?: string;
  address?: string;
  isActive: boolean;
}

export function useSupplierList() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hasFetched = useRef(false);

  const fetchSuppliers = useCallback(async (force = false) => {
    // Prevent duplicate fetches if we already have data
    if (!force && hasFetched.current && suppliers.length > 0) return;
    hasFetched.current = true;

    setLoading(true);
    try {
      const res = await api.get('/inventory/supplier');
      const data = res.data;
      setSuppliers(
        (Array.isArray(data) ? data : []).map((s: any) => ({
          id: s.id,
          name: s.name,
          contactPerson: s.contact_person || '',
          phoneNumber: s.phone_number || '',
          email: s.email || '',
          address: s.address || '',
          isActive: s.is_active !== false,
        }))
      );
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load suppliers');
    } finally {
      setLoading(false);
    }
  }, [suppliers.length]);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  const toggleActive = useCallback(async (id: string) => {
    try {
      const res = await api.patch(`/inventory/supplier/${id}/toggle-active`);
      const updated = res.data;
      setSuppliers(prev =>
        prev.map(s =>
          s.id === id
            ? { ...s, isActive: updated.is_active !== false }
            : s
        )
      );
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to toggle supplier status');
    }
  }, []);

  const addSupplier = useCallback(async (supplierData: {
    name: string;
    code?: string;
    contact_person?: string;
    phone_number?: string;
    email?: string;
    address?: string;
  }) => {
    try {
      const res = await api.post('/inventory/supplier', supplierData);
      const newSupplier = res.data;
      setSuppliers(prev => [
        ...prev,
        {
          id: newSupplier.id,
          name: newSupplier.name,
          contactPerson: newSupplier.contact_person || '',
          phoneNumber: newSupplier.phone_number || '',
          email: newSupplier.email || '',
          address: newSupplier.address || '',
          isActive: newSupplier.is_active !== false,
        }
      ]);
      return newSupplier;
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to add supplier';
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  const updateSupplier = useCallback(async (id: string, supplierData: {
    name: string;
    code?: string;
    contact_person?: string;
    phone_number?: string;
    email?: string;
    address?: string;
  }) => {
    try {
      const res = await api.put(`/inventory/supplier/${id}`, supplierData);
      const updated = res.data;
      setSuppliers(prev =>
        prev.map(s =>
          s.id === id
            ? {
              ...s,
              name: updated.name,
              contactPerson: updated.contact_person || '',
              phoneNumber: updated.phone_number || '',
              email: updated.email || '',
              address: updated.address || '',
              isActive: updated.is_active !== false,
            }
            : s
        )
      );
      return updated;
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to update supplier';
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  const refetch = useCallback(() => {
    fetchSuppliers(true);
  }, [fetchSuppliers]);

  return { suppliers, loading, error, toggleActive, addSupplier, updateSupplier, refetch };
}
