import React from 'react';
import { Box, Typography, Button, List, ListItem, ListItemText } from '@mui/material';
import { ShoppingCart as ShoppingCartIcon, AttachMoney as AttachMoneyIcon } from '@mui/icons-material';
import { Product } from '../../../INVENTORY/Products/brain/useProductList';

interface CheckoutPanelProps {
  headerHeight: number;
  cart: { [productId: string]: number };
  products: Product[];
  total: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function CheckoutPanel({ headerHeight, cart, products, total, onCancel, onConfirm }: CheckoutPanelProps) {
  const itemCount = Object.values(cart).filter(q => q > 0).length;

  return (
    <Box sx={{ 
      position: 'fixed',
      right: 0,
      top: `${headerHeight}px`,
      height: `calc(100vh - ${headerHeight}px)`,
      width: 400,
      bgcolor: 'rgba(255, 255, 255, 0.8)',
      backdropFilter: 'blur(20px)',
      borderLeft: '1px solid rgba(0, 0, 0, 0.1)',
      display: 'flex', 
      flexDirection: 'column', 
      boxShadow: '-4px 0 16px rgba(0, 0, 0, 0.1)',
      overflow: 'hidden',
      overscrollBehavior: 'contain'
    }}>
      {/* Header */}
      <Box sx={{ 
        p: 3,
        borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
        bgcolor: 'rgba(59, 130, 246, 0.05)'
      }}>
        <Typography sx={{ 
          fontWeight: 800, 
          fontSize: '1.3rem',
          color: '#1e293b',
          display: 'flex',
          alignItems: 'center',
          gap: 1
        }}>
          <ShoppingCartIcon sx={{ color: '#3b82f6', fontSize: 28 }} />
          Order Summary
        </Typography>
        <Typography sx={{ color: '#64748b', fontSize: '1rem', mt: 0.5 }}>
          {itemCount} item{itemCount !== 1 ? 's' : ''} in cart
        </Typography>
      </Box>

      {/* Items list (scrollable) */}
      <Box sx={{ 
        p: 2, 
        pb: 3, 
        flex: 1, 
        minHeight: 0, 
        overflow: 'auto',
        // hide scrollbar but keep scrolling
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
        '&::-webkit-scrollbar': { display: 'none' }
      }}>
        <List disablePadding>
          {Object.entries(cart)
            .filter(([_, qty]) => qty > 0)
            .map(([productId, qty]) => {
              const product = products.find(p => p.id === productId);
              if (!product) return null;
              return (
                <ListItem key={product.id} sx={{ bgcolor: 'rgba(248, 250, 252, 0.8)', borderRadius: 2, mb: 1, border: '1px solid rgba(0, 0, 0, 0.1)', p: 2 }}>
                  <ListItemText
                    primary={<Typography sx={{ fontWeight: 600, color: '#1e293b', fontSize: '1.05rem' }}>{qty}x {product.brand_name}</Typography>}
                    secondary={<Typography sx={{ color: '#64748b', fontSize: '0.9rem' }}>{product.generic_name}</Typography>}
                  />
                  <Typography sx={{ fontWeight: 700, color: '#3b82f6', fontSize: '1.1rem' }}>
                    ₱{(qty * product.sell_price).toFixed(2)}
                  </Typography>
                </ListItem>
              );
            })}
        </List>
      </Box>

      {/* Footer */}
      <Box sx={{ p: 3, borderTop: '1px solid rgba(0, 0, 0, 0.1)', bgcolor: 'rgba(248, 250, 252, 0.95)' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, p: 2, bgcolor: 'rgba(59, 130, 246, 0.1)', borderRadius: 2, border: '1px solid rgba(59, 130, 246, 0.3)' }}>
          <Typography sx={{ fontWeight: 700, color: '#1e293b', fontSize: '1.15rem' }}>Total Payable</Typography>
          <Typography sx={{ fontWeight: 800, color: '#3b82f6', fontSize: '1.5rem' }}>₱{total.toFixed(2)}</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2, bgcolor: 'rgba(16, 185, 129, 0.1)', borderRadius: 2, border: '1px solid rgba(16, 185, 129, 0.3)', mb: 3 }}>
          <AttachMoneyIcon sx={{ color: '#10b981', mr: 1, fontSize: 24 }} />
          <Typography sx={{ fontWeight: 600, color: '#10b981', fontSize: '1.05rem' }}>Cash Payment Only</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button 
            variant="outlined"
            size="large"
            onClick={onCancel}
            sx={{ flex: 1, fontWeight: 700, fontSize: '1.05rem', borderRadius: 2, py: 1.2, border: '1px solid #ef4444', color: '#ef4444', bgcolor: 'rgba(239, 68, 68, 0.1)', '&:hover': { border: '1px solid #dc2626', bgcolor: 'rgba(239, 68, 68, 0.2)', boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)' } }}
          >
            Cancel
          </Button>
          <Button 
            variant="contained"
            size="large"
            onClick={onConfirm}
            sx={{ flex: 1, fontWeight: 700, fontSize: '1.05rem', borderRadius: 2, py: 1.2, bgcolor: '#3b82f6', color: '#ffffff', '&:hover': { bgcolor: '#2563eb', boxShadow: '0 4px 12px rgba(59, 130, 246, 0.4)' } }}
          >
            Place Order
          </Button>
        </Box>
      </Box>
    </Box>
  );
}


