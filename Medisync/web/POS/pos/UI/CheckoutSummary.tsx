import React from 'react';
import { Paper, Typography, Box, Button, Divider, List, ListItem, ListItemText, IconButton } from '@mui/material';
import { ShoppingCart, Delete, CreditCard, AttachMoney } from '@mui/icons-material';
import { Product } from '../../../INVENTORY/Products/brain/useProductList';

interface CheckoutSummaryProps {
  onConfirmSale: () => void;
  onCancel: () => void;
  cart: { [productId: string]: number };
  products: Product[];
}

export default function CheckoutSummary({ onConfirmSale, onCancel, cart, products }: CheckoutSummaryProps) {
  // Get cart items with product details
  const cartItems = Object.entries(cart)
    .filter(([_, qty]) => qty > 0)
    .map(([productId, qty]) => {
      const product = products.find(p => p.id === productId);
      return product ? { ...product, qty } : null;
    })
    .filter(Boolean);

  const subtotal = cartItems.reduce((sum, item) => sum + (item!.qty * item!.sell_price), 0);
  const total = subtotal;

  // Show empty state if no items
  if (cartItems.length === 0) {
    return (
      <Box sx={{ 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        justifyContent: 'center',
        height: '100%',
        textAlign: 'center',
        p: 4
      }}>
        <Box sx={{
          width: 80,
          height: 80,
          borderRadius: '50%',
          bgcolor: 'rgba(59, 130, 246, 0.1)',
          border: '2px solid rgba(59, 130, 246, 0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          mb: 3
        }}>
          <ShoppingCart sx={{ fontSize: 40, color: '#3b82f6' }} />
        </Box>
        <Typography sx={{ 
          fontWeight: 700, 
          fontSize: '1.5rem',
          color: '#1e293b',
          mb: 1
        }}>
          Cart is Empty
        </Typography>
        <Typography sx={{ 
          color: '#64748b',
          fontSize: '1rem'
        }}>
          Add products to start your order
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ 
      display: 'flex',
      flexDirection: 'column',
      flex: 1,
      minHeight: 0,
      bgcolor: 'rgba(255, 255, 255, 0.9)',
      backdropFilter: 'blur(20px)',
      border: '1px solid rgba(0, 0, 0, 0.1)',
      borderRadius: 0,
      overflow: 'hidden'
    }}>
      {/* Header */}
      <Box sx={{ 
        p: 3, 
        borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
        bgcolor: 'rgba(59, 130, 246, 0.05)',
        position: 'sticky',
        top: 0,
        zIndex: 1
      }}>
        <Typography sx={{ 
          fontWeight: 800, 
          fontSize: '1.5rem',
          color: '#1e293b',
          display: 'flex',
          alignItems: 'center',
          gap: 1
        }}>
          <ShoppingCart sx={{ color: '#3b82f6' }} />
          Order Summary
        </Typography>
        <Typography sx={{ 
          color: '#64748b',
          fontSize: '0.9rem',
          mt: 0.5
        }}>
          {cartItems.length} item{cartItems.length !== 1 ? 's' : ''} in cart
        </Typography>
      </Box>

      {/* Cart Items */}
      <Box sx={{ flex: 1, overflow: 'auto', p: 2, pb: 10 }}>
        <List disablePadding>
          {cartItems.map((item) => (
            <ListItem 
              key={item!.id} 
              sx={{ 
                bgcolor: 'rgba(248, 250, 252, 0.8)',
                borderRadius: 2,
                mb: 1,
                border: '1px solid rgba(0, 0, 0, 0.1)',
                p: 2
              }}
            >
              <ListItemText
                primary={
                  <Typography sx={{ 
                    fontWeight: 600,
                    color: '#1e293b',
                    fontSize: '0.95rem'
                  }}>
                    {item!.qty}x {item!.brand_name}
                  </Typography>
                }
                secondary={
                  <Typography sx={{ 
                    color: '#64748b',
                    fontSize: '0.8rem'
                  }}>
                    {item!.generic_name}
                  </Typography>
                }
              />
              <Typography sx={{ 
                fontWeight: 700,
                color: '#3b82f6',
                fontSize: '1rem'
              }}>
                ₱{(item!.qty * item!.sell_price).toFixed(2)}
              </Typography>
            </ListItem>
          ))}
        </List>
      </Box>

      {/* Total and Actions */}
      <Box sx={{ 
        p: 3,
        borderTop: '1px solid rgba(0, 0, 0, 0.1)',
        bgcolor: 'rgba(248, 250, 252, 0.95)',
        position: 'sticky',
        bottom: 0,
        zIndex: 1
      }}>
        {/* Total */}
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          mb: 3,
          p: 2,
          bgcolor: 'rgba(59, 130, 246, 0.1)',
          borderRadius: 2,
          border: '1px solid rgba(59, 130, 246, 0.3)'
        }}>
          <Typography sx={{ 
            fontWeight: 700,
            color: '#1e293b',
            fontSize: '1.1rem'
          }}>
            Total Payable
          </Typography>
          <Typography sx={{ 
            fontWeight: 800,
            color: '#3b82f6',
            fontSize: '1.5rem'
          }}>
            ₱{total.toFixed(2)}
          </Typography>
        </Box>

        {/* Payment Method */}
        <Box sx={{ 
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: 2,
          bgcolor: 'rgba(16, 185, 129, 0.1)',
          borderRadius: 2,
          border: '1px solid rgba(16, 185, 129, 0.3)',
          mb: 3
        }}>
          <AttachMoney sx={{ color: '#10b981', mr: 1 }} />
          <Typography sx={{ 
            fontWeight: 600,
            color: '#10b981',
            fontSize: '1rem'
          }}>
            Cash Payment Only
          </Typography>
        </Box>

        {/* Action Buttons */}
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button 
            variant="outlined"
            size="large"
            onClick={onCancel}
            sx={{ 
              flex: 1,
              fontWeight: 700,
              fontSize: '1rem',
              borderRadius: 3,
              py: 1.5,
              border: '1px solid #ef4444',
              color: '#ef4444',
              bgcolor: 'rgba(239, 68, 68, 0.1)',
              '&:hover': {
                border: '1px solid #dc2626',
                bgcolor: 'rgba(239, 68, 68, 0.2)',
                boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)',
              }
            }}
          >
            Cancel
          </Button>
          <Button 
            variant="contained"
            size="large"
            onClick={onConfirmSale}
            sx={{ 
              flex: 1,
              fontWeight: 700,
              fontSize: '1rem',
              borderRadius: 3,
              py: 1.5,
              bgcolor: '#3b82f6',
              color: '#ffffff',
              '&:hover': {
                bgcolor: '#2563eb',
                boxShadow: '0 4px 12px rgba(59, 130, 246, 0.4)',
              }
            }}
          >
            Place Order
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
