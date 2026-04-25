import React from 'react';
import { Card, CardContent, Typography } from '@mui/material';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { formatPHP } from '../../../../services/currencyUtils';

export default function SalesByHourChart({ data }: { data: Array<{ hour: number; sales: number }> }) {
  const chartData = (data || [])
    .filter((d) => d.sales > 0)
    .map((d) => ({
      hour: d.hour,
      label: d.hour === 0 ? '12AM' : d.hour < 12 ? `${d.hour}AM` : d.hour === 12 ? '12PM' : `${d.hour - 12}PM`,
      sales: d.sales,
    }));
  if (chartData.length === 0) {
    return (
      <Card elevation={0} sx={{ borderRadius: '16px', background: 'rgba(255,255,255,0.85)', border: '1px solid rgba(0,0,0,0.06)' }}>
        <CardContent sx={{ p: 3 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1e293b', mb: 2 }}>
            Sales Today by Hour
          </Typography>
          <Typography variant="body2" color="text.secondary">No sales yet today.</Typography>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card elevation={0} sx={{ borderRadius: '16px', background: 'rgba(255,255,255,0.85)', border: '1px solid rgba(0,0,0,0.06)' }}>
      <CardContent sx={{ p: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1e293b', mb: 2 }}>
          Sales Today by Hour
        </Typography>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={chartData} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(226, 232, 240, 0.8)" vertical={false} />
            <XAxis dataKey="label" fontSize={11} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} />
            <YAxis fontSize={11} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatPHP(v)} />
            <Tooltip formatter={(v: any) => [formatPHP(v || 0), 'Sales']} contentStyle={{ borderRadius: 10, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
            <Bar dataKey="sales" fill="#3b82f6" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
