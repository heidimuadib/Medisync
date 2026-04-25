import React from 'react';
import { Box, Button, Typography, TextField, IconButton, Divider, Paper, Chip, Grid } from '@mui/material';
import { formatPHP } from '../../../src/services/currencyUtils';
import SearchIcon from '@mui/icons-material/Search';
import PersonSearchIcon from '@mui/icons-material/PersonSearch';
import DeleteIcon from '@mui/icons-material/Close';
import DiscountIcon from '@mui/icons-material/LocalOffer';
import PauseCircleIcon from '@mui/icons-material/PauseCircle';
import LogoutIcon from '@mui/icons-material/Logout';

const quickCategories = [
  { label: 'Consultations', color: 'primary' as const },
  { label: 'Lab Tests', color: 'info' as const },
  { label: 'Prescription Meds', color: 'success' as const },
  { label: 'Vitamins', color: 'warning' as const },
  { label: 'Medical Supplies', color: 'secondary' as const },
  { label: 'OTC Meds', color: 'inherit' as const },
];

export default function POSScreen() {
  // Placeholder state
  const [search, setSearch] = React.useState('');
  const [patient, setPatient] = React.useState('Juan dela Cruz');
  const [cart, setCart] = React.useState([
    { name: 'Biogesic 500mg Tablet', qty: 10, price: 7.5, stock: 140 },
    { name: 'Standard Consultation Fee', qty: 1, price: 500, stock: null },
  ]);
  const subtotal = cart.reduce((sum, item) => sum + item.qty * item.price, 0);
  const discount = 0;
  const vat = 0;
  const total = subtotal - discount + vat;

  return (
    <Box sx={{ display: 'flex', height: '100vh', bgcolor: '#f6fbfd' }}>
      {/* Left Column */}
      <Box sx={{ width: 360, p: 3, bgcolor: '#eaf6fa', borderRight: '1px solid #d0e3ef', display: 'flex', flexDirection: 'column' }}>
        <TextField
          fullWidth
          variant="outlined"
          placeholder="Search by brand, generic, SKU, or service..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          InputProps={{
            startAdornment: <SearchIcon sx={{ color: '#7bb1d1', mr: 1 }} />,
            sx: { bgcolor: '#fff', borderRadius: 2, fontSize: 18, height: 56, boxShadow: 1 },
          }}
          sx={{ mb: 3 }}
        />
        <Grid container spacing={2}>
          {quickCategories.map(cat => (
            <Grid item xs={6} key={cat.label}>
              <Button
                fullWidth
                variant="contained"
                color={cat.color}
                sx={{
                  minHeight: 64,
                  fontWeight: 700,
                  fontSize: 18,
                  borderRadius: 2,
                  bgcolor: cat.color === 'inherit' ? '#e0e7ef' : undefined,
                  color: cat.color === 'inherit' ? '#3b4a5a' : undefined,
                  boxShadow: 1,
                }}
              >
                {cat.label}
              </Button>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Center Column */}
      <Box sx={{ flex: 1, p: 3, display: 'flex', flexDirection: 'column', bgcolor: '#f6fbfd' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, color: '#1e293b', flex: 1 }}>
            Patient: {patient}
          </Typography>
          <Button startIcon={<PersonSearchIcon />} variant="outlined" sx={{ ml: 2, borderRadius: 2, fontWeight: 600 }}>
            Search Patient
          </Button>
        </Box>
        <Paper sx={{ flex: 1, p: 0, mb: 2, bgcolor: '#fff', borderRadius: 3, boxShadow: 2, overflow: 'auto' }}>
          {cart.map((item, idx) => (
            <Box key={item.name} sx={{ display: 'flex', alignItems: 'center', borderBottom: idx < cart.length - 1 ? '1px solid #e3e8ee' : 'none', p: 2 }}>
              <Box sx={{ flex: 1 }}>
                <Typography sx={{ fontWeight: 600, fontSize: 18 }}>{item.name}</Typography>
                {item.stock !== null && (
                  <Typography sx={{ fontSize: 13, color: '#7bb1d1', mt: 0.5 }}>Stock: {item.stock} available</Typography>
                )}
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 180, justifyContent: 'flex-end' }}>
                <Button variant="outlined" size="small" sx={{ minWidth: 36, height: 36, borderRadius: 2, mx: 1 }}>-</Button>
                <Typography sx={{ fontWeight: 600, fontSize: 18, mx: 1 }}>{item.qty}</Typography>
                <Button variant="outlined" size="small" sx={{ minWidth: 36, height: 36, borderRadius: 2, mx: 1 }}>+</Button>
              </Box>
              <Box sx={{ minWidth: 120, textAlign: 'right' }}>
                <Typography sx={{ fontWeight: 600, fontSize: 18 }}>{formatPHP(item.price)}</Typography>
                <Typography sx={{ fontWeight: 600, fontSize: 18, color: '#1e293b' }}>{formatPHP(item.qty * item.price)}</Typography>
              </Box>
              <IconButton sx={{ ml: 2 }} color="error">
                <DeleteIcon />
              </IconButton>
            </Box>
          ))}
        </Paper>
      </Box>

      {/* Right Column */}
      <Box sx={{ width: 400, p: 3, bgcolor: '#f4f8f6', borderLeft: '1px solid #d0e3ef', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <Box>
          <Paper sx={{ p: 3, mb: 3, bgcolor: '#eaf6fa', borderRadius: 3, boxShadow: 1 }}>
            <Typography sx={{ fontWeight: 600, fontSize: 18, mb: 1 }}>Transaction Summary</Typography>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography>Subtotal</Typography>
              <Typography>{formatPHP(subtotal)}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography>Discount</Typography>
              <Typography color="success.main">{formatPHP(discount)}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
              <Typography>VAT</Typography>
              <Typography>{formatPHP(vat)}</Typography>
            </Box>
            <Divider sx={{ my: 1 }} />
            <Typography sx={{ fontWeight: 700, fontSize: 22, color: '#0a3d62', textAlign: 'right', mb: 1 }}>
              TOTAL AMOUNT DUE: {formatPHP(total)}
            </Typography>
          </Paper>
          <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
            <Button variant="contained" color="primary" sx={{ flex: 1, fontWeight: 700, fontSize: 18, borderRadius: 2 }}>Cash</Button>
            <Button variant="contained" color="info" sx={{ flex: 1, fontWeight: 700, fontSize: 18, borderRadius: 2 }}>Card</Button>
            <Button variant="contained" color="success" sx={{ flex: 1, fontWeight: 700, fontSize: 18, borderRadius: 2 }}>GCash</Button>
            <Button variant="contained" color="secondary" sx={{ flex: 1, fontWeight: 700, fontSize: 18, borderRadius: 2 }}>HMO / Insurance</Button>
          </Box>
          <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
            <Button variant="outlined" color="success" startIcon={<DiscountIcon />} sx={{ flex: 1, fontWeight: 700, fontSize: 16, borderRadius: 2 }}>
              SC/PWD Discount
            </Button>
            <Button variant="outlined" color="warning" startIcon={<PauseCircleIcon />} sx={{ flex: 1, fontWeight: 700, fontSize: 16, borderRadius: 2 }}>
              Hold Transaction
            </Button>
          </Box>
        </Box>
        <Box>
          <Button variant="contained" color="primary" size="large" sx={{ width: '100%', fontWeight: 800, fontSize: 22, borderRadius: 3, py: 2, mb: 2, boxShadow: 2 }}>
            Complete Payment
          </Button>
          <Button variant="text" color="error" startIcon={<LogoutIcon />} sx={{ width: '100%', fontWeight: 700, fontSize: 16, borderRadius: 2 }}>
            Logout
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
