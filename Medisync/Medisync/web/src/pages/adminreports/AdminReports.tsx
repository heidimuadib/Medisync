import React from 'react';
import {
  Box, Typography, Grid, Paper, Button, Menu, MenuItem,
  LinearProgress, Tabs, Tab, Chip, IconButton, Tooltip, Divider
} from '@mui/material';
import {
  XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, Legend,
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line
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
import { useReportData } from './hooks/useReportData';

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
  SCHEDULED: COLORS.primary,
  CONFIRMED: COLORS.primary,
  PENDING: COLORS.amber,
  IN_PROGRESS: COLORS.cyan,
  CANCELLED: COLORS.red,
  REJECTED: COLORS.red,
  NO_SHOW: COLORS.pink,
  RESCHEDULED: COLORS.purple,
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

  // Compute completion rate
  const completionRate = appt.total > 0 ? Math.round(((appt.byStatus.find(s => s.status === 'COMPLETED')?.count || 0) / appt.total) * 100) : 0;
  const serveRate = queue.summary.totalEntries > 0 ? Math.round((queue.summary.served / queue.summary.totalEntries) * 100) : 0;

  return (
    <Box sx={{
      background: COLORS.slate[50], minHeight: '100vh', display: 'flex', flexDirection: 'column',
      overflowY: 'auto', overflowX: 'hidden',
      '&::-webkit-scrollbar': { display: 'none' }, scrollbarWidth: 'none', pb: 8
    }}>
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
          <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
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
              variant="contained"
              onClick={() => window.print()}
              sx={{
                borderRadius: '12px', textTransform: 'none',
                background: `linear-gradient(135deg, ${COLORS.primary} 0%, ${COLORS.primaryDark} 100%)`,
                fontWeight: 700, boxShadow: `0 4px 14px ${COLORS.primary}35`,
                '&:hover': { boxShadow: `0 8px 24px ${COLORS.primary}50` }
              }}
            >
              Export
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
              <Grid container spacing={3}>
                {/* Monthly Trend */}
                <Grid item xs={12} lg={8}>
                  <SectionCard>
                    <SectionTitle icon={<TrendingUpIcon />} title="Appointment Volume Trend" subtitle="Monthly breakdown over last 12 months" color={COLORS.primary} />
                    <Box sx={{ height: 340 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={appt.monthlyTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                          <defs>
                            <linearGradient id="gTotal" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.25} />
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
                          <Legend />
                          <Area type="monotone" dataKey="total" stroke={COLORS.primary} strokeWidth={2.5} fill="url(#gTotal)" name="Total" />
                          <Area type="monotone" dataKey="completed" stroke={COLORS.green} strokeWidth={2.5} fill="url(#gCompleted)" name="Completed" />
                          <Area type="monotone" dataKey="cancelled" stroke={COLORS.red} strokeWidth={2} fill="none" strokeDasharray="4 4" name="Cancelled" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </Box>
                  </SectionCard>
                </Grid>

                {/* Status Breakdown Donut */}
                <Grid item xs={12} lg={4}>
                  <SectionCard sx={{ height: '100%' }}>
                    <SectionTitle icon={<AssessmentIcon />} title="Status Breakdown" color={COLORS.purple} />
                    <Box sx={{ height: 240, position: 'relative' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={appt.byStatus.map(s => ({ ...s, name: s.status }))} cx="50%" cy="50%"
                            innerRadius={55} outerRadius={90} paddingAngle={3} dataKey="count">
                            {appt.byStatus.map((s, i) => (
                              <Cell key={i} fill={STATUS_COLORS[s.status] || PIE_PALETTE[i % PIE_PALETTE.length]} strokeWidth={0} />
                            ))}
                          </Pie>
                          <RTooltip content={<ChartTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                      <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
                        <Typography variant="h4" sx={{ fontWeight: 900, color: COLORS.slate[800] }}>{appt.total}</Typography>
                        <Typography variant="caption" sx={{ color: COLORS.slate[400], fontWeight: 600 }}>Total</Typography>
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2 }}>
                      {appt.byStatus.map((s, i) => (
                        <Chip key={i} size="small" label={`${s.status}: ${s.count}`}
                          sx={{ fontWeight: 700, fontSize: '0.7rem', bgcolor: `${STATUS_COLORS[s.status] || PIE_PALETTE[i]}12`, color: STATUS_COLORS[s.status] || PIE_PALETTE[i], border: `1px solid ${STATUS_COLORS[s.status] || PIE_PALETTE[i]}20` }}
                        />
                      ))}
                    </Box>
                  </SectionCard>
                </Grid>

                {/* Daily 30-Day Trend */}
                <Grid item xs={12} lg={8}>
                  <SectionCard>
                    <SectionTitle icon={<AssessmentIcon />} title="Daily Activity (Last 30 Days)" color={COLORS.cyan} />
                    <Box sx={{ height: 280 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={appt.dailyTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: COLORS.slate[400], fontSize: 10 }} interval={4} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: COLORS.slate[400], fontSize: 11 }} />
                          <RTooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(59,130,246,0.04)' }} />
                          <Legend />
                          <Bar dataKey="total" fill={COLORS.primary} radius={[4, 4, 0, 0]} barSize={12} name="Total" />
                          <Bar dataKey="completed" fill={COLORS.green} radius={[4, 4, 0, 0]} barSize={12} name="Completed" />
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  </SectionCard>
                </Grid>

                {/* Top Doctors */}
                <Grid item xs={12} lg={4}>
                  <SectionCard sx={{ height: '100%' }}>
                    <SectionTitle icon={<LocalHospitalIcon />} title="Top Doctors" subtitle="By appointment volume" color={COLORS.green} />
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {appt.topDoctors.length === 0 && <Typography variant="body2" sx={{ color: COLORS.slate[400] }}>No data available</Typography>}
                      {appt.topDoctors.map((doc, i) => {
                        const pct = appt.topDoctors[0]?.appointment_count ? Math.round((doc.appointment_count / appt.topDoctors[0].appointment_count) * 100) : 0;
                        return (
                          <Box key={i}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: COLORS.slate[700] }}>Dr. {doc.name}</Typography>
                                <Typography variant="caption" sx={{ color: COLORS.slate[400] }}>{doc.specialization || 'General'}</Typography>
                              </Box>
                              <Box sx={{ textAlign: 'right' }}>
                                <Typography variant="body2" sx={{ fontWeight: 800, color: COLORS.primary }}>{doc.appointment_count}</Typography>
                                <Typography variant="caption" sx={{ color: COLORS.green, fontWeight: 600 }}>{doc.completed_count} done</Typography>
                              </Box>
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
              </Grid>
            </Box>
          </TabPanel>

          {/* ═══════════ TAB 1: QUEUEING ═══════════ */}
          <TabPanel value={tab} index={1}>
            <Box sx={{ px: 3, pb: 3 }}>
              <Grid container spacing={3}>
                {/* Queue KPIs */}
                <Grid item xs={6} sm={4} md={2}>
                  <MiniStatCard label="Total" value={queue.summary.totalEntries} icon={<QueueIcon fontSize="small" />} color={COLORS.primary} />
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                  <MiniStatCard label="Served" value={queue.summary.served} icon={<CheckCircleIcon fontSize="small" />} color={COLORS.green} />
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                  <MiniStatCard label="Waiting" value={queue.summary.waiting} icon={<HourglassEmptyIcon fontSize="small" />} color={COLORS.amber} />
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                  <MiniStatCard label="In Progress" value={queue.summary.inProgress} icon={<AccessTimeIcon fontSize="small" />} color={COLORS.cyan} />
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                  <MiniStatCard label="Skipped" value={queue.summary.skipped} icon={<CancelIcon fontSize="small" />} color={COLORS.red} />
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                  <MiniStatCard label="Avg Wait" value={`${queue.summary.avgWaitMin}m`} icon={<AccessTimeIcon fontSize="small" />} color={COLORS.purple} />
                </Grid>

                {/* Queue Daily Trend */}
                <Grid item xs={12} lg={8}>
                  <SectionCard>
                    <SectionTitle icon={<TrendingUpIcon />} title="Queue Throughput" subtitle="Daily joined vs served (30 days)" color={COLORS.purple} />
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
                          <Legend />
                          <Area type="monotone" dataKey="joined" stroke={COLORS.purple} strokeWidth={2.5} fill="url(#gJoined)" name="Joined" />
                          <Area type="monotone" dataKey="served" stroke={COLORS.green} strokeWidth={2.5} fill="url(#gServed)" name="Served" />
                          <Area type="monotone" dataKey="skipped" stroke={COLORS.red} strokeWidth={1.5} fill="none" strokeDasharray="4 4" name="Skipped" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </Box>
                  </SectionCard>
                </Grid>

                {/* Peak Hours */}
                <Grid item xs={12} lg={4}>
                  <SectionCard sx={{ height: '100%' }}>
                    <SectionTitle icon={<AccessTimeIcon />} title="Peak Hours" subtitle="When patients check in" color={COLORS.amber} />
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
                {/* Role Distribution */}
                <Grid item xs={12} md={4}>
                  <SectionCard sx={{ height: '100%' }}>
                    <SectionTitle icon={<PeopleIcon />} title="User Breakdown" subtitle="Active account roles" color={COLORS.cyan} />
                    <Box sx={{ height: 220, position: 'relative' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={users.byRole.map(r => ({ ...r, name: r.role }))} cx="50%" cy="50%"
                            innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="count">
                            {users.byRole.map((_, i) => (
                              <Cell key={i} fill={PIE_PALETTE[i % PIE_PALETTE.length]} strokeWidth={0} />
                            ))}
                          </Pie>
                          <RTooltip content={<ChartTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                      <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
                        <Typography variant="h5" sx={{ fontWeight: 900, color: COLORS.slate[800] }}>{users.total}</Typography>
                        <Typography variant="caption" sx={{ color: COLORS.slate[400], fontWeight: 600 }}>Total</Typography>
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2, justifyContent: 'center' }}>
                      {users.byRole.map((r, i) => (
                        <Chip key={i} size="small" label={`${r.role}: ${r.count}`}
                          sx={{ fontWeight: 700, fontSize: '0.7rem', bgcolor: `${PIE_PALETTE[i]}12`, color: PIE_PALETTE[i], border: `1px solid ${PIE_PALETTE[i]}20` }}
                        />
                      ))}
                    </Box>
                  </SectionCard>
                </Grid>

                {/* Registration Trend */}
                <Grid item xs={12} md={8}>
                  <SectionCard>
                    <SectionTitle icon={<TrendingUpIcon />} title="User Registration Trend" subtitle="New accounts per month" color={COLORS.primary} />
                    <Box sx={{ height: 320 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={users.monthlyTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: COLORS.slate[400], fontSize: 11 }} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: COLORS.slate[400], fontSize: 11 }} />
                          <RTooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(59,130,246,0.04)' }} />
                          <Legend />
                          <Bar dataKey="patients" fill={COLORS.primary} radius={[4, 4, 0, 0]} stackId="a" name="Patients" />
                          <Bar dataKey="doctors" fill={COLORS.green} radius={[0, 0, 0, 0]} stackId="a" name="Doctors" />
                          <Bar dataKey="staff" fill={COLORS.purple} radius={[4, 4, 0, 0]} stackId="a" name="Staff" />
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  </SectionCard>
                </Grid>

                {/* Gender Distribution */}
                <Grid item xs={12} md={4}>
                  <SectionCard>
                    <SectionTitle icon={<PersonIcon />} title="Patient Demographics" subtitle="Gender distribution" color={COLORS.pink} />
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
                      {users.genderDistribution.map((g, i) => {
                        const total = users.genderDistribution.reduce((s, x) => s + x.count, 0);
                        const pct = total > 0 ? Math.round((g.count / total) * 100) : 0;
                        const gColor = g.gender === 'Male' ? COLORS.primary : g.gender === 'Female' ? COLORS.pink : COLORS.slate[400];
                        return (
                          <Box key={i}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                              <Typography variant="body2" sx={{ fontWeight: 700, color: COLORS.slate[600] }}>{g.gender}</Typography>
                              <Typography variant="body2" sx={{ fontWeight: 800, color: gColor }}>{g.count} ({pct}%)</Typography>
                            </Box>
                            <LinearProgress variant="determinate" value={pct}
                              sx={{ height: 8, borderRadius: 4, bgcolor: COLORS.slate[100],
                                '& .MuiLinearProgress-bar': { borderRadius: 4, bgcolor: gColor }
                              }} />
                          </Box>
                        );
                      })}
                    </Box>
                  </SectionCard>
                </Grid>

                {/* Quick Stats */}
                <Grid item xs={12} md={8}>
                  <SectionCard>
                    <SectionTitle icon={<AssessmentIcon />} title="Role Overview" color={COLORS.indigo} />
                    <Grid container spacing={2}>
                      {users.byRole.map((r, i) => {
                        const icons: Record<string, React.ReactNode> = {
                          PATIENT: <PeopleIcon fontSize="small" />,
                          DOCTOR: <LocalHospitalIcon fontSize="small" />,
                          STAFF: <AssignmentIcon fontSize="small" />,
                          ADMIN: <PersonIcon fontSize="small" />,
                          SUPERADMIN: <PersonIcon fontSize="small" />,
                        };
                        return (
                          <Grid item xs={6} sm={4} md={3} key={i}>
                            <MiniStatCard label={r.role} value={r.count} icon={icons[r.role] || <PersonIcon fontSize="small" />} color={PIE_PALETTE[i]} />
                          </Grid>
                        );
                      })}
                    </Grid>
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

                {/* Summary Card */}
                <Grid item xs={12}>
                  <SectionCard sx={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 50%, #f0f9ff 100%)', border: '1px solid #d1fae5' }}>
                    <Grid container spacing={3} alignItems="center">
                      <Grid item xs={12} md={3}>
                        <Box sx={{ textAlign: 'center' }}>
                          <Typography variant="h2" sx={{ fontWeight: 900, color: COLORS.green, letterSpacing: '-0.03em' }}>{mr.total.toLocaleString()}</Typography>
                          <Typography variant="subtitle1" sx={{ color: COLORS.slate[500], fontWeight: 600 }}>Total Records</Typography>
                        </Box>
                      </Grid>
                      <Grid item xs={12} md={9}>
                        <Typography variant="body1" sx={{ color: COLORS.slate[600], lineHeight: 1.8 }}>
                          The medical records system has captured <strong>{mr.total.toLocaleString()}</strong> clinical consultation entries across all practitioners.
                          {mr.topDiagnoses.length > 0 && <> The most frequent diagnosis is <strong>{mr.topDiagnoses[0].name}</strong> with {mr.topDiagnoses[0].count} documented cases.</>}
                        </Typography>
                      </Grid>
                    </Grid>
                  </SectionCard>
                </Grid>
              </Grid>
            </Box>
          </TabPanel>

          {/* ═══════════ TAB 4: VITALS ═══════════ */}
          <TabPanel value={tab} index={4}>
            <Box sx={{ px: 3, pb: 3 }}>
              <Grid container spacing={3}>
                {/* Vitals Averages */}
                <Grid item xs={6} sm={4} md={2}>
                  <MiniStatCard label="Avg Systolic" value={`${vitals.averages.systolic}`} icon={<BloodtypeIcon fontSize="small" />} color={COLORS.red} />
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                  <MiniStatCard label="Avg Diastolic" value={`${vitals.averages.diastolic}`} icon={<BloodtypeIcon fontSize="small" />} color={COLORS.pink} />
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                  <MiniStatCard label="Avg Heart Rate" value={`${vitals.averages.heartRate}`} icon={<FavoriteIcon fontSize="small" />} color={COLORS.purple} />
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                  <MiniStatCard label="Avg Resp Rate" value={`${vitals.averages.respRate}`} icon={<AirIcon fontSize="small" />} color={COLORS.cyan} />
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                  <MiniStatCard label="Avg Temp (°C)" value={`${vitals.averages.temperature}`} icon={<ThermostatIcon fontSize="small" />} color={COLORS.amber} />
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                  <MiniStatCard label="Avg SpO2 %" value={`${vitals.averages.spo2}`} icon={<MonitorHeartIcon fontSize="small" />} color={COLORS.green} />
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

                    <Divider sx={{ my: 3 }} />

                    {/* Total vitals summary */}
                    <Box sx={{ textAlign: 'center', p: 2, borderRadius: '16px', bgcolor: COLORS.slate[50] }}>
                      <Typography variant="h3" sx={{ fontWeight: 900, color: COLORS.red, letterSpacing: '-0.02em' }}>{vitals.total.toLocaleString()}</Typography>
                      <Typography variant="body2" sx={{ color: COLORS.slate[500], fontWeight: 600 }}>Total Vitals Recorded</Typography>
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
