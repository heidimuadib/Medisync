import React from 'react';
import { Grid, Card, CardContent, Typography, Box } from '@mui/material';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import PeopleIcon from '@mui/icons-material/People';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import InventoryIcon from '@mui/icons-material/Inventory';

const cardStyle = {
  borderRadius: '16px',
  background: 'rgba(255, 255, 255, 0.85)',
  backdropFilter: 'blur(12px)',
  border: '1px solid rgba(255, 255, 255, 0.6)',
  boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
  transition: 'all 0.2s ease',
  '&:hover': {
    boxShadow: '0 8px 20px rgba(0,0,0,0.06)',
    background: 'rgba(255, 255, 255, 0.95)',
  },
};

export default function POSDashboardCards({ stats, isSuperadmin }: { stats: any; isSuperadmin?: boolean }) {
  const s = stats || {};
  let cards = [
    { label: "Today's Sales", value: `₱${Number(s.salesToday || 0).toLocaleString()}`, icon: <AttachMoneyIcon sx={{ color: '#16a34a', fontSize: 22 }} />, color: '#dcfce7' },
    { label: 'Transactions Today', value: String(s.transactionsToday ?? 0), icon: <ShoppingCartIcon sx={{ color: '#0ea5e9', fontSize: 22 }} />, color: '#e0f2fe' },
    { label: 'Items Sold', value: `${Number(s.itemsSoldToday ?? 0).toLocaleString()} units`, icon: <InventoryIcon sx={{ color: '#f59e0b', fontSize: 22 }} />, color: '#ffedd5' },
    { label: 'Average Sale', value: `₱${Number(s.avgSaleValue || 0).toFixed(2)}`, icon: <ShowChartIcon sx={{ color: '#8b5cf6', fontSize: 22 }} />, color: '#f3e8ff' },
    { label: "This Month Sales", value: `₱${Number(s.thisMonthSales || 0).toLocaleString()}`, icon: <CalendarMonthIcon sx={{ color: '#06b6d4', fontSize: 22 }} />, color: '#cffafe' },
    { label: 'Total Customers', value: String(s.totalCustomers ?? 0), icon: <PeopleIcon sx={{ color: '#ec4899', fontSize: 22 }} />, color: '#fce7f3' },
  ];

  if (isSuperadmin) {
    cards = cards.filter(card => card.label !== "This Month Sales" && card.label !== "Total Customers");
  }
  return (
    <Grid container spacing={2} sx={{ mb: 2 }}>
      {cards.map((card) => (
        <Grid item xs={12} sm={6} md={isSuperadmin ? 3 : 4} lg={isSuperadmin ? 3 : 2} key={card.label}>
          <Card elevation={0} sx={cardStyle}>
            <CardContent sx={{ p: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
                <Box sx={{ p: 1, borderRadius: '10px', bgcolor: card.color, display: 'flex' }}>
                  {card.icon}
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 600, color: '#64748b' }}>
                  {card.label}
                </Typography>
              </Box>
              <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b' }}>
                {card.value}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}
