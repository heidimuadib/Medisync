import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { useSocket } from '../../../src/context/SocketContext';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export interface ReceiveItemDraft {
  product_id: string;
  product_name?: string;
  batch_no?: string;
  expiry_date?: string;
  quantity: number;
  cost_price: number;
}

export function useReceiveStock() {
  // Header state
  const [supplierId, setSupplierId] = useState<string>('');
  const [referenceNo, setReferenceNo] = useState<string>('');
  const [receiveDate, setReceiveDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [remarks, setRemarks] = useState<string>('');

  // Line items
  const [items, setItems] = useState<ReceiveItemDraft[]>([
    { product_id: '', batch_no: '', expiry_date: '', quantity: 0, cost_price: 0 },
  ]);

  // Lookups
  const [suppliers, setSuppliers] = useState<Array<{ id: string; name: string }>>([]);
  const [products, setProducts] = useState<Array<{ id: string; brand_name: string }>>([]);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  
  // Batch cost mismatch modal state
  const [batchMismatchWarnings, setBatchMismatchWarnings] = useState<Array<{
    item_index: number;
    batch_no: string;
    existing_cost: number;
    new_cost: number;
    existing_quantity: number;
    product_id: string;
    suggested_sub_batch: string;
  }>>([]);
  const [showBatchMismatchModal, setShowBatchMismatchModal] = useState(false);
  
  // List state
  const [receives, setReceives] = useState<Array<any>>([]);
  const [listLoading, setListLoading] = useState(false);
  
  // Filter state
  const [filters, setFilters] = useState({
    search: '',
    supplierId: '',
    dateFrom: '',
    dateTo: '',
  });
  
  const lastFilters = useRef<string>('');
  
  // Form state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // computed
  const totalCost = useMemo(() => {
    return items.reduce((sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.cost_price) || 0), 0);
  }, [items]);

  // Load lookups
  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem('access_token');
        const headers: HeadersInit = {
          'Content-Type': 'application/json',
        };
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }

        const [supRes, prodRes] = await Promise.all([
          fetch(`${API_BASE_URL}/inventory/suppliers`, { headers }),
          fetch(`${API_BASE_URL}/inventory/products`, { headers }),
        ]);

        if (supRes.ok) {
          const sups = await supRes.json();
          setSuppliers(Array.isArray(sups) ? sups : []);
        } else {
          setSuppliers([]);
        }

        if (prodRes.ok) {
          const prods = await prodRes.json();
          setProducts(Array.isArray(prods) ? prods : []);
        } else {
          setProducts([]);
        }
      } catch (e) {
        console.error('Failed to load lookups:', e);
        setSuppliers([]);
        setProducts([]);
      }
    })();
  }, []);

  // Load receive stock list
  const loadReceives = useCallback(async (force = false) => {
    const currentFilters = JSON.stringify(filters);
    
    // Prevent fetching if filters haven't changed and data exists
    if (!force && lastFilters.current === currentFilters && receives.length > 0) {
      return;
    }

    setListLoading(true);
    try {
      const token = localStorage.getItem('access_token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      // Build query params
      const params = new URLSearchParams();
      if (filters.search) params.append('search', filters.search);
      if (filters.supplierId) params.append('supplier_id', filters.supplierId);
      if (filters.dateFrom) params.append('date_from', filters.dateFrom);
      if (filters.dateTo) params.append('date_to', filters.dateTo);
      
      const url = `${API_BASE_URL}/inventory/receive${params.toString() ? `?${params.toString()}` : ''}`;
      const res = await fetch(url, { headers });
      if (res.ok) {
        const data = await res.json();
        setReceives(Array.isArray(data) ? data : []);
        lastFilters.current = currentFilters;
      }
    } catch (e) {
      console.error('Failed to load receives:', e);
      setReceives([]);
    } finally {
      setListLoading(false);
    }
  }, [filters, receives.length]);

  useEffect(() => {
    loadReceives();
  }, [loadReceives]);

  const { socket } = useSocket();
  useEffect(() => {
    if (!socket) return;
    socket.on('inventory:updated', () => {
      loadReceives(true);
    });
    return () => {
      socket.off('inventory:updated');
    };
  }, [socket, loadReceives]);

  const updateItem = (index: number, patch: Partial<ReceiveItemDraft>) => {
    setItems(prev => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  };

  const addItem = () => {
    setItems(prev => [...prev, { product_id: '', batch_no: '', expiry_date: '', quantity: 0, cost_price: 0 }]);
  };

  const removeItem = (index: number) => {
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  const resetForm = () => {
    setSupplierId('');
    setReferenceNo('');
    setReceiveDate(new Date().toISOString().slice(0, 10));
    setRemarks('');
    setItems([{ product_id: '', batch_no: '', expiry_date: '', quantity: 0, cost_price: 0 }]);
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const body = {
        supplier_id: supplierId || null,
        reference_no: referenceNo || null,
        receive_date: receiveDate || null,
        remarks: remarks || null,
        items: items
          .filter(it => it.product_id && Number(it.quantity) > 0)
          .map(it => ({
            product_id: it.product_id,
            // Send null if batch_no is empty/whitespace to trigger auto-generation
            batch_no: (it.batch_no && it.batch_no.trim()) || null,
            expiry_date: it.expiry_date || null,
            quantity: Number(it.quantity),
            cost_price: Number(it.cost_price),
          })),
      };
      if (!body.items.length) {
        setLoading(false);
        setError('Please add at least one item');
        return;
      }
      const token = localStorage.getItem('access_token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${API_BASE_URL}/inventory/receive`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
      
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        
        // Check if it's a batch cost mismatch error
        if (data.code === 'BATCH_COST_MISMATCH' && data.warnings) {
          setBatchMismatchWarnings(data.warnings);
          setShowBatchMismatchModal(true);
          setLoading(false);
          return; // Don't throw error, show modal instead
        }
        
        throw new Error(data?.message || 'Failed to save receiving');
      }
      
      setSuccessMessage('Receiving saved successfully');
      resetForm();
      // Reload list after successful save
      setTimeout(() => {
        loadReceives(true);
        setModalOpen(false);
      }, 1500);
    } catch (e: any) {
      setError(e?.message || 'Failed to save receiving');
    } finally {
      setLoading(false);
    }
  };
  
  const handleBatchMismatchConfirm = async (createSubBatches: boolean[]) => {
    setLoading(true);
    setShowBatchMismatchModal(false);
    
    try {
      // Filter items first to ensure indices match
      const filteredItems = items.filter(it => it.product_id && Number(it.quantity) > 0);
      
      const body = {
        supplier_id: supplierId || null,
        reference_no: referenceNo || null,
        receive_date: receiveDate || null,
        remarks: remarks || null,
        items: filteredItems.map(it => ({
          product_id: it.product_id,
          batch_no: (it.batch_no && it.batch_no.trim()) || null,
          expiry_date: it.expiry_date || null,
          quantity: Number(it.quantity),
          cost_price: Number(it.cost_price),
        })),
        create_sub_batches: batchMismatchWarnings.map((w, idx) => {
          const checkboxValue = createSubBatches[idx];
          // Ensure boolean value
          const boolValue = checkboxValue === true || String(checkboxValue) === 'true' || Boolean(checkboxValue);
          console.log(`Mapping item ${w.item_index} (warning idx ${idx}): checkboxValue=${checkboxValue} (${typeof checkboxValue}), boolValue=${boolValue}`);
          return {
            item_index: w.item_index,
            create_sub_batch: boolValue
          };
        })
      };
      
      // Debug logging
      console.log('Batch mismatch confirm:', {
        warnings: batchMismatchWarnings,
        createSubBatches,
        create_sub_batches: body.create_sub_batches
      });
      
      const token = localStorage.getItem('access_token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${API_BASE_URL}/inventory/receive`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
      
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.message || 'Failed to save receiving');
      }
      
      setSuccessMessage('Receiving saved successfully');
      resetForm();
      setBatchMismatchWarnings([]);
      setTimeout(() => {
        loadReceives(true);
        setModalOpen(false);
      }, 1500);
    } catch (e: any) {
      setError(e?.message || 'Failed to save receiving');
    } finally {
      setLoading(false);
    }
  };

  const openModal = () => {
    resetForm();
    setError(null);
    setSuccessMessage(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    resetForm();
    setError(null);
    setSuccessMessage(null);
  };

  return {
    // modal
    modalOpen, openModal, closeModal,
    // list
    receives, listLoading, loadReceives,
    // filters
    filters, setFilters,
    // header
    supplierId, setSupplierId,
    referenceNo, setReferenceNo,
    receiveDate, setReceiveDate,
    remarks, setRemarks,
    // items
    items, updateItem, addItem, removeItem,
    // lookups
    suppliers, products,
    // derived
    totalCost,
    // status
    loading, error, successMessage,
    // actions
    handleSubmit,
    // batch mismatch
    batchMismatchWarnings,
    showBatchMismatchModal,
    setShowBatchMismatchModal,
    handleBatchMismatchConfirm,
  };
}
