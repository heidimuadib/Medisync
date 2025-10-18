import React from 'react';
import { Grid, Card, CardContent, Typography, Box } from '@mui/material';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import PeopleIcon from '@mui/icons-material/People';
import ShowChartIcon from '@mui/icons-material/ShowChart';

export default function POSDashboardCards({ stats }) {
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
          <Card sx={{ bgcolor: card.color, borderRadius: 3, boxShadow: 1 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                {card.icon}
                <Typography sx={{ ml: 1.5 }} variant="subtitle2" color="text.secondary">{card.label}</Typography>
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 800 }}>{card.value}</Typography>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}
