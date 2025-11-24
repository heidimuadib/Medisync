import React from 'react';
import { Grid, Card, CardContent, Typography, Box } from '@mui/material';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import PeopleIcon from '@mui/icons-material/People';
import ShowChartIcon from '@mui/icons-material/ShowChart';

export default function POSDashboardCards({ stats }: { stats: any }) {
  const cards = [
    { label: "Today's Sales", value: `₱${stats.salesToday.toLocaleString()}`, icon: <AttachMoneyIcon sx={{ color: '#16a34a' }} />, color: '#dcfce7' },
    { label: "This Month's Sales", value: `₱${stats.thisMonthSales.toLocaleString()}`, icon: <CalendarMonthIcon sx={{ color: '#0ea5e9' }} />, color: '#e0f2fe' },
    { label: 'Total Transactions', value: stats.totalTransactions, icon: <ShoppingCartIcon sx={{ color: '#f59e42' }} />, color: '#ffedd5' },
    { label: 'Total Customers', value: stats.totalCustomers, icon: <PeopleIcon sx={{ color: '#a21caf' }} />, color: '#f3e8ff' },
    { label: 'Avg Sale Value', value: `₱${stats.avgSaleValue}`, icon: <ShowChartIcon sx={{ color: '#f43f5e' }} />, color: '#fee2e2' },
  ];
  return (
    <Grid container spacing={2} sx={{ mb: 1 }}>
      {cards.map((card, idx) => (
        <Grid item xs={12} sm={6} md={2.4} key={card.label}>
          <Card
            elevation={0}
            sx={{
              borderRadius: '20px',
              background: 'rgba(255, 255, 255, 0.7)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.6)',
              boxShadow: '0 4px 6px rgba(0,0,0,0.02)',
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: '0 12px 24px rgba(0,0,0,0.06)',
                background: 'rgba(255, 255, 255, 0.9)',
              }
            }}
          >
            <CardContent sx={{ p: 2.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Box sx={{
                  p: 1,
                  borderRadius: '12px',
                  bgcolor: card.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)'
                }}>
                  {card.icon}
                </Box>
                <Typography sx={{ ml: 1.5, fontWeight: 600, fontSize: '0.875rem' }} color="text.secondary">
                  {card.label}
                </Typography>
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b' }}>
                {card.value}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}
