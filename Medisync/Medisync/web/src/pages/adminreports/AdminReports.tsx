import React from 'react';
import {
  Box, Typography, Grid, Paper, Button, Menu, MenuItem,
  LinearProgress, Tabs, Tab, Chip, IconButton, Tooltip, Divider
} from '@mui/material';
import {
  XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, Legend,
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell
} from 'recharts';
import DownloadIcon from '@mui/icons-material/Download';
import FilterListIcon from '@mui/icons-material/FilterList';
import RefreshIcon from '@mui/icons-material/Refresh';
import EventIcon from '@mui/icons-material/Event';
import PeopleIcon from '@mui/icons-material/People';
import QueueIcon from '@mui/icons-material/Queue';
import MedicalInformationIcon from '@mui/icons-material/MedicalInformation';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import FavoriteIcon from '@mui/icons-material/Favorite';
import AirIcon from '@mui/icons-material/Air';
import ThermostatIcon from '@mui/icons-material/Thermostat';
import BloodtypeIcon from '@mui/icons-material/Bloodtype';
import PersonIcon from '@mui/icons-material/Person';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import AssignmentIcon from '@mui/icons-material/Assignment';
import AssessmentIcon from '@mui/icons-material/Assessment';
import PieChartIcon from '@mui/icons-material/PieChart';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import RecordVoiceOverIcon from '@mui/icons-material/RecordVoiceOver';
import FastForwardIcon from '@mui/icons-material/FastForward';
import { useReportData } from './hooks/useReportData';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

// ─── DESIGN TOKENS ──────────────────────────────────────────
const COLORS = {
  primary: '#3b82f6',
  primaryDark: '#2563eb',
  purple: '#8b5cf6',
  purpleDark: '#7c3aed',
  green: '#10b981',
  greenDark: '#059669',
  amber: '#f59e0b',
  amberDark: '#d97706',
  red: '#ef4444',
  redDark: '#dc2626',
  cyan: '#06b6d4',
  cyanDark: '#0891b2',
  pink: '#ec4899',
  indigo: '#6366f1',
  slate: {
    50: '#f8fafc', 100: '#f1f5f9', 200: '#e2e8f0', 300: '#cbd5e1',
    400: '#94a3b8', 500: '#64748b', 600: '#475569', 700: '#334155',
    800: '#1e293b', 900: '#0f172a'
  }
};

const STATUS_COLORS: Record<string, string> = {
  COMPLETED: COLORS.green,
  APPROVED: COLORS.primary,
  PENDING: COLORS.amber,
  IN_PROGRESS: COLORS.cyan,
  CANCELLED: COLORS.red,
  NO_SHOW: COLORS.slate[400],
  EXPIRED: COLORS.slate[800],
};

const PIE_PALETTE = [COLORS.primary, COLORS.green, COLORS.amber, COLORS.purple, COLORS.red, COLORS.cyan, COLORS.pink, COLORS.indigo];

const RANGE_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'quarter', label: 'This Quarter' },
  { value: 'year', label: 'This Year' },
  { value: 'all', label: 'All Time' },
];

// ─── SHARED COMPONENTS ─────────────────────────────────────
const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <Box sx={{
      bgcolor: 'rgba(255,255,255,0.97)', backdropFilter: 'blur(16px)', p: 2,
      borderRadius: '14px', boxShadow: '0 12px 40px rgba(0,0,0,0.12)',
      border: '1px solid rgba(226,232,240,0.9)', minWidth: 150
    }}>
      <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 800, color: COLORS.slate[800], fontSize: '0.8rem', letterSpacing: '0.02em' }}>{label}</Typography>
      {payload.map((e: any, i: number) => (
        <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: e.color, flexShrink: 0 }} />
          <Typography variant="body2" sx={{ color: COLORS.slate[500], fontWeight: 600, fontSize: '0.8rem' }}>
            {e.name}: <span style={{ color: COLORS.slate[800], fontWeight: 700 }}>{typeof e.value === 'number' ? e.value.toLocaleString() : e.value}</span>
          </Typography>
        </Box>
      ))}
    </Box>
  );
};

const SectionCard = ({ children, sx, ...props }: any) => (
  <Paper elevation={0} sx={{
    p: { xs: 2.5, md: 3 }, borderRadius: '24px',
    background: 'white', border: '1px solid #e2e8f0',
    boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
    transition: 'box-shadow 0.3s, border-color 0.3s',
    '&:hover': { boxShadow: '0 8px 30px rgba(0,0,0,0.06)', borderColor: '#cbd5e1' },
    ...sx
  }} {...props}>
    {children}
  </Paper>
);

const SectionTitle = ({ icon, title, subtitle, color }: { icon: React.ReactNode; title: string; subtitle?: string; color: string }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
    <Box sx={{ p: 1.5, borderRadius: '14px', bgcolor: `${color}12`, color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {icon}
    </Box>
    <Box>
      <Typography variant="h6" sx={{ fontWeight: 800, color: COLORS.slate[800], letterSpacing: '-0.01em', lineHeight: 1.2 }}>{title}</Typography>
      {subtitle && <Typography variant="caption" sx={{ color: COLORS.slate[400], fontWeight: 500 }}>{subtitle}</Typography>}
    </Box>
  </Box>
);

const KPICard = ({ label, value, icon, color, gradient, subtitle }: { label: string; value: string | number; icon: React.ReactNode; color: string; gradient: string; subtitle?: string }) => (
  <Paper elevation={0} sx={{
    p: 3, borderRadius: '22px', background: gradient, color: 'white',
    position: 'relative', overflow: 'hidden', height: '100%',
    minHeight: '160px', display: 'flex', flexDirection: 'column', justifyContent: 'flex-start',
    boxShadow: `0 8px 24px ${color}30`,
    transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)',
    '&:hover': { transform: 'translateY(-4px) scale(1.01)', boxShadow: `0 16px 36px ${color}40` }
  }}>
    <Box sx={{ position: 'relative', zIndex: 1, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'inline-flex', p: 1.2, borderRadius: '12px', bgcolor: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)', mb: 2, width: 'fit-content' }}>
        {icon}
      </Box>
      <Box sx={{ mt: 'auto' }}>
        <Typography variant="h3" sx={{ fontWeight: 900, mb: 0.5, letterSpacing: '-0.03em', lineHeight: 1 }}>{typeof value === 'number' ? value.toLocaleString() : value}</Typography>
        <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 600 }}>{label}</Typography>
        <Box sx={{ minHeight: '1.5rem', mt: 0.5 }}>
          {subtitle && <Typography variant="caption" sx={{ opacity: 0.7, fontWeight: 500, display: 'block' }}>{subtitle}</Typography>}
        </Box>
      </Box>
    </Box>
    <Box sx={{ position: 'absolute', right: -15, bottom: -15, opacity: 0.1, transform: 'rotate(-12deg) scale(1.3)' }}>
      {React.cloneElement(icon as React.ReactElement, { sx: { fontSize: 100 } })}
    </Box>
  </Paper>
);

const MiniStatCard = ({ label, value, icon, color }: { label: string; value: string | number; icon: React.ReactNode; color: string }) => (
  <Box sx={{
    p: 2.5, borderRadius: '18px', bgcolor: `${color}08`, border: `1px solid ${color}15`,
    display: 'flex', alignItems: 'center', gap: 2,
    transition: 'all 0.2s', '&:hover': { bgcolor: `${color}12`, transform: 'translateY(-2px)' }
  }}>
    <Box sx={{ p: 1.2, borderRadius: '12px', bgcolor: `${color}15`, color, display: 'flex' }}>
      {icon}
    </Box>
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 900, color: COLORS.slate[800], lineHeight: 1, letterSpacing: '-0.02em' }}>{typeof value === 'number' ? value.toLocaleString() : value}</Typography>
      <Typography variant="caption" sx={{ color: COLORS.slate[400], fontWeight: 600 }}>{label}</Typography>
    </Box>
  </Box>
);

// ─── TAB PANEL ──────────────────────────────────────────────
interface TabPanelProps { children?: React.ReactNode; index: number; value: number }
function TabPanel({ children, value, index }: TabPanelProps) {
  return value === index ? <Box sx={{ pt: 3 }}>{children}</Box> : null;
}

