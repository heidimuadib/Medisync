import { useCallback, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../../services/api';

export interface AdminPayment {
  id: string;
  patient_id: string;
  patient_name: string;
  patient_email: string;
  amount: number;
  currency: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED' | 'CANCELLED';
  payment_method: 'CARD' | 'CASH' | 'BANK_TRANSFER' | 'OTHER';
  transaction_id?: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface PaymentFilters {
  status?: string;
  payment_method?: string;
  date_from?: string;
  date_to?: string;
  patient_search?: string;
}

export interface RefundData {
  payment_id: string;
  amount: number;
  reason: string;
}

export function useAdminPayments() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<PaymentFilters>({});
  const [selectedPayment, setSelectedPayment] = useState<AdminPayment | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isRefundOpen, setIsRefundOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Payments list - placeholder until backend admin payment endpoints exist
  const { data: payments = [], isLoading: loadingPayments, error: paymentsError } = useQuery<AdminPayment[]>({
    queryKey: ['admin-payments', filters],
    queryFn: async () => {
      // TODO: Replace with real admin endpoint like /admin/payments with filters
      return [] as AdminPayment[];
    }
  });

  // Payment analytics - placeholder
  const { data: analytics = null, isLoading: loadingAnalytics } = useQuery({
    queryKey: ['admin-payment-analytics'],
    queryFn: async () => {
      // TODO: Replace with real analytics endpoint
      return {
        totalRevenue: 0,
        pendingAmount: 0,
        refundedAmount: 0,
        monthlyRevenue: [],
        paymentMethodBreakdown: []
      };
    }
  });

  // Refund mutation - placeholder
  const refundMutation = useMutation({
    mutationFn: async (data: RefundData) => {
      // TODO: Replace with real refund endpoint
      await api.post(`/admin/payments/${data.payment_id}/refund`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-payment-analytics'] });
      setIsRefundOpen(false);
    }
  });

  const filteredPayments = useMemo(() => {
    let filtered = payments;
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(p => 
        p.patient_name.toLowerCase().includes(term) ||
        p.patient_email.toLowerCase().includes(term) ||
        p.transaction_id?.toLowerCase().includes(term)
      );
    }
    
    return filtered;
  }, [payments, searchTerm]);

  const handleFilterChange = useCallback((newFilters: Partial<PaymentFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters({});
    setSearchTerm('');
  }, []);

  const handleViewDetails = useCallback((payment: AdminPayment) => {
    setSelectedPayment(payment);
    setIsDetailsOpen(true);
  }, []);

  const handleRefund = useCallback((payment: AdminPayment) => {
    setSelectedPayment(payment);
    setIsRefundOpen(true);
  }, []);

  const handleCloseDetails = useCallback(() => {
    setIsDetailsOpen(false);
    setSelectedPayment(null);
  }, []);

  const handleCloseRefund = useCallback(() => {
    setIsRefundOpen(false);
    setSelectedPayment(null);
  }, []);

  return {
    // data
    payments: filteredPayments,
    analytics,
    loadingPayments,
    loadingAnalytics,
    paymentsError,

    // ui state
    filters,
    selectedPayment,
    isDetailsOpen,
    isRefundOpen,
    searchTerm,

    // mutations
    refundMutation,

    // handlers
    setSearchTerm,
    handleFilterChange,
    handleClearFilters,
    handleViewDetails,
    handleRefund,
    handleCloseDetails,
    handleCloseRefund,
  };
}
