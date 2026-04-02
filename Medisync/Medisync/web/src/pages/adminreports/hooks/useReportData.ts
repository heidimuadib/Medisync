import { useState, useEffect, useCallback } from 'react';
import { getReportData } from '../../../services/adminService';

export interface ReportData {
  generatedAt: string;
  range: string;
  appointments: {
    total: number;
    byStatus: Array<{ status: string; count: number }>;
    monthlyTrend: Array<{ label: string; total: number; completed: number; cancelled: number; noShow: number; pending: number }>;
    dailyTrend: Array<{ date: string; label: string; total: number; completed: number; cancelled: number }>;
    topDoctors: Array<{ name: string; specialization: string; appointment_count: number; completed_count: number }>;
  };
  queue: {
    summary: { totalEntries: number; served: number; waiting: number; inProgress: number; skipped: number; avgWaitMin: number };
    dailyTrend: Array<{ date: string; label: string; joined: number; served: number; skipped: number }>;
    peakHours: Array<{ hour: number; count: number }>;
  };
  users: {
    total: number;
    byRole: Array<{ role: string; count: number }>;
    monthlyTrend: Array<{ label: string; total: number; patients: number; doctors: number; staff: number }>;
    genderDistribution: Array<{ gender: string; count: number }>;
  };
  medicalRecords: {
    total: number;
    monthlyTrend: Array<{ label: string; total: number }>;
    topDiagnoses: Array<{ name: string; count: number }>;
  };
  vitals: {
    total: number;
    monthlyTrend: Array<{ label: string; total: number }>;
    averages: { systolic: number; diastolic: number; heartRate: number; respRate: number; temperature: number; spo2: number };
    alerts: { highBP: number; tachycardia: number; lowSpO2: number };
  };
}

export function useReportData(range: string = 'all') {
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getReportData(range);
      setData(result);
    } catch (err: any) {
      console.error('Failed to fetch report data:', err);
      setError(err.message || 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  return { data, loading, error, refetch: fetchReport };
}
