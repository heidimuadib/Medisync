import React from 'react';
import { Grid, Paper, Typography, Box } from '@mui/material';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import PeopleIcon from '@mui/icons-material/People';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import InventoryIcon from '@mui/icons-material/Inventory';
import { formatPHP } from '../../../../services/currencyUtils';

export default function POSDashboardCards({ stats, isSuperadmin }: { stats: any; isSuperadmin?: boolean }) {
  const s = stats || {};
  let cards = [
    { 
      label: "Today's Sales", 
      value: formatPHP(s.salesToday || 0), 
      icon: <AttachMoneyIcon sx={{ fontSize: 24 }} />, 
      gradient: 'linear-gradient(135deg, #22c55e 0%, #16a34a 50%, #15803d 100%)',
      shadow: 'rgba(34, 197, 94, 0.4)',
      bottomText: "Total sales collected today"
    },
    { 
      label: 'Transactions', 
      value: String(s.transactionsToday ?? 0), 
      icon: <ShoppingCartIcon sx={{ fontSize: 24 }} />, 
      gradient: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 50%, #1d4ed8 100%)',
      shadow: 'rgba(59, 130, 246, 0.4)',
      bottomText: "Number of orders completed"
    },
    { 
      label: 'Items Sold', 
      value: `${Number(s.itemsSoldToday ?? 0).toLocaleString()}`, 
      icon: <InventoryIcon sx={{ fontSize: 24 }} />, 
      gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 50%, #b45309 100%)',
      shadow: 'rgba(245, 158, 11, 0.4)',
      bottomText: "Units moved from inventory"
    },
    { 
      label: 'Avg Sale', 
      value: formatPHP(s.avgSaleValue || 0), 
      icon: <ShowChartIcon sx={{ fontSize: 24 }} />, 
      gradient: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 50%, #6d28d9 100%)',
      shadow: 'rgba(139, 92, 246, 0.4)',
      bottomText: "Average ticket size today"
    },
    { 
      label: "Month Sales", 
      value: formatPHP(s.thisMonthSales || 0), 
      icon: <CalendarMonthIcon sx={{ fontSize: 24 }} />, 
      gradient: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 50%, #0e7490 100%)',
      shadow: 'rgba(6, 182, 212, 0.4)',
      bottomText: "Cumulative monthly revenue"
    },
    { 
      label: 'Customers', 
      value: String(s.totalCustomers ?? 0), 
      icon: <PeopleIcon sx={{ fontSize: 24 }} />, 
      gradient: 'linear-gradient(135deg, #ec4899 0%, #db2777 50%, #be185d 100%)',
      shadow: 'rgba(236, 72, 153, 0.4)',
      bottomText: "All-time unique customers"
    },
  ];

  if (isSuperadmin) {
    cards = cards.filter(card => card.label !== "Month Sales" && card.label !== "Customers");
  }

  return (
    <Grid container spacing={2.5} sx={{ mb: 3 }}>
      {cards.map((card) => (
        <Grid item xs={12} sm={6} md={isSuperadmin ? 3 : 2} key={card.label}>
          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: 5,
              background: card.gradient,
              color: 'white',
              boxShadow: `0 8px 32px ${card.shadow}, 0 4px 16px ${card.shadow.replace('0.4', '0.2')}`,
              position: 'relative',
              overflow: 'hidden',
              cursor: 'pointer',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              '&::before': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.15) 0%, transparent 50%, rgba(255, 255, 255, 0.08) 100%)',
                pointerEvents: 'none',
              },
              '&:hover': {
                transform: 'translateY(-6px)',
                boxShadow: `0 15px 45px ${card.shadow.replace('0.4', '0.6')}, 0 8px 24px ${card.shadow.replace('0.4', '0.4')}`,
                '& .card-icon-container': {
                  transform: 'scale(1.1) rotate(5deg)',
                  bgcolor: 'rgba(255, 255, 255, 0.35)',
                }
              },
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 1, mb: 1.5 }}>
              <Box>
                <Typography variant="body2" sx={{ 
                  opacity: 0.9, 
                  mb: 0.2, 
                  fontWeight: 700, 
                  fontSize: '0.7rem', 
                  textTransform: 'uppercase', 
                  letterSpacing: '0.05em',
                  fontFamily: "'Outfit', 'Inter', sans-serif"
                }}>
                  {card.label}
                </Typography>
                <Typography variant="h4" sx={{ 
                  fontWeight: 900, 
                  mb: 0.2, 
                  fontSize: '1.4rem', 
                  letterSpacing: '-0.02em',
                  fontFamily: "'Outfit', 'Inter', sans-serif"
                }}>
                  {card.value}
                </Typography>
              </Box>
              <Box 
                className="card-icon-container"
                sx={{ 
                  bgcolor: 'rgba(255, 255, 255, 0.24)', 
                  borderRadius: '14px', 
                  p: 1, 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  backdropFilter: 'blur(10px)',
                  transition: 'all 0.4s ease',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                }}
              >
                {card.icon}
              </Box>
            </Box>
            <Typography variant="caption" sx={{ 
              opacity: 0.8, 
              fontSize: '0.62rem', 
              fontWeight: 500, 
              mt: 'auto', 
              display: '-webkit-box', 
              WebkitLineClamp: 1, 
              WebkitBoxOrient: 'vertical', 
              overflow: 'hidden',
              fontFamily: "'Outfit', 'Inter', sans-serif"
            }}>
              {card.bottomText}
            </Typography>
          </Paper>
        </Grid>
      ))}
    </Grid>
  );
}
