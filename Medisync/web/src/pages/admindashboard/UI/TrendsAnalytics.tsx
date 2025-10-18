import React from 'react';
import { Box, Typography, Paper, useTheme } from '@mui/material';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';

// Demo/mock data - API should provide this structure!
const mockAppointmentTrend = Array.from({ length: 30 }).map((_, i) => ({
  date: new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  Booked: Math.floor(Math.random()*10+7),
  Completed: Math.floor(Math.random()*10+4),
  Cancelled: Math.floor(Math.random()*3)
}));
const mockQueueTrend = Array.from({ length: 30 }).map((_, i) => ({
  date: new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  'Avg Waiting Time (min)': Math.floor(Math.random()*12+5)
}));

export default function TrendsAnalytics({
  appointmentTrend = mockAppointmentTrend,
  queueTrend = mockQueueTrend
}: {
  appointmentTrend?: any[];
  queueTrend?: any[];
}) {
  const theme = useTheme();

  return (
    <Box sx={{ mt: 4, mb: 6 }}>
      <Typography variant="h5" sx={{ fontWeight: 800, color: '#312e81', mb: 2, letterSpacing: 0.5 }}>
        Trends / Analytics
      </Typography>

      <Paper sx={{ mb: 5, p: 3, borderRadius: 3, boxShadow: 4, bgcolor: 'white' }}>
        <Typography variant="h6" sx={{ mb: 2, color: '#3b82f6', fontWeight: 700 }}>
          Appointment Trend (last 30 days)
        </Typography>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={appointmentTrend} margin={{ top: 10, right: 24, left: 4, bottom: 0 }}>
            <XAxis dataKey="date" minTickGap={2} fontSize={12} />
            <YAxis fontSize={12}/>
            <Tooltip />
            <Legend verticalAlign="top" height={32}/>
            <CartesianGrid strokeDasharray="3 3" />
            <Line type="monotone" dataKey="Booked" stroke="#3b82f6" strokeWidth={2.5} dot={false} />
            <Line type="monotone" dataKey="Completed" stroke="#10b981" strokeWidth={2.5} dot={false} />
            <Line type="monotone" dataKey="Cancelled" stroke="#ef4444" strokeWidth={2.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </Paper>

      <Paper sx={{ mb: 2, p: 3, borderRadius: 3, boxShadow: 3, bgcolor: 'white' }}>
        <Typography variant="h6" sx={{ mb: 2, color: '#f59e0b', fontWeight: 700 }}>
          Queue Trend (Avg. Waiting Time per Day)
        </Typography>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={queueTrend} margin={{ top: 10, right: 24, left: 4, bottom: 0 }}>
            <XAxis dataKey="date" minTickGap={2} fontSize={12} />
            <YAxis fontSize={12}/>
            <Tooltip />
            <CartesianGrid strokeDasharray="3 3" />
            <Bar dataKey="Avg Waiting Time (min)" fill="#f59e0b" radius={[6,6,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </Paper>
    </Box>
  );
}
