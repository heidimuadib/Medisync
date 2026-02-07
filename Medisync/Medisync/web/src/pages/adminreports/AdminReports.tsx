import React from 'react';
import {
  Box,
  Typography,
  Grid,
  Paper,
  Button,
  IconButton,
  Menu,
  MenuItem,
  LinearProgress
} from '@mui/material';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import DownloadIcon from '@mui/icons-material/Download';
import FilterListIcon from '@mui/icons-material/FilterList';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import PeopleIcon from '@mui/icons-material/People';
import AssignmentIcon from '@mui/icons-material/Assignment';
import AccessTimeIcon from '@mui/icons-material/AccessTime';

// Mock Data
const monthlyData = [
  { name: 'Jan', patients: 400, revenue: 2400, consultations: 240 },
  { name: 'Feb', patients: 300, revenue: 1398, consultations: 210 },
  { name: 'Mar', patients: 200, revenue: 9800, consultations: 229 },
  { name: 'Apr', patients: 278, revenue: 3908, consultations: 200 },
  { name: 'May', patients: 189, revenue: 4800, consultations: 218 },
  { name: 'Jun', patients: 239, revenue: 3800, consultations: 250 },
  { name: 'Jul', patients: 349, revenue: 4300, consultations: 300 },
  { name: 'Aug', patients: 400, revenue: 2400, consultations: 280 },
  { name: 'Sep', patients: 300, revenue: 1398, consultations: 210 },
  { name: 'Oct', patients: 200, revenue: 9800, consultations: 229 },
  { name: 'Nov', patients: 278, revenue: 3908, consultations: 200 },
  { name: 'Dec', patients: 189, revenue: 4800, consultations: 218 },
];

const appointmentStatusData = [
  { name: 'Completed', value: 400, color: '#10b981' },
  { name: 'Scheduled', value: 300, color: '#3b82f6' },
  { name: 'Cancelled', value: 100, color: '#ef4444' },
  { name: 'No-show', value: 50, color: '#f59e0b' },
];

const topDiagnoses = [
  { name: 'Hypertension', count: 120 },
  { name: 'Diabetes Type 2', count: 98 },
  { name: 'Acute Bronchitis', count: 86 },
  { name: 'URTI', count: 75 },
  { name: 'Gastritis', count: 65 },
];

const patientSatisfaction = [
  { name: '5 Stars', value: 65 },
  { name: '4 Stars', value: 25 },
  { name: '3 Stars', value: 8 },
  { name: '2 Stars', value: 1 },
  { name: '1 Star', value: 1 },
];

const ReportCard = ({ title, value, trend, trendValue, icon, color, gradient }: any) => (
  <Paper
    sx={{
      p: 3,
      borderRadius: '24px',
      background: 'white',
      boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
      border: '1px solid #e2e8f0',
      height: '100%',
      position: 'relative',
      overflow: 'hidden',
      transition: 'all 0.3s ease',
      '&:hover': {
        transform: 'translateY(-5px)',
        boxShadow: `0 12px 30px ${color}20`,
        borderColor: color
      }
    }}
  >
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
      <Box sx={{
        p: 1.5,
        borderRadius: '16px',
        background: gradient,
        color: 'white',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: `0 8px 16px ${color}40`
      }}>
        {icon}
      </Box>
      <Box sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
        color: trend === 'up' ? '#10b981' : '#ef4444',
        bgcolor: trend === 'up' ? '#ecfdf5' : '#fef2f2',
        px: 1.5,
        py: 0.5,
        borderRadius: '20px',
        fontWeight: 600,
        fontSize: '0.875rem'
      }}>
        {trend === 'up' ? <TrendingUpIcon fontSize="small" /> : <TrendingDownIcon fontSize="small" />}
        {trendValue}
      </Box>
    </Box>
    <Typography variant="h3" sx={{ fontWeight: 800, color: '#1e293b', mb: 0.5, letterSpacing: '-1px' }}>
      {value}
    </Typography>
    <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>
      {title}
    </Typography>
    {/* Decorative background blob */}
    <Box sx={{
      position: 'absolute',
      right: -20,
      bottom: -20,
      width: 100,
      height: 100,
      borderRadius: '50%',
      background: gradient,
      opacity: 0.05,
      filter: 'blur(20px)'
    }} />
  </Paper>
);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <Box sx={{
        bgcolor: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(10px)',
        p: 2,
        borderRadius: '16px',
        boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
        border: '1px solid rgba(226, 232, 240, 0.8)'
      }}>
        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 700, color: '#1e293b' }}>{label}</Typography>
        {payload.map((entry: any, index: number) => (
          <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: entry.color }} />
            <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600 }}>
              {entry.name}: <span style={{ color: '#1e293b' }}>{entry.value}</span>
            </Typography>
          </Box>
        ))}
      </Box>
    );
  }
  return null;
};

