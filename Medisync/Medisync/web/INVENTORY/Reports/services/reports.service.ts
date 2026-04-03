import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export interface ReportFilters {
  dateFrom?: string;
  dateTo?: string;
  category?: string;
  supplier?: string;
}

const getAuthHeaders = () => {
  const token = localStorage.getItem('access_token');
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

export const reportsService = {
  async getInventoryValueReport(filters: ReportFilters) {
    const params = new URLSearchParams();
    if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
    if (filters.dateTo) params.append('dateTo', filters.dateTo);
    if (filters.category) params.append('category', filters.category);
    if (filters.supplier) params.append('supplier', filters.supplier);

    const response = await axios.get(
      `${API_BASE_URL}/inventory/reports/inventory-value?${params.toString()}`,
      getAuthHeaders()
    );
    return response.data;
  },

  async getStockoutsReport(filters: ReportFilters) {
    const params = new URLSearchParams();
    if (filters.category) params.append('category', filters.category);
    if (filters.supplier) params.append('supplier', filters.supplier);

    const response = await axios.get(
      `${API_BASE_URL}/inventory/reports/stockouts?${params.toString()}`,
      getAuthHeaders()
    );
    return response.data;
  },

  async getExpiryReport(filters: ReportFilters) {
    const params = new URLSearchParams();
    if (filters.category) params.append('category', filters.category);
    if (filters.supplier) params.append('supplier', filters.supplier);

    const response = await axios.get(
      `${API_BASE_URL}/inventory/reports/expiry?${params.toString()}`,
      getAuthHeaders()
    );
    return response.data;
  },

  async getFastSlowMoversReport(filters: ReportFilters) {
    const params = new URLSearchParams();
    if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
    if (filters.dateTo) params.append('dateTo', filters.dateTo);
    if (filters.category) params.append('category', filters.category);
    if (filters.supplier) params.append('supplier', filters.supplier);

    const response = await axios.get(
      `${API_BASE_URL}/inventory/reports/fast-slow-movers?${params.toString()}`,
      getAuthHeaders()
    );
    return response.data;
  },

  async getSupplierPerformanceReport(filters: ReportFilters) {
    const params = new URLSearchParams();
    if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
    if (filters.dateTo) params.append('dateTo', filters.dateTo);

    const response = await axios.get(
      `${API_BASE_URL}/inventory/reports/supplier-performance?${params.toString()}`,
      getAuthHeaders()
    );
    return response.data;
  },

  async getInventoryTurnoverReport(filters: ReportFilters) {
    const params = new URLSearchParams();
    if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
    if (filters.dateTo) params.append('dateTo', filters.dateTo);
    if (filters.category) params.append('category', filters.category);
    if (filters.supplier) params.append('supplier', filters.supplier);

    const response = await axios.get(
      `${API_BASE_URL}/inventory/reports/inventory-turnover?${params.toString()}`,
      getAuthHeaders()
    );
    return response.data;
  },

  async getDashboardKPIs() {
    const response = await axios.get(
      `${API_BASE_URL}/inventory/reports/dashboard-kpis`,
      getAuthHeaders()
    );
    return response.data;
  },

  async getAdminMISReport(filters: { dateFrom?: string; dateTo?: string }) {
    const params = new URLSearchParams();
    if (filters.dateFrom) params.append('date_from', filters.dateFrom);
    if (filters.dateTo) params.append('date_to', filters.dateTo);

    const response = await axios.get(
      `${API_BASE_URL}/inventory/reports/admin?${params.toString()}`,
      getAuthHeaders()
    );
    return response.data;
  }
};