// ─── MAIN COMPONENT ────────────────────────────────────────
export default function AdminReports() {
  const [range, setRange] = React.useState('all');
  const [rangeAnchor, setRangeAnchor] = React.useState<null | HTMLElement>(null);
  const [tab, setTab] = React.useState(0);
  const { data, loading, error, refetch } = useReportData(range);

  const handleExportCSV = () => {
    if (!data) return;
    
    let csvRows: any[][] = [];
    let filename = `gsy_report_${range}`;

    if (tab === 0) { // Appointments
      filename = `appointments_report_${range}`;
      csvRows = [
        ['GSY Pharma - Appointments Report', '', '', ''],
        ['Generated At:', new Date().toLocaleString(), 'Range:', range],
        [],
        ['Outcome Group', 'Count', 'Percentage', ''],
        ['Total Visits', data.appointments.total, '100%', ''],
        ['Successfully Completed', data.appointments.summary.completed, `${Math.round((data.appointments.summary.completed/data.appointments.total)*100)}%`, ''],
        ['Active (Pending/Appr/In-Prog)', data.appointments.summary.active, `${Math.round((data.appointments.summary.active/data.appointments.total)*100)}%`, ''],
        ['Lost (Canc/No-Show/Exp)', data.appointments.summary.lost, `${Math.round((data.appointments.summary.lost/data.appointments.total)*100)}%`, ''],
        [],
        ['Doctor', 'Specialization', 'Total Assignments', 'Completed', 'Cancelled', 'No-Show', 'Completion Rate (%)'],
        ...data.appointments.topDoctors.map(d => [d.name, d.specialization || 'General', d.total, d.completed, d.cancelled, d.no_show, `${d.completion_rate}%`]),
        [],
        ['DETAILED APPOINTMENT LOG', '', '', '', '', '', '', ''],
        ['ID', 'Date', 'Patient Name', 'Doctor Name', 'Status', 'Reason', 'Notes', 'Created At'],
        ...data.appointments.records.map(a => [
          a.id, 
          new Date(a.appointment_date).toLocaleDateString(), 
          a.patient_name, 
          a.doctor_name, 
          a.status, 
          (a.reason_for_visit || '').replace(/,/g, ';'), 
          (a.notes || '').replace(/,/g, ';'), 
          new Date(a.created_at).toLocaleString()
        ])
      ];
    } else if (tab === 1) { // Queue
      filename = `queue_detailed_report_${range}`;
      csvRows = [
        ['GSY Pharma - Queueing Detailed Activity Report', '', ''],
        ['Generated At:', new Date().toLocaleString(), `Range: ${range}`],
        [],
        ['ID', 'Patient ID', 'Doctor ID', 'Appt ID', 'Type', 'Status', 'Staff ID', 'Created By', 'Queue Date', 'Number', 'Reason', 'Checked In', 'Start Time', 'End Time'],
        ...data.queue.records.map(q => [
          q.id, q.patient_id, q.doctor_id, q.appointment_id || 'N/A', 
          q.queue_type, q.status, 
          q.handled_by_staff_id || 'N/A', 
          q.created_by_staff_id || 'N/A', 
          new Date(q.queue_date).toLocaleDateString(), 
          q.queue_number, 
          (q.reason_for_visit || '').replace(/,/g, ' '),
          q.check_in_time ? new Date(q.check_in_time).toLocaleString() : 'N/A',
          q.consultation_start_time ? new Date(q.consultation_start_time).toLocaleString() : 'N/A',
          q.consultation_end_time ? new Date(q.consultation_end_time).toLocaleString() : 'N/A'
        ])
      ];
    } else if (tab === 2) { // Users
      filename = `users_detailed_report_${range}`;
      csvRows = [
        ['GSY Pharma - User Accounts Detailed Report', '', ''],
        ['Generated At:', new Date().toLocaleString(), `Range: ${range}`],
        [],
        ['User ID', 'Email Address', 'Role', 'Active', 'Email Verified', 'Auth Provider', 'Profile Completed'],
        ...data.users.records.map(u => [
          u.id, u.email, u.role, 
          u.is_active ? 'YES' : 'NO', 
          u.is_email_verified ? 'YES' : 'NO', 
          u.auth_provider, 
          u.profile_completed ? 'YES' : 'NO'
        ])
      ];
    } else if (tab === 3) { // Medical Records
      filename = `medical_records_report_${range}`;
      csvRows = [
        ['GSY Pharma - Medical Records Detailed Analysis', '', ''],
        ['Generated At:', new Date().toLocaleString(), `Range: ${range}`],
        [],
        ['Record ID', 'Case ID', 'Patient ID', 'Doctor ID', 'Visit Date', 'Visit Time', 'Vitals ID', 'Appointment ID', 'Chief Complaint', 'Subjective', 'Objective', 'Assessment', 'Plan Diagnostics', 'Plan Medications', 'Plan Instructions', 'Plan Notes', 'Diagnosis', 'ICD10 Codes', 'Lab Results', 'Follow Up Date', 'Follow Up Appt ID'],
        ...data.medicalRecords.records.map(r => [
          r.record_id, r.case_id, r.patient_id, r.doctor_id, 
          r.visit_date ? new Date(r.visit_date).toLocaleDateString() : 'N/A', 
          r.visit_time || 'N/A',
          r.vitals_id || 'N/A', r.appointment_id || 'N/A',
          String(r.chief_complaint || '').replace(/,/g, ';'), 
          String(r.subjective || '').replace(/,/g, ';'), 
          String(r.objective || '').replace(/,/g, ';'),
          String(r.assessment || '').replace(/,/g, ';'), 
          String(r.plan_diagnostics || '').replace(/,/g, ';'), 
          String(r.plan_medications || '').replace(/,/g, ';'),
          String(r.plan_instructions || '').replace(/,/g, ';'), 
          String(r.plan_notes || '').replace(/,/g, ';'),
          String(r.diagnosis || '').replace(/,/g, ';'), 
          (typeof r.diagnosis_icd_codes === 'string' ? r.diagnosis_icd_codes : JSON.stringify(r.diagnosis_icd_codes || [])).replace(/,/g, ';'),
          (r.laboratory_results_urls || []).join('; '),
          r.follow_up_date ? new Date(r.follow_up_date).toLocaleDateString() : 'N/A',
          r.follow_up_appointment_id || 'N/A'
        ])
      ];
    } else if (tab === 4) { // Vitals - RAW DATA CSV
      filename = `vitals_raw_export_${range}`;
      csvRows = [
        ['Recorded At', 'Recorded By', 'Patient ID', 'Systolic BP', 'Diastolic BP', 'Heart Rate', 'Respiratory Rate', 'Temperature', 'Oxygen Saturation', 'Weight', 'Height', 'BMI']
      ];
      
      data.vitals.records.forEach(r => {
        csvRows.push([
          new Date(r.recorded_at).toISOString().replace('T', ' ').split('.')[0],
          r.recorded_by || 'N/A',
          r.patient_id || 'N/A',
          r.systolic_bp || 0,
          r.diastolic_bp || 0,
          r.heart_rate_bpm || 0,
          r.respiratory_rate_bpm || 0,
          r.temperature_c || 0,
          r.oxygen_saturation_pct || 0,
          r.weight_kg || 0,
          r.height_cm || 0,
          r.bmi || 0
        ]);
      });

      // If multiple records exist, add a footer section for summary aggregation (machine friendly)
      if (data.vitals.total > 1) {
        csvRows.push([]);
        csvRows.push(['Summary Statistics (Aggregated)']);
        csvRows.push(['Metric', 'Average', 'Minimum', 'Maximum', 'Status']);
        const avg = data.vitals.averages;
        csvRows.push(['Systolic BP', avg.systolic, avg.minSystolic, avg.maxSystolic, avg.systolic > 140 ? 'Elevated' : 'Normal']);
        csvRows.push(['Diastolic BP', avg.diastolic, avg.minDiastolic, avg.maxDiastolic, avg.diastolic > 90 ? 'Elevated' : 'Normal']);
        csvRows.push(['Heart Rate', avg.heartRate, avg.minHeartRate, avg.maxHeartRate, avg.heartRate > 100 ? 'Tachycardia' : 'Normal']);
        csvRows.push(['Oxygen Saturation', avg.spo2, avg.minSpo2, avg.maxSpo2, avg.spo2 < 95 ? 'Low' : 'Normal']);
      }
    }
    
    const csvString = csvRows.map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csvString], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleExportPDF = () => {
    if (!data) return;
    
    const doc = new jsPDF();
    const timestamp = new Date().toLocaleString();
    let title = "GSY PHARMA - CLINICAL REPORT";
    let filename = `gsy_report_${range}`;
    let tableData: any[][] = [];
    let tableHeaders: string[] = [];

    // Header
    doc.setFontSize(22);
    doc.setTextColor(59, 130, 246); // Primary blue
    doc.text("GSY PHARMA", 15, 20);
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated: ${timestamp}`, 15, 28);
    doc.text(`Filter Range: ${range.toUpperCase()}`, 15, 33);
    doc.setDrawColor(226, 232, 240);
    doc.line(15, 38, 195, 38);

    if (tab === 0) {
      const appt = data.appointments;
      filename = `appointments_executive_report_${range}`;
      title = "APPOINTMENTS ANALYTICS EXECUTIVE REPORT";
      
      const completionRate = appt.total > 0 ? ((appt.summary.completed / appt.total) * 100).toFixed(1) : "0.0";
      const approvalRate = appt.total > 0 ? ((appt.summary.approved / appt.total) * 100).toFixed(1) : "0.0";
      const cancellationRate = appt.total > 0 ? ((appt.summary.cancelled / appt.total) * 100).toFixed(1) : "0.0";
      const noShowRate = appt.summary.approved > 0 ? ((appt.summary.no_show / appt.summary.approved) * 100).toFixed(1) : "0.0";
      const expiryRate = appt.total > 0 ? ((appt.summary.expired / appt.total) * 100).toFixed(1) : "0.0";

      doc.setFontSize(14);
      doc.setTextColor(30, 41, 59);
      doc.text(title, 15, 48);

      // --- SECTION 1: EXECUTIVE SUMMARY ---
      doc.setFontSize(12);
      doc.setFont("Helvetica", "bold");
      doc.text("1. EXECUTIVE SUMMARY", 15, 60);
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(10);
      const summaryText = `This report provides a comprehensive analysis of the ${appt.total} appointment requests processed by the MediSync system during the selected period. Current performance indicates a ${completionRate}% successful completion rate. The clinical flow analysis shows ${appt.summary.active} active engagements and ${appt.summary.lost} terminal drops due to cancellations, no-shows, or expiry. Historical trends suggest ${parseFloat(completionRate) < 50 ? 'significant workflow friction' : 'moderate operational efficiency'} in transitioning requests to finalized clinical outcomes.`;
      const splitSummary = doc.splitTextToSize(summaryText, 180);
      doc.text(splitSummary, 15, 66);

      // --- SECTION 2: KEY PERFORMANCE INDICATORS (KPIs) ---
      doc.setFontSize(12);
      doc.setFont("Helvetica", "bold");
      doc.text("2. KEY PERFORMANCE INDICATORS", 15, 85);
      
      autoTable(doc, {
        startY: 90,
        head: [["KPI", "Value", "Clinical Significance", "Status"]],
        body: [
          ["Total Volume", appt.total, "Overall clinic request load", "N/A"],
          ["Completion Rate", `${completionRate}%`, "Ratio of successful clinical visits", parseFloat(completionRate) > 70 ? "Good" : "Action Required"],
          ["Approval Rate", `${approvalRate}%`, "Conversion of requests to approved", parseFloat(approvalRate) > 60 ? "Efficient" : "Moderate"],
          ["No-Show Rate", `${noShowRate}%`, "Patient non-attendance factor", parseFloat(noShowRate) > 10 ? "Critical" : "Good"],
          ["Expiry Rate", `${expiryRate}%`, "Unprocessed administrative backlog", parseFloat(expiryRate) > 5 ? "Critical" : "Normal"],
          ["Avg Process Time", `${appt.avgProcessingMin}m`, "Duration of clinical engagement", appt.avgProcessingMin < 45 ? "Optimal" : "High"]
        ],
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59] },
        styles: { fontSize: 8 }
      });

      // --- SECTION 3: APPOINTMENT LIFECYCLE ANALYSIS ---
      doc.setFontSize(12);
      doc.setFont("Helvetica", "bold");
      const lifeY = (doc as any).lastAutoTable.finalY + 15;
      doc.text("3. APPOINTMENT LIFECYCLE ANALYSIS", 15, lifeY);
      
      autoTable(doc, {
        startY: lifeY + 5,
        head: [["Lifecycle Stage", "Count", "Role in Workflow"]],
        body: [
          ["PENDING", appt.summary.pending, "Initial patient request awaiting staff check"],
          ["APPROVED", appt.summary.approved, "Validated slot; patient scheduled"],
          ["IN_PROGRESS", appt.summary.in_progress, "Active clinical consultation in session"],
          ["COMPLETED", appt.summary.completed, "Finalized clinical outcome reached"]
        ],
        theme: 'striped',
        headStyles: { fillColor: [59, 130, 246] },
        styles: { fontSize: 8 }
      });

      // --- SECTION 4: OUTCOME DISTRIBUTION ---
      doc.setFontSize(12);
      doc.setFont("Helvetica", "bold");
      const distY = (doc as any).lastAutoTable.finalY + 15;
      doc.text("4. OUTCOME DISTRIBUTION", 15, distY);
      
      autoTable(doc, {
        startY: distY + 5,
        head: [["Category", "States Included", "Count", "Percentage"]],
        body: [
          ["Active Flow", "Pending, Approved, In-Prog", appt.summary.active, `${((appt.summary.active/appt.total)*100).toFixed(1)}%`],
          ["Success", "Completed", appt.summary.completed, `${((appt.summary.completed/appt.total)*100).toFixed(1)}%`],
          ["Lost Value", "Cancelled, No-Show, Expired", appt.summary.lost, `${((appt.summary.lost/appt.total)*100).toFixed(1)}%`]
        ],
        theme: 'grid',
        headStyles: { fillColor: [16, 185, 129] },
        styles: { fontSize: 8 }
      });

      // Check for page break
      if ((doc as any).lastAutoTable.finalY > 230) doc.addPage();

      // --- SECTION 5: MONTHLY APPOINTMENT TREND ---
      doc.setFontSize(12);
      doc.setFont("Helvetica", "bold");
      const trendY = (doc as any).lastAutoTable.finalY > 230 ? 20 : (doc as any).lastAutoTable.finalY + 15;
      doc.text("5. MONTHLY ANALYTICS (12-MONTH PERIOD)", 15, trendY);
      
      autoTable(doc, {
        startY: trendY + 5,
        head: [["Month", "Total Requests", "Completed", "Lost (Canc/NS/Exp)"]],
        body: appt.monthlyTrend.slice(-12).map(m => [m.label, m.total, m.completed, m.lost]),
        theme: 'striped',
        headStyles: { fillColor: [100, 116, 139] },
        styles: { fontSize: 8 }
      });

      // --- SECTION 6: DAILY ACTIVITY (LAST 30 DAYS) ---
      if ((doc as any).lastAutoTable.finalY > 230) doc.addPage();
      doc.setFontSize(12);
      doc.setFont("Helvetica", "bold");
      const dailyY = (doc as any).lastAutoTable.finalY > 230 ? 20 : (doc as any).lastAutoTable.finalY + 15;
      doc.text("6. DAILY OPERATIONAL ACTIVITY (LAST 30 DAYS)", 15, dailyY);
      
      const avgDaily = (appt.dailyTrend.reduce((acc, curr) => acc + curr.total, 0) / 30).toFixed(1);
      const peakDay = [...appt.dailyTrend].sort((a,b) => b.total - a.total)[0];
      
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(9);
      const dailyAnalysis = [
          `• Average Daily Volume: ${avgDaily} appointments per day.`,
          `• Peak Operational Day: ${peakDay?.label || 'N/A'} with ${peakDay?.total || 0} requests.`,
          `• Volume Consistency: Activity fluctuated between ${Math.min(...appt.dailyTrend.map(d=>d.total))} and ${Math.max(...appt.dailyTrend.map(d=>d.total))} daily requests.`
      ];
      doc.text(dailyAnalysis, 15, dailyY + 8);

      // --- SECTION 7: DOCTOR PERFORMANCE ANALYSIS ---
      const nextY = dailyY + 30;
      const startDocY = nextY > 230 ? 20 : nextY;
      if (nextY > 230) doc.addPage();
      
      doc.setFontSize(12);
      doc.setFont("Helvetica", "bold");
      doc.text("7. PRACTITIONER PERFORMANCE ANALYSIS", 15, startDocY);
      
      autoTable(doc, {
        startY: startDocY + 5,
        head: [["Physician Name", "Specialization", "Assignments", "Done", "Lost", "Efficiency"]],
        body: appt.topDoctors.map(d => [d.name, d.specialization || 'Clinical', d.total, d.completed, (d.cancelled + d.no_show), `${d.completion_rate}%`]),
        theme: 'grid',
        headStyles: { fillColor: [59, 130, 246] },
        styles: { fontSize: 8 }
      });

      // --- SECTION 8 & 9: CRITICAL FINDINGS & RECOMMENDATIONS ---
      const finalY = (doc as any).lastAutoTable.finalY + 15;
      if (finalY > 230) doc.addPage();
      const currentY = finalY > 230 ? 20 : finalY;

      doc.setFontSize(12);
      doc.setFont("Helvetica", "bold");
      doc.text("8. CRITICAL FINDINGS", 15, currentY);
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(9);
      const findings = [
        parseFloat(expiryRate) > 5 ? "• EXTREME BACKLOG: High expiry rate suggests bottlenecks in administrative processing." : "• Administrative processing is synchronized with demand.",
        parseFloat(noShowRate) > 10 ? "• LOW ENGAGEMENT: Professional intervention required to reduce high patient no-show rates." : "• Patient attendance aligns with healthcare industry standards.",
        parseFloat(completionRate) < 50 ? "• WORKFLOW FRICTION: Clinical completion rate is below benchmark; check for service delays." : "• System maintains a healthy volume of successful clinical closures."
      ];
      doc.text(findings, 15, currentY + 7);

      doc.setFontSize(12);
      doc.setFont("Helvetica", "bold");
      doc.text("9. STRATEGIC RECOMMENDATIONS", 15, currentY + 30);
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(9);
      const recs = [
          "1. Integrate automated SMS/Notification reminders to mitigate no-show rates.",
          "2. Implement rapid-approval protocols for 'PENDING' requests to reduce expiry triggers.",
          "3. Optimize physician workload distribution during peak demand periods.",
          "4. Enhance patient orientation regarding appointment cancellation policies."
      ];
      doc.text(recs, 15, currentY + 37);

      doc.setFontSize(12);
      doc.setFont("Helvetica", "bold");
      doc.text("10. CONCLUSION", 15, currentY + 65);
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(10);
      const conclusion = `The MediSync system demonstrates robustness in handling appointment lifecycles. While the current operational data shows a ${completionRate}% success rate, implementing the outlined strategic recommendations will lead to enhanced throughput and patient compliance. The system is deemed highly suitable for real-world deployment and clinical auditing.`;
      doc.text(doc.splitTextToSize(conclusion, 180), 15, currentY + 71);
    } else if (tab === 1) {
      title = range === 'today' ? "QUEUE OPERATIONAL REPORT" : "QUEUE PERFORMANCE REPORT";
      filename = `queue_report_${range}`;
      const q = data.queue;
      const sr = q.summary.totalEntries > 0 ? Math.round((q.summary.served / q.summary.totalEntries) * 100) : 0;
      
      doc.setFontSize(14);
      doc.setTextColor(51);
      doc.text(title, 15, 48);

      // Section 1: Summary Context
      doc.setFontSize(11);
      doc.setTextColor(100);
      doc.text(`Queue analytics context: ${range === 'today' ? 'Live operational flow and current states' : 'Historical performance and outcome analysis'}.`, 15, 54);
      
      doc.setFontSize(12);
      doc.setTextColor(51);
      doc.text(range === 'today' ? "CURRENT QUEUE STATUS" : "QUEUE SUMMARY", 15, 65);
      
      const summaryBody = range === 'today' ? [
        ["Waiting", q.summary.waiting],
        ["Arrived", q.summary.arrived],
        ["Serving", q.summary.serving],
        ["Served", q.summary.served],
        ["Skipped", q.summary.skipped],
        ["Cancelled", q.summary.cancelled]
      ] : [
        ["Total Queue Entries", q.summary.totalEntries],
        ["Total Served", q.summary.served],
        ["Total Skipped", q.summary.skipped],
        ["Total Cancelled", q.summary.cancelled]
      ];

      autoTable(doc, {
        head: [["METRIC", "VALUE"]],
        body: summaryBody,
        startY: 70,
        theme: 'striped',
        headStyles: { fillColor: [139, 92, 246] },
        styles: { fontSize: 9 }
      });

      // Section 2: Performance Metrics (Always)
      const perfY = (doc as any).lastAutoTable.finalY + 15;
      doc.setFontSize(12);
      doc.text("PERFORMANCE METRICS", 15, perfY);
      
      autoTable(doc, {
        head: [["PERFORMANCE INDICATOR", "RESULT"]],
        body: [
          ["Average Wait Time", `${q.summary.avgWaitMin} minutes`],
          ["Service Rate", `${sr}% (${q.summary.served} of ${q.summary.totalEntries} served)`]
        ],
        startY: perfY + 5,
        theme: 'grid',
        headStyles: { fillColor: [59, 130, 246] },
        styles: { fontSize: 9 }
      });

      // Section 3: Peak Hours
      const peakY = (doc as any).lastAutoTable.finalY + 15;
      doc.setFontSize(12);
      doc.text("PEAK ARRIVAL ANALYSIS", 15, peakY);
      
      const sortedPeak = [...q.peakHours].sort((a,b) => b.count - a.count).slice(0, 3);
      const peakText = sortedPeak.length > 0 
        ? sortedPeak.map(p => `${p.hour}:00 (${p.count} entries)`).join(", ")
        : "No significant peak data for this period.";
      
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Identified Peak Hours: ${peakText}`, 15, peakY + 8);

      // Section 4: Interpretation
      const interpY = peakY + 22;
      doc.setFontSize(12);
      doc.setTextColor(51);
      doc.text("ADMINISTRATIVE INTERPRETATION", 15, interpY);
      
      doc.setFontSize(10);
      doc.setTextColor(80);
      let interpretation = "";
      if (range === 'today') {
        interpretation = `Real-time data indicates that queue activity is ongoing for ${rangeLabel}. With ${q.summary.waiting} patients waiting and ${q.summary.serving} currently being served, staff should monitor wait times to maintain a high service rate.`;
      } else {
        interpretation = `Historical analysis for ${rangeLabel} shows a total volume of ${q.summary.totalEntries} entries. The service rate of ${sr}% reflects the operational efficiency of the clinic during this timeframe. `;
        if (sr > 80) interpretation += "The high service rate indicates excellent patient throughput. ";
        else if (sr < 50) interpretation += "The service rate suggests potential bottlenecks in patient processing or high cancellation rates. ";
        interpretation += "Wait time averages are consistent with resource allocation for this period.";
      }
      
      const splitText = doc.splitTextToSize(interpretation, 180);
      doc.text(splitText, 15, interpY + 8);

      // Notes & Disclaimer
      const discY = Math.max(interpY + 35, (doc as any).lastAutoTable.finalY + 25); // Dynamic positioning
      doc.setFontSize(9);
      doc.setTextColor(150);
      doc.text("NOTES & DISCLAIMER", 15, discY);
      doc.text("This report summarizes queue activity based on the selected timeframe. Real-time states (Waiting, Arrived, Serving)", 15, discY + 5);
      doc.text("are only included for current-day reports, while historical reports focus exclusively on completed outcomes.", 15, discY + 10);
    } else if (tab === 2) {
      title = "USERS DISTRIBUTION REPORT";
      filename = `users_distribution_report_${range}`;
      const u = data.users;
      
      doc.setFontSize(14);
      doc.setTextColor(51);
      doc.text(title, 15, 48);

      // Summary Header
      doc.setFontSize(11);
      doc.setTextColor(100);
      doc.text(`User registration and distribution summary for the ${rangeLabel} period.`, 15, 54);
      doc.setFontSize(12);
      doc.setTextColor(51);
      doc.text(`TOTAL NEW REGISTRATIONS: ${u.total}`, 15, 62);
      
      // User Role Distribution Table
      const roleData = u.byRole.map(r => [r.role, r.count]);
      autoTable(doc, { 
        head: [["USER ROLE", "COUNT"]], 
        body: roleData, 
        startY: 70,
        theme: 'striped',
        headStyles: { fillColor: [6, 182, 212] },
        styles: { fontSize: 9 }
      });
      
      // Patient Demographics Table
      const genderData = u.genderDistribution.map(g => {
        const total = u.genderDistribution.reduce((s, x) => s + x.count, 0);
        const pct = total > 0 ? `${Math.round((g.count / total) * 100)}%` : '0%';
        return [g.gender, g.count, pct];
      });
      
      doc.setFontSize(12);
      doc.setTextColor(51);
      doc.text("PATIENT DEMOGRAPHICS", 15, (doc as any).lastAutoTable.finalY + 15);
      
      autoTable(doc, {
        head: [["GENDER", "COUNT", "PERCENTAGE"]],
        body: genderData,
        startY: (doc as any).lastAutoTable.finalY + 20,
        theme: 'grid',
        headStyles: { fillColor: [236, 72, 153] },
        styles: { fontSize: 9 }
      });

      // Interpretation Section
      const finalY = (doc as any).lastAutoTable.finalY + 15;
      doc.setFontSize(12);
      doc.setTextColor(51);
      doc.text("ADMINISTRATIVE INTERPRETATION", 15, finalY);
      
      doc.setFontSize(10);
      doc.setTextColor(80);
      
      let interpretation = "";
      if (u.total === 0) {
        interpretation = `During the ${rangeLabel} period, no new user registrations were recorded. Registration velocity is currently stable with no new growth.`;
      } else {
        const topRole = u.byRole[0]?.role || "N/A";
        const totalGender = u.genderDistribution.reduce((s, x) => s + x.count, 0);
        const topGender = u.genderDistribution[0]?.gender || "N/A";
        
        interpretation = `For the ${rangeLabel} period, the system captured ${u.total} new registrations. `;
        if (u.byRole.length > 0) {
          interpretation += `The registration trend is primarily driven by the ${topRole} role, indicating a targeted expansion in this user segment. `;
        }
        if (totalGender > 0) {
          interpretation += `Demographic data highlights that ${topGender} users represent the largest percentage of new patient registrations. `;
        }
        interpretation += "The data suggests a balanced growth pattern across the Medisync ecosystem for the highlighted timeframe.";
      }
      
      const splitText = doc.splitTextToSize(interpretation, 180);
      doc.text(splitText, 15, finalY + 8);

      // Disclaimer
      const disclaimerY = Math.max(finalY + 35, (doc as any).lastAutoTable.finalY + 45);
      doc.setFontSize(9);
      doc.setTextColor(150);
      doc.text("NOTES & DISCLAIMER", 15, disclaimerY);
      doc.text("This report summarizes user distribution, registration trends, and demographic insights based on the selected ", 15, disclaimerY + 5);
      doc.text("timeframe. It is intended for administrative use and does not contain sensitive user metadata or PII.", 15, disclaimerY + 10);
    } else if (tab === 3) {
      title = "MEDICAL RECORDS REPORT";
      filename = `medical_records_report_${range}`;
      const mr = data.medicalRecords;
      
      doc.setFontSize(14);
      doc.setTextColor(51);
      doc.text(title, 15, 48);

      // Summary
      doc.setFontSize(11);
      doc.setTextColor(100);
      doc.text(`Medical record activity summary for the ${rangeLabel} period.`, 15, 54);
      doc.setFontSize(12);
      doc.setTextColor(51);
      doc.text(`TOTAL RECORDS CREATED: ${mr.total}`, 15, 62);
      
      // Top Diagnoses Table
      const diagData = mr.topDiagnoses.slice(0, 10).map(d => [d.name, d.count]);
      autoTable(doc, { 
        head: [["DIAGNOSIS", "COUNT"]], 
        body: diagData, 
        startY: 70,
        theme: 'striped',
        headStyles: { fillColor: [16, 185, 129] },
        styles: { fontSize: 9 }
      });
      
      // Records per Doctor Table
      const doctorData = mr.recordsPerDoctor.map(d => [d.name, d.count]);
      doc.setFontSize(12);
      doc.setTextColor(51);
      doc.text("RECORDS BY DOCTOR", 15, (doc as any).lastAutoTable.finalY + 15);
      
      autoTable(doc, {
        head: [["Doctor", "Records Created"]],
        body: doctorData,
        startY: (doc as any).lastAutoTable.finalY + 20,
        headStyles: { fillColor: [59, 130, 246] }
      });
    } else if (tab === 4) {
      const v = data.vitals;
      const avg = v.averages;
      const alerts = v.alerts;
      title = "CLINICAL VITALS REPORT";
      filename = `clinical_vitals_report_${range}`;
      
      const isSingle = v.total === 1;
      const hasAbnormalities = (alerts.highBP + alerts.tachycardia + alerts.lowSpO2) > 0;
      const overallStatus = hasAbnormalities 
        ? "ABNORMALITIES DETECTED" 
        : "WITHIN NORMAL CLINICAL THRESHOLDS";
      
      doc.setFontSize(14);
      doc.setTextColor(hasAbnormalities ? 220 : 51);
      doc.text(title, 15, 48);
      
      doc.setFontSize(11);
      doc.setTextColor(100);
      doc.text(`Overall Status: ${overallStatus}`, 15, 56);
      doc.text(`Total Records Analyzed: ${v.total}`, 15, 62);
      
      const formatStatus = (val: number, low: number, high: number, lowLabel: string, highLabel: string) => {
        return val > high ? highLabel : val < low ? lowLabel : "Normal";
      };

      const sysStatus = formatStatus(avg.systolic, 90, 140, "Low", "Elevated");
      const diaStatus = formatStatus(avg.diastolic, 60, 90, "Low", "Elevated");
      let bpStatus = "Normal";
      if (sysStatus === "Elevated" || diaStatus === "Elevated") bpStatus = "Elevated";
      else if (sysStatus === "Low" || diaStatus === "Low") bpStatus = "Low";
      
      const hrStatus = formatStatus(avg.heartRate, 60, 100, "Bradycardia", "Tachycardia");
      const rrStatus = formatStatus(avg.respRate, 12, 20, "Bradypnea", "Tachypnea");
      const tempStatus = formatStatus(avg.temperature, 36.1, 37.5, "Hypothermic", "Febrile");
      const spo2Status = avg.spo2 < 95 ? "Hypoxia Risk" : "Normal";
      
      const getBmiStatus = (bmi: number) => {
        if (!bmi || bmi === 0) return "Not Recorded";
        if (bmi < 18.5) return "Underweight";
        if (bmi >= 25 && bmi < 30) return "Overweight";
        if (bmi >= 30) return "Obese";
        return "Normal";
      };
      const bmiStatus = getBmiStatus(avg.bmi);

      if (isSingle) {
        const singleRows = [
          ["Blood Pressure", `${avg.systolic || '-'}/${avg.diastolic || '-'} mmHg`, bpStatus],
          ["Heart Rate", `${avg.heartRate || '-'} bpm`, hrStatus],
          ["Respiratory Rate", `${avg.respRate || '-'} breaths/min`, rrStatus],
          ["Temperature", `${avg.temperature || '-'} °C`, tempStatus],
          ["Oxygen Saturation", `${avg.spo2 || '-'}%`, spo2Status],
          ["Weight", `${avg.weight ? `${avg.weight} kg` : '-'}`, "-"],
          ["Height", `${avg.height ? `${avg.height} cm` : '-'}`, "-"],
          ["BMI", `${avg.bmi || '-'}`, bmiStatus]
        ];

        autoTable(doc, {
          head: [["Metric", "Value", "Status"]],
          body: singleRows,
          startY: 70,
          theme: 'grid',
          headStyles: { fillColor: [239, 68, 68] },
          styles: { fontSize: 10 },
          didParseCell: (data) => {
            if (data.column.index === 2 && !["Normal", "-", "Not Recorded"].includes(data.cell.text[0])) {
              data.cell.styles.textColor = [220, 38, 38];
              data.cell.styles.fontStyle = 'bold';
            }
          }
        });
      } else {
        const aggregatedRows = [
          ["Systolic BP", `${avg.systolic || '-'} mmHg`, avg.minSystolic || '-', avg.maxSystolic || '-', sysStatus],
          ["Diastolic BP", `${avg.diastolic || '-'} mmHg`, avg.minDiastolic || '-', avg.maxDiastolic || '-', diaStatus],
          ["Heart Rate", `${avg.heartRate || '-'} bpm`, avg.minHeartRate || '-', avg.maxHeartRate || '-', hrStatus],
          ["Respiratory Rate", `${avg.respRate || '-'} breaths/min`, avg.minRespRate || '-', avg.maxRespRate || '-', rrStatus],
          ["Temperature", `${avg.temperature || '-'} °C`, avg.minTemp || '-', avg.maxTemp || '-', tempStatus],
          ["Oxygen Saturation", `${avg.spo2 || '-'}%`, avg.minSpo2 || '-', avg.maxSpo2 || '-', spo2Status],
          ["Weight", `${avg.weight ? `${avg.weight} kg` : '-'}`, avg.minWeight || '-', avg.maxWeight || '-', "-"],
          ["Height", `${avg.height ? `${avg.height} cm` : '-'}`, avg.minHeight || '-', avg.maxHeight || '-', "-"],
          ["BMI", `${avg.bmi || '-'}`, avg.minBmi || '-', avg.maxBmi || '-', bmiStatus]
        ];

        autoTable(doc, {
          head: [["Metric", "Average", "Min", "Max", "Status"]],
          body: aggregatedRows,
          startY: 70,
          theme: 'grid',
          headStyles: { fillColor: [239, 68, 68] },
          styles: { fontSize: 9 },
          didParseCell: (data) => {
            if (data.column.index === 4 && data.cell.text[0] !== "Normal") {
              data.cell.styles.textColor = [220, 38, 38];
              data.cell.styles.fontStyle = 'bold';
            }
          }
        });
      }

      const finalY = (doc as any).lastAutoTable.finalY + 15;
      doc.setFontSize(12);
      doc.setTextColor(51);
      doc.text("CLINICAL INTERPRETATION", 15, finalY);
      
      doc.setFontSize(10);
      doc.setTextColor(80);
      
      let interpretation = "";
      if (isSingle) {
        if (!hasAbnormalities) {
          interpretation = "The recorded vital signs are within normal clinical thresholds. No abnormalities were observed in the recorded data.";
        } else {
          interpretation = "This patient record indicates readings outside of normal clinical thresholds. Clinical review is recommended.";
        }
      } else {
        if (!hasAbnormalities) {
          interpretation = "The aggregated vital signs across the selected period are within normal clinical thresholds. No widespread abnormalities were observed in the dataset.";
        } else {
          interpretation = "The aggregated vital signs highlight several metrics outside standard thresholds.";
          if (alerts.highBP > 0) interpretation += " Elevated blood pressure observations warrant follow-up.";
          if (alerts.lowSpO2 > 0) interpretation += " Low oxygen saturation levels were detected; clinical review is recommended.";
          if (alerts.tachycardia > 0) interpretation += " Cardiovascular variability (tachycardia) was identified in a subset of the data.";
        }
      }
      
      const splitText = doc.splitTextToSize(interpretation, 180);
      doc.text(splitText, 15, finalY + 8);

      const disclaimerY = finalY + 30;
      doc.setFontSize(9);
      doc.setTextColor(150);
      doc.text("NOTES & DISCLAIMER", 15, disclaimerY);
      if (isSingle) {
        doc.text("This report provides a clinical snapshot of a single patient vitals record.", 15, disclaimerY + 5);
        doc.text("It is intended for administrative and clinical review, and does not replace medical diagnosis.", 15, disclaimerY + 10);
      } else {
        doc.text("This report is based on recorded patient vitals within the selected timeframe. Values represent aggregated", 15, disclaimerY + 5);
        doc.text("statistics and may include outliers. This is for administrative oversight and does not replace medical diagnosis.", 15, disclaimerY + 10);
      }
    }

    doc.save(`${filename}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const rangeLabel = RANGE_OPTIONS.find(r => r.value === range)?.label || 'All Time';

  if (loading) {
    return (
      <Box sx={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', bgcolor: COLORS.slate[50] }}>
        <Box sx={{ width: 280, mb: 3 }}>
          <LinearProgress sx={{ height: 6, borderRadius: 3, bgcolor: COLORS.slate[100],
            '& .MuiLinearProgress-bar': { borderRadius: 3, background: `linear-gradient(90deg, ${COLORS.primary}, ${COLORS.purple})` }
          }} />
        </Box>
        <Typography variant="subtitle1" sx={{ color: COLORS.slate[400], fontWeight: 700 }}>Generating reports...</Typography>
      </Box>
    );
  }

  if (error || !data) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography color="error" variant="h6">Failed to load reports</Typography>
        <Button onClick={refetch} sx={{ mt: 2 }}>Retry</Button>
      </Box>
    );
  }

  const { appointments: appt, queue, users, medicalRecords: mr, vitals } = data;

  // Compute key rates for executive summary
  const completionRate = appt.total > 0 ? Math.round((appt.summary.completed / appt.total) * 100) : 0;
  const serveRate = queue.summary.totalEntries > 0 ? Math.round((queue.summary.served / queue.summary.totalEntries) * 100) : 0;

  return (
    <Box sx={{
      background: COLORS.slate[50], minHeight: '100vh', display: 'flex', flexDirection: 'column',
      overflowY: 'auto', overflowX: 'hidden',
      '&::-webkit-scrollbar': { display: 'none' }, scrollbarWidth: 'none', pb: 8
    }}>
      <style>
        {`
          @media print {
            .no-print { display: none !important; }
            body { background: white !important; }
            .MuiPaper-root { box-shadow: none !important; border: 1px solid #eee !important; page-break-inside: avoid; }
            .recharts-responsive-container { width: 100% !important; height: 300px !important; }
            .MuiTabs-root { display: none !important; }
          }
        `}
      </style>
      {/* ─── PREMIUM HEADER ─────────────────────────────── */}
      <Box sx={{ position: 'sticky', top: 24, zIndex: 1000, mx: 3, mt: 3, mb: 4 }}>
        <Box sx={{
          bgcolor: 'rgba(255,255,255,0.88)', backdropFilter: 'blur(24px)',
          borderRadius: '24px', boxShadow: '0 4px 24px rgba(0,0,0,0.05)',
          border: '1px solid rgba(255,255,255,0.6)', p: { xs: 3, md: 4 },
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2
        }}>
          <Box>
            <Typography variant="h3" sx={{
              fontWeight: 900,
              background: 'linear-gradient(135deg, #0f172a 0%, #334155 100%)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              mb: 0.5, letterSpacing: '-0.03em'
            }}>
              Reports & Analytics
            </Typography>
            <Typography variant="subtitle1" sx={{ color: COLORS.slate[400], fontWeight: 500, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: COLORS.green, boxShadow: `0 0 12px ${COLORS.green}` }} />
              GSY Pharma · Comprehensive clinical performance metrics
            </Typography>
          </Box>
          <Box className="no-print" sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
            <Tooltip title="Refresh data">
              <IconButton onClick={refetch} sx={{
                bgcolor: 'white', border: '1px solid #e2e8f0', borderRadius: '12px',
                '&:hover': { bgcolor: COLORS.slate[50] }
              }}>
                <RefreshIcon sx={{ fontSize: 20, color: COLORS.slate[500] }} />
              </IconButton>
            </Tooltip>
            <Button
              startIcon={<FilterListIcon />}
              onClick={(e) => setRangeAnchor(e.currentTarget)}
              sx={{
                borderRadius: '12px', textTransform: 'none', border: '1px solid #e2e8f0',
                color: COLORS.slate[600], fontWeight: 700, bgcolor: 'white', px: 2.5,
                '&:hover': { bgcolor: COLORS.slate[50], borderColor: COLORS.slate[300] }
              }}
            >
              {rangeLabel}
            </Button>
            <Menu
              anchorEl={rangeAnchor} open={Boolean(rangeAnchor)}
              onClose={() => setRangeAnchor(null)}
              PaperProps={{ sx: { borderRadius: '14px', mt: 1, boxShadow: '0 12px 40px rgba(0,0,0,0.12)', minWidth: 160 } }}
            >
              {RANGE_OPTIONS.map(opt => (
                <MenuItem key={opt.value} selected={range === opt.value}
                  onClick={() => { setRange(opt.value); setRangeAnchor(null); }}
                  sx={{ fontWeight: 600, borderRadius: '8px', mx: 1, my: 0.3, fontSize: '0.9rem' }}
                >{opt.label}</MenuItem>
              ))}
            </Menu>
            <Button
              startIcon={<DownloadIcon />}
              onClick={handleExportCSV}
              sx={{
                borderRadius: '12px', textTransform: 'none', border: '1px solid #e2e8f0',
                color: COLORS.slate[600], fontWeight: 700, bgcolor: 'white', px: 2,
                '&:hover': { bgcolor: COLORS.slate[50], borderColor: COLORS.slate[300] }
              }}
            >
              CSV
            </Button>
            <Button
              startIcon={<AssessmentIcon />}
              variant="contained"
              onClick={handleExportPDF}
              sx={{
                borderRadius: '12px', textTransform: 'none',
                background: `linear-gradient(135deg, ${COLORS.primary} 0%, ${COLORS.primaryDark} 100%)`,
                fontWeight: 700, boxShadow: `0 4px 14px ${COLORS.primary}35`,
                '&:hover': { boxShadow: `0 8px 24px ${COLORS.primary}50` }
              }}
            >
              PDF
            </Button>
          </Box>
        </Box>
      </Box>

      <Box sx={{ px: { xs: 3, md: 4 }, display: 'flex', flexDirection: 'column', gap: 4 }}>

        {/* ─── EXECUTIVE KPI CARDS ───────────────────────── */}
        <Grid container spacing={2.5} alignItems="stretch">
          <Grid item xs={12} sm={6} md={4} lg={2.4}>
            <KPICard label="Appointments" value={appt.total} icon={<EventIcon />}
              color={COLORS.primary} gradient={`linear-gradient(135deg, ${COLORS.primary} 0%, ${COLORS.primaryDark} 100%)`}
              subtitle={`${completionRate}% completion rate`} />
          </Grid>
          <Grid item xs={12} sm={6} md={4} lg={2.4}>
            <KPICard label="Queue Entries" value={queue.summary.totalEntries} icon={<QueueIcon />}
              color={COLORS.purple} gradient={`linear-gradient(135deg, ${COLORS.purple} 0%, ${COLORS.purpleDark} 100%)`}
              subtitle={`${serveRate}% serve rate`} />
          </Grid>
          <Grid item xs={12} sm={6} md={4} lg={2.4}>
            <KPICard label="Registered Users" value={users.total} icon={<PeopleIcon />}
              color={COLORS.cyan} gradient={`linear-gradient(135deg, ${COLORS.cyan} 0%, ${COLORS.cyanDark} 100%)`}
              subtitle="Active portal accounts" />
          </Grid>
          <Grid item xs={12} sm={6} md={4} lg={2.4}>
            <KPICard label="Medical Records" value={mr.total} icon={<MedicalInformationIcon />}
              color={COLORS.green} gradient={`linear-gradient(135deg, ${COLORS.green} 0%, ${COLORS.greenDark} 100%)`}
              subtitle="Consultation entries" />
          </Grid>
          <Grid item xs={12} sm={6} md={4} lg={2.4}>
            <KPICard label="Vitals Captured" value={vitals.total} icon={<MonitorHeartIcon />}
              color={COLORS.red} gradient={`linear-gradient(135deg, ${COLORS.red} 0%, ${COLORS.redDark} 100%)`}
              subtitle={`${vitals.alerts.highBP + vitals.alerts.tachycardia + vitals.alerts.lowSpO2} alerts`} />
          </Grid>
        </Grid>

        {/* ─── TABBED REPORT SECTIONS ───────────────────── */}
        <SectionCard sx={{ p: 0, overflow: 'hidden' }}>
          <Box sx={{ borderBottom: '1px solid #e2e8f0', px: 3, pt: 2 }}>
            <Tabs value={tab} onChange={(_e, v) => setTab(v)} variant="scrollable" scrollButtons="auto"
              TabIndicatorProps={{ sx: { height: 3, borderRadius: '3px 3px 0 0', background: `linear-gradient(90deg, ${COLORS.primary}, ${COLORS.purple})` } }}
              sx={{ '& .MuiTab-root': { textTransform: 'none', fontWeight: 700, fontSize: '0.95rem', color: COLORS.slate[400], minHeight: 56,
                '&.Mui-selected': { color: COLORS.slate[800] } } }}
            >
              <Tab icon={<EventIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Appointments" />
              <Tab icon={<QueueIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Queueing" />
              <Tab icon={<PeopleIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Users" />
              <Tab icon={<MedicalInformationIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Medical Records" />
              <Tab icon={<MonitorHeartIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Vitals" />
            </Tabs>
          </Box>

          {/* ═══════════ TAB 0: APPOINTMENTS ═══════════ */}
          <TabPanel value={tab} index={0}>
            <Box sx={{ px: 3, pb: 3 }}>
              {/* 1. Core KPIs - Performance Derived */}
              <Grid container spacing={2} sx={{ mb: 4 }}>
                {[
                  { label: 'Completion Rate', value: `${appt.total > 0 ? Math.round((appt.summary.completed/appt.total)*100) : 0}%`, sub: 'Target: >85%', color: COLORS.green },
                  { label: 'Approval Rate', value: `${(appt.summary.approved + appt.summary.pending) > 0 ? Math.round((appt.summary.approved/(appt.summary.approved + appt.summary.pending))*100) : 0}%`, sub: 'Requests vs Approved', color: COLORS.primary },
                  { label: 'No-Show Rate', value: `${appt.summary.approved > 0 ? Math.round((appt.summary.no_show/appt.summary.approved)*100) : 0}%`, sub: 'Approved missed visits', color: COLORS.red },
                  { label: 'Expiry Rate', value: `${appt.total > 0 ? Math.round((appt.summary.expired/appt.total)*100) : 0}%`, sub: 'Unprocessed visits', color: COLORS.amber },
                  { label: 'Avg Clinic Time', value: `${appt.avgProcessingMin}m`, sub: 'Check-in to Finished', color: COLORS.purple }
                ].map((kpi, i) => (
                  <Grid item xs={6} md={2.4} key={i}>
                    <Box sx={{ p: 2, borderRadius: '16px', bgcolor: `${kpi.color}08`, border: `1px solid ${kpi.color}15`, textAlign: 'center' }}>
                      <Typography variant="h5" sx={{ fontWeight: 900, color: kpi.color }}>{kpi.value}</Typography>
                      <Typography variant="caption" sx={{ fontWeight: 800, color: COLORS.slate[700], display: 'block' }}>{kpi.label}</Typography>
                      <Typography variant="caption" sx={{ color: COLORS.slate[400] }}>{kpi.sub}</Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>

              {/* High Expiry Warning */}
              {appt.total > 0 && (appt.summary.expired / appt.total) > 0.15 && (
                <Box sx={{ mb: 3, p: 2, borderRadius: '12px', bgcolor: '#fff7ed', border: '1px solid #ffedd5', display: 'flex', alignItems: 'center', gap: 2 }}>
                  <WarningAmberIcon sx={{ color: COLORS.amber, fontSize: 20 }} />
                  <Typography variant="body2" sx={{ fontWeight: 700, color: '#9a3412' }}>
                    ⚠ High Expiry Rate Detected – Indicates a significant number of unprocessed or unclosed appointments.
                  </Typography>
                </Box>
              )}

              <Grid container spacing={3}>
                {/* Lifecycle Funnel */}
                <Grid item xs={12}>
                  <SectionCard sx={{ bgcolor: COLORS.slate[50], border: 'none' }}>
                    <SectionTitle icon={<TrendingUpIcon />} title="Appointment Lifecycle Funnel" subtitle="Transition volume from request to completion" color={COLORS.primary} />
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 4, py: 2, flexWrap: { xs: 'wrap', md: 'nowrap' }, gap: 2 }}>
                      {[
                        { label: 'Pending', count: appt.summary.pending, color: COLORS.amber },
                        { label: 'Approved', count: appt.summary.approved, color: COLORS.primary },
                        { label: 'In-Progress', count: appt.summary.in_progress, color: COLORS.cyan },
                        { label: 'Completed', count: appt.summary.completed, color: COLORS.green }
                      ].map((step, i, arr) => (
                        <React.Fragment key={i}>
                          <Box sx={{ textAlign: 'center', flex: 1, minWidth: 80 }}>
                            <Box sx={{ width: 64, height: 64, borderRadius: '50%', bgcolor: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 1, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', border: `2px solid ${step.color}` }}>
                              <Typography variant="h6" sx={{ fontWeight: 900, color: step.color }}>{step.count}</Typography>
                            </Box>
                            <Typography variant="caption" sx={{ fontWeight: 800, color: COLORS.slate[600] }}>{step.label}</Typography>
                          </Box>
                          {i < arr.length - 1 && (
                            <Box sx={{ width: { xs: 20, md: 40 }, height: 2, bgcolor: COLORS.slate[200], position: 'relative', display: { xs: 'none', md: 'block' } }}>
                              <Box sx={{ position: 'absolute', top: -3, right: -2, width: 8, height: 8, borderTop: '2px solid', borderRight: '2px solid', transform: 'rotate(45deg)', color: COLORS.slate[300] }} />
                            </Box>
                          )}
                        </React.Fragment>
                      ))}
                      <Divider orientation="vertical" flexItem sx={{ mx: 4, height: 60, display: { xs: 'none', md: 'block' } }} />
                      <Box sx={{ textAlign: 'center', minWidth: 80 }}>
                        <Box sx={{ width: 64, height: 64, borderRadius: '50%', bgcolor: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 1, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', border: `2px dashed ${COLORS.red}` }}>
                          <Typography variant="h6" sx={{ fontWeight: 900, color: COLORS.red }}>{appt.summary.lost}</Typography>
                        </Box>
                        <Typography variant="caption" sx={{ fontWeight: 800, color: COLORS.red }}>Lost / Failed</Typography>
                      </Box>
                    </Box>
                  </SectionCard>
                </Grid>
              {/* Monthly Trend - Terminal vs Success */}
              <Grid item xs={12} lg={8}>
                <SectionCard>
                  <SectionTitle icon={<TrendingUpIcon />} title="Appointment Performance Trend" subtitle="Success vs Lost outcomes (12 Months)" color={COLORS.primary} />
                  <Box sx={{ height: 340 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={appt.monthlyTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="gTotal" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.15} />
                            <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="gCompleted" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={COLORS.green} stopOpacity={0.25} />
                            <stop offset="95%" stopColor={COLORS.green} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: COLORS.slate[400], fontSize: 11 }} dy={10} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: COLORS.slate[400], fontSize: 11 }} />
                        <RTooltip content={<ChartTooltip />} cursor={{ stroke: '#cbd5e1', strokeDasharray: '4 4' }} />
                        <Legend verticalAlign="top" height={36} />
                        <Area type="monotone" dataKey="total" stroke={COLORS.primary} strokeWidth={2} fill="url(#gTotal)" name="Total Requests" />
                        <Area type="monotone" dataKey="completed" stroke={COLORS.green} strokeWidth={3} fill="url(#gCompleted)" name="Completed Visits" />
                        <Area type="monotone" dataKey="lost" stroke={COLORS.red} strokeWidth={2} fill="none" strokeDasharray="4 4" name="Lost (Canc/No-Show/Exp)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </Box>
                </SectionCard>
              </Grid>

              {/* Terminal Breakdown */}
              <Grid item xs={12} lg={4}>
                <SectionCard sx={{ height: '100%' }}>
                  <SectionTitle icon={<AssessmentIcon />} title="Outcome Analysis" color={COLORS.purple} />
                  <Box sx={{ height: 260, position: 'relative' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie 
                          data={[
                            { name: 'Completed', value: appt.summary.completed },
                            { name: 'Active', value: appt.summary.active },
                            { name: 'Lost', value: appt.summary.lost }
                          ]} 
                          cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={5} dataKey="value"
                        >
                          <Cell fill={COLORS.green} strokeWidth={0} />
                          <Cell fill={COLORS.amber} strokeWidth={0} />
                          <Cell fill={COLORS.red} strokeWidth={0} />
                        </Pie>
                        <RTooltip content={<ChartTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
                      <Typography variant="h5" sx={{ fontWeight: 900, color: COLORS.slate[800] }}>
                        {appt.total > 0 ? Math.round((appt.summary.completed/appt.total)*100) : 0}%
                      </Typography>
                      <Typography variant="caption" sx={{ color: COLORS.slate[400], fontWeight: 700 }}>Success</Typography>
                    </Box>
                  </Box>
                  <Box sx={{ mt: 1 }}>
                    <Typography variant="overline" sx={{ fontWeight: 800, color: COLORS.slate[400] }}>Status Groups</Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 1 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}><Typography variant="caption" sx={{ fontWeight: 700 }}>Active Tier</Typography><Typography variant="caption" sx={{ fontWeight: 800, color: COLORS.amber }}>{appt.summary.active}</Typography></Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}><Typography variant="caption" sx={{ fontWeight: 700 }}>Completed Tier</Typography><Typography variant="caption" sx={{ fontWeight: 800, color: COLORS.green }}>{appt.summary.completed}</Typography></Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}><Typography variant="caption" sx={{ fontWeight: 700 }}>Lost Tier</Typography><Typography variant="caption" sx={{ fontWeight: 800, color: COLORS.red }}>{appt.summary.lost}</Typography></Box>
                    </Box>
                  </Box>
                </SectionCard>
              </Grid>

              {/* Daily 30-Day Activity */}
              <Grid item xs={12} lg={8}>
                <SectionCard>
                  <SectionTitle icon={<AssessmentIcon />} title="Daily Operational Volume" subtitle="Last 30 days of clinic activity" color={COLORS.cyan} />
                  <Box sx={{ height: 280 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={appt.dailyTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: COLORS.slate[400], fontSize: 10 }} interval={4} dy={10} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: COLORS.slate[400], fontSize: 11 }} />
                        <RTooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(59,130,246,0.04)' }} />
                        <Legend verticalAlign="top" height={36} />
                        <Bar dataKey="total" fill={COLORS.primary} radius={[4, 4, 0, 0]} barSize={12} name="Total Visits" />
                        <Bar dataKey="completed" fill={COLORS.green} radius={[4, 4, 0, 0]} barSize={12} name="Successfully Completed" />
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                </SectionCard>
              </Grid>

              {/* Top Doctor Performance - Detailed Analytics */}
              <Grid item xs={12} lg={4}>
                <SectionCard sx={{ height: '100%' }}>
                  <SectionTitle icon={<LocalHospitalIcon />} title="Doctor Performance" subtitle="By completion efficiency" color={COLORS.green} />
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                    {appt.topDoctors.length === 0 && <Typography variant="body2" sx={{ color: COLORS.slate[400] }}>No clinical data for this period</Typography>}
                    {appt.topDoctors.map((doc, i) => (
                      <Box key={i} sx={{ p: 1.5, borderRadius: '12px', bgcolor: COLORS.slate[50], border: '1px solid #e2e8f0' }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 800, color: COLORS.slate[800] }}>Dr. {doc.name}</Typography>
                            <Typography variant="caption" sx={{ color: COLORS.primary, fontWeight: 700 }}>{doc.specialization || 'Clinical'}</Typography>
                          </Box>
                          <Box sx={{ textAlign: 'right' }}>
                            <Typography variant="h6" sx={{ fontWeight: 900, color: COLORS.slate[800], lineHeight: 1 }}>{doc.completion_rate}%</Typography>
                            <Typography variant="caption" sx={{ color: COLORS.slate[400], fontWeight: 600 }}>Effectiveness</Typography>
                          </Box>
                        </Box>
                        
                        <Grid container spacing={1} sx={{ mb: 1.5 }}>
                          <Grid item xs={4}><Typography variant="caption" sx={{ display: 'block', color: COLORS.slate[400] }}>Total</Typography><Typography variant="body2" sx={{ fontWeight: 800 }}>{doc.total}</Typography></Grid>
                          <Grid item xs={4}><Typography variant="caption" sx={{ display: 'block', color: COLORS.slate[400] }}>Done</Typography><Typography variant="body2" sx={{ fontWeight: 800, color: COLORS.green }}>{doc.completed}</Typography></Grid>
                          <Grid item xs={4}><Typography variant="caption" sx={{ display: 'block', color: COLORS.slate[400] }}>Lost</Typography><Typography variant="body2" sx={{ fontWeight: 800, color: COLORS.red }}>{doc.no_show + doc.cancelled}</Typography></Grid>
                        </Grid>

                        <LinearProgress variant="determinate" value={doc.completion_rate}
                          sx={{ height: 6, borderRadius: 3, bgcolor: 'rgba(0,0,0,0.05)',
                            '& .MuiLinearProgress-bar': { borderRadius: 3, bgcolor: doc.completion_rate > 70 ? COLORS.green : doc.completion_rate > 40 ? COLORS.amber : COLORS.red }
                          }} />
                      </Box>
                    ))}
                  </Box>
                </SectionCard>
              </Grid>
            </Grid>
          </Box>
        </TabPanel>

          {/* ═══════════ TAB 1: QUEUEING ═══════════ */}
          <TabPanel value={tab} index={1}>
            <Box sx={{ px: 3, pb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 800, color: COLORS.slate[700], mb: 2.5 }}>
                {range === 'today' ? 'Operational Real-Time Flow' : 'Queue Performance & Outcomes'}
              </Typography>

              <Grid container spacing={3}>
                {range === 'today' ? (
                  <>
                    <Grid item xs={6} sm={4} md={2}>
                      <MiniStatCard label="Waiting" value={queue.summary.waiting} icon={<HourglassEmptyIcon fontSize="small" />} color={COLORS.amber} />
                    </Grid>
                    <Grid item xs={6} sm={4} md={2}>
                      <MiniStatCard label="Arrived" value={queue.summary.arrived} icon={<LocationOnIcon fontSize="small" />} color={COLORS.purple} />
                    </Grid>
                    <Grid item xs={6} sm={4} md={2}>
                      <MiniStatCard label="Serving" value={queue.summary.serving} icon={<RecordVoiceOverIcon fontSize="small" />} color={COLORS.cyan} />
                    </Grid>
                    <Grid item xs={6} sm={4} md={2}>
                      <MiniStatCard label="Served" value={queue.summary.served} icon={<CheckCircleIcon fontSize="small" />} color={COLORS.green} />
                    </Grid>
                    <Grid item xs={6} sm={4} md={2}>
                      <MiniStatCard label="Skipped" value={queue.summary.skipped} icon={<FastForwardIcon fontSize="small" />} color={COLORS.red} />
                    </Grid>
                    <Grid item xs={6} sm={4} md={2}>
                      <MiniStatCard label="Cancelled" value={queue.summary.cancelled} icon={<CancelIcon fontSize="small" />} color={COLORS.slate[400]} />
                    </Grid>
                  </>
                ) : (
                  <>
                    {/* Outcome Group */}
                    <Grid item xs={12}><Typography variant="overline" sx={{ fontWeight: 800, color: COLORS.slate[400] }}>Volume & Outcomes</Typography></Grid>
                    <Grid item xs={6} sm={4} md={4}>
                      <MiniStatCard label="Served" value={queue.summary.served} icon={<CheckCircleIcon fontSize="small" />} color={COLORS.green} />
                    </Grid>
                    <Grid item xs={6} sm={4} md={4}>
                      <MiniStatCard label="Skipped" value={queue.summary.skipped} icon={<FastForwardIcon fontSize="small" />} color={COLORS.red} />
                    </Grid>
                    <Grid item xs={6} sm={4} md={4}>
                      <MiniStatCard label="Cancelled" value={queue.summary.cancelled} icon={<CancelIcon fontSize="small" />} color={COLORS.slate[400]} />
                    </Grid>
                    
                    {/* Performance Group */}
                    <Grid item xs={12}><Typography variant="overline" sx={{ fontWeight: 800, color: COLORS.slate[400], mt: 2 }}>Efficiency Metrics</Typography></Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <MiniStatCard label="Service Rate" value={`${queue.summary.totalEntries > 0 ? Math.round((queue.summary.served/queue.summary.totalEntries)*100) : 0}%`} icon={<AssessmentIcon fontSize="small" />} color={COLORS.purple} />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <MiniStatCard label="Avg Wait Time" value={`${queue.summary.avgWaitMin}m`} icon={<AccessTimeIcon fontSize="small" />} color={COLORS.amber} />
                    </Grid>
                  </>
                )}

                {/* Queue Daily Trend */}
                <Grid item xs={12} lg={8} sx={{ mt: 2 }}>
                  <SectionCard>
                    <SectionTitle icon={<TrendingUpIcon />} title="Queue Throughput" subtitle="Daily joined vs served patterns" color={COLORS.purple} />
                    <Box sx={{ height: 320 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={queue.dailyTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                          <defs>
                            <linearGradient id="gJoined" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={COLORS.purple} stopOpacity={0.2} />
                              <stop offset="95%" stopColor={COLORS.purple} stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="gServed" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={COLORS.green} stopOpacity={0.2} />
                              <stop offset="95%" stopColor={COLORS.green} stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: COLORS.slate[400], fontSize: 10 }} interval={4} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: COLORS.slate[400], fontSize: 11 }} />
                          <RTooltip content={<ChartTooltip />} cursor={{ stroke: '#cbd5e1', strokeDasharray: '4 4' }} />
                          <Legend verticalAlign="top" height={36}/>
                          <Area type="monotone" dataKey="joined" stroke={COLORS.purple} strokeWidth={2.5} fill="url(#gJoined)" name="Joined" />
                          <Area type="monotone" dataKey="served" stroke={COLORS.green} strokeWidth={2.5} fill="url(#gServed)" name="Served" />
                          <Area type="monotone" dataKey="skipped" stroke={COLORS.red} strokeWidth={1.5} fill="none" strokeDasharray="4 4" name="Skipped" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </Box>
                  </SectionCard>
                </Grid>

                {/* Peak Hours */}
                <Grid item xs={12} lg={4} sx={{ mt: 2 }}>
                  <SectionCard sx={{ height: '100%' }}>
                    <SectionTitle icon={<AccessTimeIcon />} title="Peak Check-in Hours" subtitle="Patient arrival distribution" color={COLORS.amber} />
                    <Box sx={{ height: 320 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={queue.peakHours.map(h => ({ ...h, label: `${h.hour}:00` }))} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: COLORS.slate[400], fontSize: 10 }} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: COLORS.slate[400], fontSize: 11 }} />
                          <RTooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(245,158,11,0.06)' }} />
                          <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={20} name="Check-ins">
                            {queue.peakHours.map((_, i) => (
                              <Cell key={i} fill={i === queue.peakHours.reduce((maxI, h, hi, arr) => h.count > arr[maxI].count ? hi : maxI, 0) ? COLORS.amber : `${COLORS.amber}60`} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  </SectionCard>
                </Grid>
              </Grid>
            </Box>
          </TabPanel>

          {/* ═══════════ TAB 2: USERS ═══════════ */}
          <TabPanel value={tab} index={2}>
            <Box sx={{ px: 3, pb: 3 }}>
              <Grid container spacing={3}>
                {/* 1. Role Distribution - PRIMARY */}
                <Grid item xs={12} md={4}>
                  <SectionCard sx={{ height: '100%' }}>
                    <SectionTitle icon={<PeopleIcon />} title="User Distribution" subtitle="Active account roles in selected period" color={COLORS.cyan} />
                    <Box sx={{ height: 260, position: 'relative' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={users.byRole.map(r => ({ ...r, name: r.role }))} cx="50%" cy="50%"
                            innerRadius={60} outerRadius={100} paddingAngle={4} dataKey="count">
                            {users.byRole.map((_, i) => (
                              <Cell key={i} fill={PIE_PALETTE[i % PIE_PALETTE.length]} strokeWidth={0} />
                            ))}
                          </Pie>
                          <RTooltip content={<ChartTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                      <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
                        <Typography variant="h4" sx={{ fontWeight: 900, color: COLORS.slate[800] }}>{users.total}</Typography>
                        <Typography variant="caption" sx={{ color: COLORS.slate[400], fontWeight: 700, textTransform: 'uppercase' }}>Filtered Total</Typography>
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2, justifyContent: 'center' }}>
                      {users.byRole.map((r, i) => (
                        <Chip key={i} size="small" label={`${r.role}: ${r.count}`}
                          sx={{ fontWeight: 800, fontSize: '0.75rem', bgcolor: `${PIE_PALETTE[i % PIE_PALETTE.length]}12`, color: PIE_PALETTE[i % PIE_PALETTE.length], border: `1px solid ${PIE_PALETTE[i % PIE_PALETTE.length]}20` }}
                        />
                      ))}
                    </Box>
                  </SectionCard>
                </Grid>

                {/* 2. Registration Trend - HISTORICAL */}
                <Grid item xs={12} md={8}>
                  <SectionCard sx={{ height: '100%' }}>
                    <SectionTitle icon={<TrendingUpIcon />} title="Registration Velocity" subtitle="New accounts created over last 12 months" color={COLORS.primary} />
                    <Box sx={{ height: 340 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={users.monthlyTrend} margin={{ top: 20, right: 30, left: 10, bottom: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: COLORS.slate[400], fontSize: 11 }} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: COLORS.slate[400], fontSize: 11 }} />
                          <RTooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(59,130,246,0.04)' }} />
                          <Legend wrapperStyle={{ paddingTop: 20 }} />
                          <Bar dataKey="patients" fill={COLORS.primary} radius={[4, 4, 0, 0]} name="New Patients" barSize={20} />
                          <Bar dataKey="doctors" fill={COLORS.green} radius={[4, 4, 0, 0]} name="New Doctors" barSize={20} />
                          <Bar dataKey="staff" fill={COLORS.purple} radius={[4, 4, 0, 0]} name="New Staff" barSize={20} />
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  </SectionCard>
                </Grid>

                {/* 3. Patient Demographics - FILTERED */}
                <Grid item xs={12} md={6}>
                  <SectionCard>
                    <SectionTitle icon={<PersonIcon />} title="Patient Demographics" subtitle={`Gender distribution for ${rangeLabel}`} color={COLORS.pink} />
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mt: 2, pb: 2 }}>
                      {users.genderDistribution.length === 0 && <Typography variant="body2" sx={{ color: COLORS.slate[400], textAlign: 'center' }}>No patient data in this period</Typography>}
                      {users.genderDistribution.map((g, i) => {
                        const total = users.genderDistribution.reduce((s, x) => s + x.count, 0);
                        const pct = total > 0 ? Math.round((g.count / total) * 100) : 0;
                        const gColor = g.gender === 'Male' ? COLORS.primary : g.gender === 'Female' ? COLORS.pink : COLORS.slate[400];
                        return (
                          <Box key={i}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: gColor }} />
                                <Typography variant="body2" sx={{ fontWeight: 800, color: COLORS.slate[700] }}>{g.gender}</Typography>
                              </Box>
                              <Typography variant="body2" sx={{ fontWeight: 900, color: gColor }}>{g.count} users ({pct}%)</Typography>
                            </Box>
                            <LinearProgress variant="determinate" value={pct}
                              sx={{ height: 10, borderRadius: 5, bgcolor: COLORS.slate[100],
                                '& .MuiLinearProgress-bar': { borderRadius: 5, bgcolor: gColor }
                              }} />
                          </Box>
                        );
                      })}
                    </Box>
                  </SectionCard>
                </Grid>
              </Grid>
            </Box>
          </TabPanel>

          {/* ═══════════ TAB 3: MEDICAL RECORDS ═══════════ */}
          <TabPanel value={tab} index={3}>
            <Box sx={{ px: 3, pb: 3 }}>
              <Grid container spacing={3}>
                {/* Records Monthly Trend */}
                <Grid item xs={12} lg={8}>
                  <SectionCard>
                    <SectionTitle icon={<TrendingUpIcon />} title="Medical Records Created" subtitle="Monthly volume over last 12 months" color={COLORS.green} />
                    <Box sx={{ height: 320 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={mr.monthlyTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                          <defs>
                            <linearGradient id="gRecords" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={COLORS.green} stopOpacity={0.3} />
                              <stop offset="95%" stopColor={COLORS.green} stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: COLORS.slate[400], fontSize: 11 }} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: COLORS.slate[400], fontSize: 11 }} />
                          <RTooltip content={<ChartTooltip />} cursor={{ stroke: '#cbd5e1', strokeDasharray: '4 4' }} />
                          <Area type="monotone" dataKey="total" stroke={COLORS.green} strokeWidth={3} fill="url(#gRecords)" name="Records" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </Box>
                  </SectionCard>
                </Grid>

                {/* Top Diagnoses */}
                <Grid item xs={12} lg={4}>
                  <SectionCard sx={{ height: '100%' }}>
                    <SectionTitle icon={<MedicalInformationIcon />} title="Top Diagnoses" color={COLORS.indigo} />
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {mr.topDiagnoses.length === 0 && <Typography variant="body2" sx={{ color: COLORS.slate[400] }}>No diagnosis data</Typography>}
                      {mr.topDiagnoses.map((d, i) => {
                        const maxCount = mr.topDiagnoses[0]?.count || 1;
                        const pct = Math.round((d.count / maxCount) * 100);
                        return (
                          <Box key={i}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                              <Typography variant="body2" sx={{ fontWeight: 600, color: COLORS.slate[600], fontSize: '0.8rem', maxWidth: '70%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {d.name}
                              </Typography>
                              <Typography variant="body2" sx={{ fontWeight: 800, color: PIE_PALETTE[i % PIE_PALETTE.length] }}>{d.count}</Typography>
                            </Box>
                            <LinearProgress variant="determinate" value={pct}
                              sx={{ height: 6, borderRadius: 3, bgcolor: COLORS.slate[100],
                                '& .MuiLinearProgress-bar': { borderRadius: 3, bgcolor: PIE_PALETTE[i % PIE_PALETTE.length] }
                              }} />
                          </Box>
                        );
                      })}
                    </Box>
                  </SectionCard>
                </Grid>

                {/* Records per Doctor */}
                <Grid item xs={12} lg={4}>
                  <SectionCard sx={{ height: '100%' }}>
                    <SectionTitle icon={<LocalHospitalIcon />} title="Records per Doctor" color={COLORS.cyan} />
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {mr.recordsPerDoctor.length === 0 && <Typography variant="body2" sx={{ color: COLORS.slate[400] }}>No data</Typography>}
                      {mr.recordsPerDoctor.map((d, i) => {
                        const maxCount = mr.recordsPerDoctor[0]?.count || 1;
                        const pct = Math.round((d.count / maxCount) * 100);
                        return (
                          <Box key={i}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                              <Typography variant="body2" sx={{ fontWeight: 600, color: COLORS.slate[600] }}>
                                Dr. {d.name}
                              </Typography>
                              <Typography variant="body2" sx={{ fontWeight: 800, color: COLORS.cyan }}>{d.count}</Typography>
                            </Box>
                            <LinearProgress variant="determinate" value={pct}
                              sx={{ height: 6, borderRadius: 3, bgcolor: COLORS.slate[100],
                                '& .MuiLinearProgress-bar': { borderRadius: 3, bgcolor: COLORS.cyan }
                              }} />
                          </Box>
                        );
                      })}
                    </Box>
                  </SectionCard>
                </Grid>

              </Grid>
            </Box>
          </TabPanel>

          {/* ═══════════ TAB 4: VITALS ═══════════ */}
          <TabPanel value={tab} index={4}>
            <Box sx={{ px: 3, pb: 3 }}>
              <Grid container spacing={3}>
                <Grid item xs={6} sm={4} md={3} xl={3}>
                  <MiniStatCard label="Avg Blood Pressure" value={`${vitals.averages.systolic || '-'}/${vitals.averages.diastolic || '-'}`} icon={<BloodtypeIcon fontSize="small" />} color={COLORS.red} />
                </Grid>
                <Grid item xs={6} sm={4} md={3} xl={3}>
                  <MiniStatCard label="Avg Heart Rate" value={`${vitals.averages.heartRate || '-'}`} icon={<FavoriteIcon fontSize="small" />} color={COLORS.purple} />
                </Grid>
                <Grid item xs={6} sm={4} md={3} xl={3}>
                  <MiniStatCard label="Avg Resp Rate" value={`${vitals.averages.respRate || '-'}`} icon={<AirIcon fontSize="small" />} color={COLORS.cyan} />
                </Grid>
                <Grid item xs={6} sm={4} md={3} xl={3}>
                  <MiniStatCard label="Avg Temp (°C)" value={`${vitals.averages.temperature || '-'}`} icon={<ThermostatIcon fontSize="small" />} color={COLORS.amber} />
                </Grid>
                <Grid item xs={6} sm={4} md={3} xl={3}>
                  <MiniStatCard label="Avg SpO2 %" value={`${vitals.averages.spo2 || '-'}`} icon={<MonitorHeartIcon fontSize="small" />} color={COLORS.green} />
                </Grid>
                <Grid item xs={6} sm={4} md={3} xl={3}>
                  <MiniStatCard label="Avg Weight (kg)" value={`${vitals.averages.weight || '-'}`} icon={<PersonIcon fontSize="small" />} color={COLORS.indigo} />
                </Grid>
                <Grid item xs={6} sm={4} md={3} xl={3}>
                  <MiniStatCard label="Avg Height (cm)" value={`${vitals.averages.height || '-'}`} icon={<PersonIcon fontSize="small" />} color={COLORS.cyanDark} />
                </Grid>
                <Grid item xs={6} sm={4} md={3} xl={3}>
                  <MiniStatCard label="Avg BMI" value={`${vitals.averages.bmi || '-'}`} icon={<AssignmentIcon fontSize="small" />} color={COLORS.purpleDark} />
                </Grid>

                {/* Vitals Trend */}
                <Grid item xs={12} lg={8}>
                  <SectionCard>
                    <SectionTitle icon={<TrendingUpIcon />} title="Vitals Volume Trend" subtitle="Monthly readings captured" color={COLORS.red} />
                    <Box sx={{ height: 320 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={vitals.monthlyTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                          <defs>
                            <linearGradient id="gVitals" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={COLORS.red} stopOpacity={0.25} />
                              <stop offset="95%" stopColor={COLORS.red} stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: COLORS.slate[400], fontSize: 11 }} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: COLORS.slate[400], fontSize: 11 }} />
                          <RTooltip content={<ChartTooltip />} cursor={{ stroke: '#cbd5e1', strokeDasharray: '4 4' }} />
                          <Area type="monotone" dataKey="total" stroke={COLORS.red} strokeWidth={3} fill="url(#gVitals)" name="Vitals Readings" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </Box>
                  </SectionCard>
                </Grid>

                {/* Clinical Alerts */}
                <Grid item xs={12} lg={4}>
                  <SectionCard sx={{ height: '100%' }}>
                    <SectionTitle icon={<WarningAmberIcon />} title="Clinical Alerts" subtitle="Abnormal readings detected" color={COLORS.red} />
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, mt: 1 }}>
                      {[
                        { label: 'High Blood Pressure', sublabel: 'Systolic >140 or Diastolic >90', value: vitals.alerts.highBP, color: COLORS.red, icon: <BloodtypeIcon fontSize="small" /> },
                        { label: 'Tachycardia', sublabel: 'Heart Rate >100 bpm', value: vitals.alerts.tachycardia, color: COLORS.amber, icon: <FavoriteIcon fontSize="small" /> },
                        { label: 'Low SpO2', sublabel: 'Oxygen Saturation <95%', value: vitals.alerts.lowSpO2, color: COLORS.purple, icon: <MonitorHeartIcon fontSize="small" /> },
                      ].map((alert, i) => (
                        <Box key={i} sx={{
                          p: 2.5, borderRadius: '16px', bgcolor: `${alert.color}06`,
                          border: `1px solid ${alert.color}15`, display: 'flex', alignItems: 'center', gap: 2,
                          transition: 'all 0.2s', '&:hover': { bgcolor: `${alert.color}10` }
                        }}>
                          <Box sx={{ p: 1.2, borderRadius: '12px', bgcolor: `${alert.color}15`, color: alert.color, display: 'flex' }}>
                            {alert.icon}
                          </Box>
                          <Box sx={{ flex: 1 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: COLORS.slate[700], mb: 0.3 }}>{alert.label}</Typography>
                            <Typography variant="caption" sx={{ color: COLORS.slate[400] }}>{alert.sublabel}</Typography>
                          </Box>
                          <Box sx={{
                            px: 2, py: 1, borderRadius: '12px',
                            bgcolor: alert.value > 0 ? `${alert.color}15` : COLORS.slate[100],
                            color: alert.value > 0 ? alert.color : COLORS.slate[400],
                          }}>
                            <Typography variant="h6" sx={{ fontWeight: 900 }}>{alert.value}</Typography>
                          </Box>
                        </Box>
                      ))}
                    </Box>

                  </SectionCard>
                </Grid>
              </Grid>
            </Box>
          </TabPanel>
        </SectionCard>

        {/* ─── FOOTER ───────────────────────────────────── */}
        <Box sx={{ textAlign: 'center', py: 2 }}>
          <Typography variant="caption" sx={{ color: COLORS.slate[300], fontWeight: 500 }}>
            Report generated at {new Date(data.generatedAt).toLocaleString()} · GSY Pharma MediSync System
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