export default function AdminReports() {
  const [timeRange, setTimeRange] = React.useState('This Year');
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);

  return (
    <Box sx={{
      p: { xs: 2, md: 4 },
      background: '#f8fafc',
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      gap: 4
    }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#1e293b', letterSpacing: '-0.02em', mb: 1 }}>
            Reports & Analytics
          </Typography>
          <Typography variant="body1" sx={{ color: '#64748b' }}>
            Track your hospital's performance and patient statistics
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            startIcon={<FilterListIcon />}
            variant="outlined"
            onClick={(e) => setAnchorEl(e.currentTarget)}
            sx={{
              borderRadius: '12px',
              textTransform: 'none',
              borderColor: '#e2e8f0',
              color: '#64748b',
              fontWeight: 600,
              bgcolor: 'white',
              '&:hover': { bgcolor: '#f1f5f9', borderColor: '#cbd5e1' }
            }}
          >
            {timeRange}
          </Button>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={() => setAnchorEl(null)}
            PaperProps={{ sx: { borderRadius: '12px', mt: 1, boxShadow: '0 10px 30px rgba(0,0,0,0.1)' } }}
          >
            {['Today', 'This Week', 'This Month', 'This Year'].map((option) => (
              <MenuItem key={option} onClick={() => { setTimeRange(option); setAnchorEl(null); }}>
                {option}
              </MenuItem>
            ))}
          </Menu>
          <Button
            startIcon={<DownloadIcon />}
            variant="contained"
            sx={{
              borderRadius: '12px',
              textTransform: 'none',
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              fontWeight: 600,
              boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
              '&:hover': { boxShadow: '0 8px 20px rgba(59, 130, 246, 0.4)' }
            }}
          >
            Export Report
          </Button>
        </Box>
      </Box>

      {/* Key Metrics Grid */}
      <Grid container spacing={3}>
        <Grid item xs={12} sm={6} lg={4}>
          <ReportCard
            title="Total Patients"
            value="1,245"
            trend="up"
            trendValue="8.2%"
            icon={<PeopleIcon />}
            color="#3b82f6"
            gradient="linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)"
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={4}>
          <ReportCard
            title="Appointments"
            value="3,890"
            trend="down"
            trendValue="2.1%"
            icon={<AssignmentIcon />}
            color="#8b5cf6"
            gradient="linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)"
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={4}>
          <ReportCard
            title="Avg. Wait Time"
            value="14m"
            trend="up"
            trendValue="5m improvement"
            icon={<AccessTimeIcon />}
            color="#f59e0b"
            gradient="linear-gradient(135deg, #f59e0b 0%, #d97706 100%)"
          />
        </Grid>
      </Grid>

      {/* Charts Section */}
      <Grid container spacing={3}>
        {/* Patient Growth Chart */}
        <Grid item xs={12} lg={8}>
          <Paper sx={{ p: 3, borderRadius: '24px', border: '1px solid #e2e8f0', height: '400px', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b' }}>Patient Visits & Revenue</Typography>
              <IconButton size="small"><MoreVertIcon /></IconButton>
            </Box>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorPatients" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '4 4' }} />
                <Legend />
                <Area type="monotone" dataKey="patients" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorPatients)" name="Patients" />
                <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" name="Revenue ($)" />
              </AreaChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Appointment Status Donut Chart */}
        <Grid item xs={12} md={6} lg={4}>
          <Paper sx={{ p: 3, borderRadius: '24px', border: '1px solid #e2e8f0', height: '400px', display: 'flex', flexDirection: 'column' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', mb: 3 }}>Appointment Status</Typography>
            <Box sx={{ flex: 1, position: 'relative' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={appointmentStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {appointmentStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
              {/* Center Text */}
              <Box sx={{
                position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -65%)', textAlign: 'center'
              }}>
                <Typography variant="h4" sx={{ fontWeight: 800, color: '#1e293b' }}>850</Typography>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>Total</Typography>
              </Box>
            </Box>
          </Paper>
        </Grid>

        {/* Top Diagnoses Bar Chart */}
        <Grid item xs={12} md={6} lg={4}>
          <Paper sx={{ p: 3, borderRadius: '24px', border: '1px solid #e2e8f0', height: '350px', display: 'flex', flexDirection: 'column' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', mb: 3 }}>Top Diagnoses</Typography>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topDiagnoses} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#e2e8f0" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" width={100} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'transparent' }} />
                <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={20}>
                  {topDiagnoses.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={['#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe', '#dbeafe'][index]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Demographics / Satisfaction */}
        <Grid item xs={12} md={6} lg={4}>
           <Paper sx={{ p: 3, borderRadius: '24px', border: '1px solid #e2e8f0', height: '350px', overflowY: 'auto' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', mb: 3 }}>Patient Satisfaction</Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {patientSatisfaction.map((item) => (
                <Box key={item.name}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: '#475569' }}>{item.name}</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: '#1e293b' }}>{item.value}%</Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={item.value}
                    sx={{
                      height: 8,
                      borderRadius: 4,
                      bgcolor: '#f1f5f9',
                      '& .MuiLinearProgress-bar': {
                        borderRadius: 4,
                        bgcolor: item.name === '5 Stars' ? '#10b981' : item.name === '4 Stars' ? '#3b82f6' : item.name === '3 Stars' ? '#f59e0b' : '#ef4444'
                      }
                    }}
                  />
                </Box>
              ))}
            </Box>
           </Paper>
        </Grid>

         {/* Recent Activity List */}
         <Grid item xs={12} md={12} lg={4}>
            <Paper sx={{ p: 3, borderRadius: '24px', border: '1px solid #e2e8f0', height: '350px', display: 'flex', flexDirection: 'column' }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', mb: 2 }}>System Alerts</Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, overflowY: 'auto', pr: 1 }}>
                 {[
                   { title: 'High Queue Volume', time: '20 mins ago', type: 'warning', desc: 'Waiting room capacity at 85%' },
                   { title: 'System Update', time: '2 hours ago', type: 'info', desc: 'Scheduled maintenance completed' },
                   { title: 'New Staff Added', time: '5 hours ago', type: 'success', desc: 'Dr. Smith registered successfully' },
                   { title: 'Payment Failure', time: 'Yesterday', type: 'error', desc: 'Transaction ID #8839 failed' },
                 ].map((alert, i) => (
                   <Box key={i} sx={{ p: 2, borderRadius: '16px', bgcolor: '#f8fafc', border: '1px solid #f1f5f9', display: 'flex', gap: 2 }}>
                      <Box sx={{
                        width: 10, height: 10, borderRadius: '50%', mt: 1,
                        bgcolor: alert.type === 'warning' ? '#f59e0b' : alert.type === 'error' ? '#ef4444' : alert.type === 'success' ? '#10b981' : '#3b82f6'
                      }} />
                      <Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1e293b' }}>{alert.title}</Typography>
                        <Typography variant="body2" sx={{ color: '#64748b', fontSize: '0.85rem', mb: 0.5 }}>{alert.desc}</Typography>
                        <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 500 }}>{alert.time}</Typography>
                      </Box>
                   </Box>
                 ))}
              </Box>
            </Paper>
         </Grid>
      </Grid>
    </Box>
  );
}
