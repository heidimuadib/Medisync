import { useState, useCallback, useEffect, useRef } from 'react';
import { reportsService } from '../services/reports.service';

export type ReportType =
  | 'inventoryValue'
  | 'stockouts'
  | 'expiry'
  | 'fastSlowMovers'
  | 'supplierPerformance'
  | 'inventoryTurnover';

export function useReports() {
  const [reportType, setReportType] = useState<ReportType>('expiry');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSupplier, setSelectedSupplier] = useState('');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [kpiData, setKpiData] = useState<any>(null);

  const hasFetchedKpis = useRef(false);
  const lastReportFetch = useRef<string>('');

  // Categories and suppliers - will be populated from backend data
  const [categories, setCategories] = useState<string[]>([
    'Prescription Drugs',
    'OTC Medications',
    'Medical Supplies',
    'Medical Equipment',
    'Supplements',
    'Topical Medications'
  ]);

  const [suppliers, setSuppliers] = useState<string[]>([
    'MedSupply Co',
    'PharmaDirect',
    'HealthTech Inc',
    'MedEquip Ltd',
    'BioPharma Solutions',
    'MediCare Distributors'
  ]);

  const generateMockData = useCallback((type: ReportType) => {
    // Generate comprehensive mock data based on report type
    switch (type) {
      case 'inventoryValue':
        return [
          {
            id: 1,
            product: 'Paracetamol 500mg',
            category: 'OTC Medications',
            currentStock: 2450,
            unitCost: 5.50,
            totalValue: 13475,
            trend: 'up',
            change: 12.5,
            month: 'June 2024'
          },
          {
            id: 2,
            product: 'Aspirin 100mg',
            category: 'OTC Medications',
            currentStock: 1890,
            unitCost: 3.20,
            totalValue: 6048,
            trend: 'down',
            change: -3.2,
            month: 'June 2024'
          },
          {
            id: 3,
            product: 'Insulin Pen',
            category: 'Prescription Drugs',
            currentStock: 156,
            unitCost: 125.00,
            totalValue: 19500,
            trend: 'up',
            change: 8.7,
            month: 'June 2024'
          },
          {
            id: 4,
            product: 'Blood Pressure Monitor',
            category: 'Medical Equipment',
            currentStock: 45,
            unitCost: 280.00,
            totalValue: 12600,
            trend: 'stable',
            change: 0.1,
            month: 'June 2024'
          },
          {
            id: 5,
            product: 'Bandages (Pack of 10)',
            category: 'Medical Supplies',
            currentStock: 320,
            unitCost: 15.00,
            totalValue: 4800,
            trend: 'up',
            change: 15.3,
            month: 'June 2024'
          }
        ];

      case 'stockouts':
        return [
          {
            id: 1,
            product: 'Paracetamol 500mg',
            category: 'OTC Medications',
            lastStockout: '2024-06-15',
            frequency: 8,
            impact: 'High',
            daysOut: 3,
            estimatedLoss: 2450,
            supplier: 'MedSupply Co'
          },
          {
            id: 2,
            product: 'Insulin Pen',
            category: 'Prescription Drugs',
            lastStockout: '2024-06-10',
            frequency: 6,
            impact: 'High',
            daysOut: 2,
            estimatedLoss: 1875,
            supplier: 'PharmaDirect'
          },
          {
            id: 3,
            product: 'Blood Pressure Monitor',
            category: 'Medical Equipment',
            lastStockout: '2024-06-08',
            frequency: 4,
            impact: 'Medium',
            daysOut: 1,
            estimatedLoss: 1120,
            supplier: 'HealthTech Inc'
          },
          {
            id: 4,
            product: 'Thermometer Digital',
            category: 'Medical Equipment',
            lastStockout: '2024-05-28',
            frequency: 3,
            impact: 'Low',
            daysOut: 0,
            estimatedLoss: 450,
            supplier: 'MedEquip Ltd'
          }
        ];

      case 'expiry':
        return [
          {
            id: 1,
            product: 'Vitamin C 1000mg',
            category: 'Supplements',
            expiryDate: '2024-07-15',
            daysToExpiry: 15,
            currentStock: 45,
            risk: 'High',
            estimatedLoss: 675,
            supplier: 'BioPharma Solutions'
          },
          {
            id: 2,
            product: 'Antibiotic Cream',
            category: 'Topical Medications',
            expiryDate: '2024-08-02',
            daysToExpiry: 33,
            currentStock: 28,
            risk: 'Medium',
            estimatedLoss: 420,
            supplier: 'MediCare Distributors'
          },
          {
            id: 3,
            product: 'Pain Relief Gel',
            category: 'Topical Medications',
            expiryDate: '2024-09-10',
            daysToExpiry: 72,
            currentStock: 12,
            risk: 'Low',
            estimatedLoss: 180,
            supplier: 'MedSupply Co'
          },
          {
            id: 4,
            product: 'Multivitamin Tablets',
            category: 'Supplements',
            expiryDate: '2024-07-25',
            daysToExpiry: 25,
            currentStock: 67,
            risk: 'Medium',
            estimatedLoss: 1005,
            supplier: 'BioPharma Solutions'
          }
        ];

      case 'fastSlowMovers':
        return [
          {
            id: 1,
            product: 'Paracetamol 500mg',
            category: 'OTC Medications',
            salesCount: 2450,
            revenue: 12250,
            rank: 1,
            velocity: 'Fast',
            contribution: 18.5,
            supplier: 'MedSupply Co'
          },
          {
            id: 2,
            product: 'Aspirin 100mg',
            category: 'OTC Medications',
            salesCount: 1890,
            revenue: 9450,
            rank: 2,
            velocity: 'Fast',
            contribution: 14.3,
            supplier: 'MedSupply Co'
          },
          {
            id: 3,
            product: 'Bandages (Pack of 10)',
            category: 'Medical Supplies',
            salesCount: 1650,
            revenue: 4950,
            rank: 3,
            velocity: 'Fast',
            contribution: 7.5,
            supplier: 'MedEquip Ltd'
          },
          {
            id: 4,
            product: 'Thermometer Digital',
            category: 'Medical Equipment',
            salesCount: 1420,
            revenue: 14200,
            rank: 4,
            velocity: 'Fast',
            contribution: 21.5,
            supplier: 'HealthTech Inc'
          },
          {
            id: 5,
            product: 'Blood Pressure Monitor',
            category: 'Medical Equipment',
            salesCount: 1280,
            revenue: 25600,
            rank: 5,
            velocity: 'Fast',
            contribution: 38.7,
            supplier: 'HealthTech Inc'
          },
          {
            id: 6,
            product: 'Specialized Equipment A',
            category: 'Medical Equipment',
            salesCount: 12,
            revenue: 2400,
            rank: 45,
            velocity: 'Slow',
            contribution: 0.1,
            supplier: 'MedEquip Ltd'
          },
          {
            id: 7,
            product: 'Rare Medication B',
            category: 'Prescription Drugs',
            salesCount: 8,
            revenue: 1600,
            rank: 48,
            velocity: 'Slow',
            contribution: 0.05,
            supplier: 'PharmaDirect'
          }
        ];

      case 'supplierPerformance':
        return [
          {
            id: 1,
            supplier: 'MedSupply Co',
            onTimeDelivery: 94,
            avgLeadTime: 3.2,
            rating: 'Excellent',
            totalOrders: 156,
            defectiveRate: 1.2,
            costTrend: 'Stable',
            totalSpent: 125000
          },
          {
            id: 2,
            supplier: 'PharmaDirect',
            onTimeDelivery: 87,
            avgLeadTime: 4.1,
            rating: 'Good',
            totalOrders: 89,
            defectiveRate: 2.1,
            costTrend: 'Increasing',
            totalSpent: 89000
          },
          {
            id: 3,
            supplier: 'HealthTech Inc',
            onTimeDelivery: 76,
            avgLeadTime: 5.8,
            rating: 'Fair',
            totalOrders: 67,
            defectiveRate: 3.4,
            costTrend: 'Increasing',
            totalSpent: 67000
          },
          {
            id: 4,
            supplier: 'MedEquip Ltd',
            onTimeDelivery: 92,
            avgLeadTime: 2.9,
            rating: 'Excellent',
            totalOrders: 134,
            defectiveRate: 0.9,
            costTrend: 'Decreasing',
            totalSpent: 134000
          },
          {
            id: 5,
            supplier: 'BioPharma Solutions',
            onTimeDelivery: 88,
            avgLeadTime: 4.5,
            rating: 'Good',
            totalOrders: 78,
            defectiveRate: 1.8,
            costTrend: 'Stable',
            totalSpent: 78000
          },
          {
            id: 6,
            supplier: 'MediCare Distributors',
            onTimeDelivery: 81,
            avgLeadTime: 5.2,
            rating: 'Fair',
            totalOrders: 45,
            defectiveRate: 2.8,
            costTrend: 'Increasing',
            totalSpent: 45000
          }
        ];

      case 'inventoryTurnover':
        return [
          {
            id: 1,
            product: 'Paracetamol 500mg',
            category: 'OTC Medications',
            turnoverRatio: 8.5,
            avgInventory: 1200,
            costOfGoodsSold: 10200,
            efficiency: 'Excellent',
            carryingCost: 180,
            supplier: 'MedSupply Co'
          },
          {
            id: 2,
            product: 'Aspirin 100mg',
            category: 'OTC Medications',
            turnoverRatio: 6.2,
            avgInventory: 950,
            costOfGoodsSold: 5890,
            efficiency: 'Good',
            carryingCost: 142,
            supplier: 'MedSupply Co'
          },
          {
            id: 3,
            product: 'Insulin Pen',
            category: 'Prescription Drugs',
            turnoverRatio: 4.1,
            avgInventory: 78,
            costOfGoodsSold: 3200,
            efficiency: 'Fair',
            carryingCost: 117,
            supplier: 'PharmaDirect'
          },
          {
            id: 4,
            product: 'Blood Pressure Monitor',
            category: 'Medical Equipment',
            turnoverRatio: 3.8,
            avgInventory: 45,
            costOfGoodsSold: 1710,
            efficiency: 'Fair',
            carryingCost: 135,
            supplier: 'HealthTech Inc'
          },
          {
            id: 5,
            product: 'Bandages (Pack of 10)',
            category: 'Medical Supplies',
            turnoverRatio: 7.2,
            avgInventory: 320,
            costOfGoodsSold: 2304,
            efficiency: 'Excellent',
            carryingCost: 48,
            supplier: 'MedEquip Ltd'
          },
          {
            id: 6,
            product: 'Specialized Equipment A',
            category: 'Medical Equipment',
            turnoverRatio: 0.8,
            avgInventory: 15,
            costOfGoodsSold: 120,
            efficiency: 'Poor',
            carryingCost: 225,
            supplier: 'MedEquip Ltd'
          }
        ];

      default:
        return [];
    }
  }, []);

  const fetchReport = useCallback(async (force = false) => {
    const fetchKey = JSON.stringify({ reportType, dateFrom, dateTo, selectedCategory, selectedSupplier });
    
    // Prevent fetching if filters haven't changed and data exists
    if (!force && lastReportFetch.current === fetchKey && data.length > 0) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const filters = {
        dateFrom,
        dateTo,
        category: selectedCategory,
        supplier: selectedSupplier,
      };

      let reportData: any[] = [];

      switch (reportType) {
        case 'inventoryValue':
          reportData = await reportsService.getInventoryValueReport(filters);
          break;
        case 'stockouts':
          reportData = await reportsService.getStockoutsReport(filters);
          break;
        case 'expiry':
          reportData = await reportsService.getExpiryReport(filters);
          break;
        case 'fastSlowMovers':
          reportData = await reportsService.getFastSlowMoversReport(filters);
          break;
        case 'supplierPerformance':
          reportData = await reportsService.getSupplierPerformanceReport(filters);
          break;
        case 'inventoryTurnover':
          reportData = await reportsService.getInventoryTurnoverReport(filters);
          break;
        default:
          reportData = [];
      }

      setData(reportData);
      lastReportFetch.current = fetchKey;
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch report data. Please try again.');
      console.error('Report fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [reportType, dateFrom, dateTo, selectedCategory, selectedSupplier]);

  // Fetch KPI data
  const fetchKPIs = useCallback(async () => {
    if (hasFetchedKpis.current) return;
    hasFetchedKpis.current = true;

    try {
      const kpis = await reportsService.getDashboardKPIs();
      setKpiData(kpis);
    } catch (err) {
      console.error('Failed to fetch KPIs:', err);
      // Reset so it can try again later if it failed
      hasFetchedKpis.current = false;
    }
  }, []);

  // Fetch KPIs on mount
  useEffect(() => {
    fetchKPIs();
  }, [fetchKPIs]);

  return {
    reportType,
    setReportType,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    selectedCategory,
    setSelectedCategory,
    selectedSupplier,
    setSelectedSupplier,
    categories,
    suppliers,
    data,
    loading,
    error,
    fetchReport,
    kpiData
  };
}