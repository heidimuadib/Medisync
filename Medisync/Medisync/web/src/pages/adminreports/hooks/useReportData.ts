import { useState, useEffect, useCallback } from 'react';
import { getReportData } from '../../../services/adminService';

export interface ReportData {
  generatedAt: string;
  range: string;
  appointments: {
    total: number;
    summary: {
      total: number;
      active: number;
      completed: number;
      lost: number;
      pending: number;
      approved: number;
      in_progress: number;
      cancelled: number;
      no_show: number;
      expired: number;
    };
    monthlyTrend: Array<{ label: string; total: number; completed: number; lost: number }>;
    dailyTrend: Array<{ date: string; label: string; total: number; completed: number; lost: number }>;
    topDoctors: Array<{ name: string; specialization: string; total: number; completed: number; cancelled: number; no_show: number; completion_rate: number }>;
    avgProcessingMin: number;
    records: any[];
  };
  queue: {
    summary: { 
      totalEntries: number; 
      served: number; 
      waiting: number; 
      arrived: number;
      serving: number;
      cancelled: number;
      skipped: number;
      inProgress: number; 
      avgWaitMin: number 
    };
    dailyTrend: Array<{ date: string; label: string; joined: number; served: number; skipped: number }>;
    peakHours: Array<{ hour: number; count: number }>;
    records: Array<{
      id: string;
      patient_id: string;
      doctor_id: string;
      appointment_id: string;
      queue_type: string;
      status: string;
      handled_by_staff_id: string;
      created_by_staff_id: string;
      queue_date: string;
      queue_number: number;
      reason_for_visit: string;
      check_in_time: string;
      consultation_start_time: string;
      consultation_end_time: string;
    }>;
  };
  users: {
    total: number;
    byRole: Array<{ role: string; count: number }>;
    monthlyTrend: Array<{ label: string; total: number; patients: number; doctors: number; staff: number }>;
    genderDistribution: Array<{ gender: string; count: number }>;
    records: Array<{
      id: string;
      email: string;
      role: string;
      is_active: boolean;
      is_email_verified: boolean;
      auth_provider: string;
      profile_completed: boolean;
    }>;
  };
  medicalRecords: {
    total: number;
    recordsPerDoctor: Array<{ name: string; count: number }>;
    monthlyTrend: Array<{ label: string; total: number }>;
    topDiagnoses: Array<{ name: string; count: number }>;
    records: Array<{
      record_id: string;
      case_id: string;
      patient_id: string;
      doctor_id: string;
      visit_date: string;
      visit_time: string;
      vitals_id: string | null;
      appointment_id: string | null;
      chief_complaint: string;
      subjective: string;
      objective: string;
      assessment: string;
      plan_diagnostics: string;
      plan_medications: string;
      plan_instructions: string;
      plan_notes: string;
      diagnosis: string;
      diagnosis_icd_codes: string;
      laboratory_results_urls: string[];
      follow_up_date: string | null;
      follow_up_appointment_id: string | null;
    }>;
  };
  vitals: {
    total: number;
    monthlyTrend: Array<{ label: string; total: number }>;
    averages: {
      systolic: number; minSystolic: number; maxSystolic: number;
      diastolic: number; minDiastolic: number; maxDiastolic: number;
      heartRate: number; minHeartRate: number; maxHeartRate: number;
      respRate: number; minRespRate: number; maxRespRate: number;
      temperature: number; minTemp: number; maxTemp: number;
      spo2: number; minSpo2: number; maxSpo2: number;
      weight: number; minWeight: number; maxWeight: number;
      height: number; minHeight: number; maxHeight: number;
      bmi: number; minBmi: number; maxBmi: number;
    };
    alerts: { highBP: number; tachycardia: number; lowSpO2: number };
    records: Array<{
      recorded_at: string;
      recorded_by: string;
      patient_id: string;
      systolic_bp: number;
      diastolic_bp: number;
      heart_rate_bpm: number;
      respiratory_rate_bpm: number;
      temperature_c: number;
      oxygen_saturation_pct: number;
      weight_kg: number;
      height_cm: number;
      bmi: number;
    }>;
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
