import React, { useMemo } from 'react';
import { Box, Typography, Paper, useTheme } from '@mui/material';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';

// Helper function to format date
const formatDate = (dateString: string): string => {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return dateString;
  }
};


interface TrendsAnalyticsProps {
  appointmentTrend?: Array<{ date: string; count: number; completed?: number; cancelled?: number }>;
  appointmentsByStatus?: Record<string, number>;
  queueTrend?: Array<{ date: string; joined: number; served: number }>;
  queueStats?: {
    servedPatients: number;
    cancelled: number;
    avgWaitingTime: number;
    peakQueueDay: {
      date: string;
      count: number;
    } | null;
  };
}

export default function TrendsAnalytics({
  appointmentTrend = [],
  appointmentsByStatus = {},
  queueTrend = [],
  queueStats
}: TrendsAnalyticsProps) {
  const theme = useTheme();

  // Transform appointment trend data for the chart
  const transformedAppointmentTrend = useMemo(() => {
    if (!appointmentTrend || appointmentTrend.length === 0) {
      return [];
    }

    // Use actual daily data from backend (with completed and cancelled counts per day)
    return appointmentTrend.map(item => ({
      date: formatDate(item.date),
      Booked: item.count,
      Completed: item.completed || 0,
      Cancelled: item.cancelled || 0
    }));
  }, [appointmentTrend]);

  // Transform queue trend data for the chart
  const transformedQueueTrend = useMemo(() => {
    if (!queueTrend || queueTrend.length === 0) {
      return [];
    }

    return queueTrend.map(item => ({
      date: formatDate(item.date),
      Joined: item.joined,
      Served: item.served
    }));
  }, [queueTrend]);

  return (
    <Box sx={{ mt: 5, mb: 6 }}>
      <Typography variant="h5" sx={{ fontWeight: 800, color: '#312e81', mb: 2, letterSpacing: 0.5 }}>
        Trends / Analytics
      </Typography>

      <Paper sx={{
        mb: 5,
        p: 3,
        borderRadius: '24px',
        boxShadow: '0 4px 24px rgba(0,0,0,0.05)',
        bgcolor: 'rgba(255, 255, 255, 0.8)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 255, 255, 0.5)'
      }}>
        <Typography variant="h6" sx={{ mb: 2, color: '#3b82f6', fontWeight: 700 }}>
          Appointment Trend
        </Typography>
        {transformedAppointmentTrend.length > 0 ? (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={transformedAppointmentTrend} margin={{ top: 10, right: 24, left: 4, bottom: 0 }}>
              <XAxis dataKey="date" minTickGap={2} fontSize={12} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis fontSize={12} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.9)',
                  borderRadius: '12px',
                  border: 'none',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                }}
              />
              <Legend verticalAlign="top" height={32} iconType="circle" />
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <Line type="monotone" dataKey="Booked" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
              <Line type="monotone" dataKey="Completed" stroke="#10b981" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
              <Line type="monotone" dataKey="Cancelled" stroke="#ef4444" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <Box sx={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
            <Typography>No appointment data available for the selected filters</Typography>
          </Box>
        )}
      </Paper>

      {/* Only show Queue Activity if queueTrend has data */}
      {transformedQueueTrend.length > 0 && (
        <Paper sx={{
          mb: 2,
          p: 3,
          borderRadius: '24px',
          boxShadow: '0 4px 24px rgba(0,0,0,0.05)',
          bgcolor: 'rgba(255, 255, 255, 0.8)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.5)'
        }}>
          <Typography variant="h6" sx={{ mb: 2, color: '#f59e0b', fontWeight: 700 }}>
            Queue Activity
          </Typography>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={transformedQueueTrend} margin={{ top: 10, right: 24, left: 4, bottom: 0 }}>
              <XAxis dataKey="date" minTickGap={2} fontSize={12} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis fontSize={12} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.9)',
                  borderRadius: '12px',
                  border: 'none',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                }}
              />
              <Legend verticalAlign="top" height={32} iconType="circle" />
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <Line type="monotone" dataKey="Joined" stroke="#f59e0b" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
              <Line type="monotone" dataKey="Served" stroke="#10b981" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </Paper>
      )}
    </Box>
  );
}
