import React, { useState } from 'react';
import { Box, Typography, Button, List, ListItem, ListItemText, IconButton, TextField } from '@mui/material';
import { ShoppingCart as ShoppingCartIcon, AttachMoney as AttachMoneyIcon, Add as AddIcon, Remove as RemoveIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { Product } from '../../../INVENTORY/Products/brain/useProductList';

interface CheckoutPanelProps {
  headerHeight: number;
  cart: { [productId: string]: number };
  products: Product[];
  total: number;
  onCancel: () => void;
  onConfirm: () => void;
  onQuantityChange?: (productId: string, quantity: number) => void;
  getRealTimeStock?: (product: Product) => number;
}

export default function CheckoutPanel({ headerHeight, cart, products, total, onCancel, onConfirm, onQuantityChange, getRealTimeStock }: CheckoutPanelProps) {
  const itemCount = Object.values(cart).filter(q => q > 0).length;
  const [editingQuantity, setEditingQuantity] = useState<{ [productId: string]: string }>({});

  const handleQuantityChange = (productId: string, newQty: number) => {
    if (onQuantityChange) {
      const product = products.find(p => p.id === productId);
      if (product) {
        const maxQty = getRealTimeStock ? getRealTimeStock(product) + cart[productId] : product.qty_on_hand;
        const finalQty = Math.min(Math.max(0, newQty), maxQty);
        onQuantityChange(productId, finalQty);
      }
    }
  };

  const handleQuantityBlur = (productId: string) => {
    const tempQty = editingQuantity[productId];
    if (tempQty !== undefined) {
      const numQty = parseInt(tempQty, 10);
      if (!isNaN(numQty) && numQty >= 0) {
        handleQuantityChange(productId, numQty);
      }
      setEditingQuantity(prev => {
        const { [productId]: _, ...rest } = prev;
        return rest;
      });
    }
  };

  const handleQuantityKeyDown = (e: React.KeyboardEvent, productId: string) => {
    if (e.key === 'Enter') {
      handleQuantityBlur(productId);
    } else if (e.key === 'Escape') {
      setEditingQuantity(prev => {
        const { [productId]: _, ...rest } = prev;
        return rest;
      });
    }
  };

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
              const realTimeStock = getRealTimeStock ? getRealTimeStock(product) : product.qty_on_hand;
              const maxQty = realTimeStock + qty;
              const isEditing = editingQuantity[productId] !== undefined;
              const tempQty = editingQuantity[productId] ?? qty.toString();
              
              return (
                <ListItem key={product.id} sx={{ bgcolor: 'rgba(248, 250, 252, 0.8)', borderRadius: 2, mb: 1, border: '1px solid rgba(0, 0, 0, 0.1)', p: 2, flexDirection: 'column', alignItems: 'stretch' }}>
                  {/* Top Row: Product Info and Delete Button */}
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 1.5 }}>
                    <Box sx={{ flex: 1, mr: 2 }}>
                      <Typography sx={{ fontWeight: 600, color: '#1e293b', fontSize: '1.05rem', mb: 0.5 }}>
                        {product.brand_name}
                      </Typography>
                      <Typography sx={{ color: '#64748b', fontSize: '0.9rem', mb: 1 }}>
                        {product.generic_name}
                      </Typography>
                      {product.qty_on_hand !== undefined && (
                        <Typography sx={{ color: '#64748b', fontSize: '0.8rem' }}>
                          Stock: {realTimeStock} available
                        </Typography>
                      )}
                    </Box>
                    <IconButton
                      size="small"
                      onClick={() => handleQuantityChange(productId, 0)}
                      sx={{
                        bgcolor: 'rgba(239, 68, 68, 0.1)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        color: '#ef4444',
                        width: 36,
                        height: 36,
                        flexShrink: 0,
                        '&:hover': {
                          bgcolor: 'rgba(239, 68, 68, 0.2)',
                          borderColor: '#ef4444',
                          transform: 'scale(1.05)',
                        },
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                  
                  {/* Bottom Row: Quantity Controls and Price */}
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    {/* Quantity Controls */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <IconButton
                        size="small"
                        onClick={() => handleQuantityChange(productId, qty - 1)}
                        disabled={qty <= 0}
                        sx={{
                          bgcolor: 'rgba(239, 68, 68, 0.1)',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                          color: '#ef4444',
                          width: 32,
                          height: 32,
                          '&:hover': {
                            bgcolor: 'rgba(239, 68, 68, 0.2)',
                          },
                          '&:disabled': {
                            opacity: 0.3,
                          }
                        }}
                      >
                        <RemoveIcon fontSize="small" />
                      </IconButton>
                      
                      {isEditing ? (
                        <TextField
                          value={tempQty}
                          onChange={(e) => setEditingQuantity(prev => ({ ...prev, [productId]: e.target.value }))}
                          onBlur={() => handleQuantityBlur(productId)}
                          onKeyDown={(e) => handleQuantityKeyDown(e, productId)}
                          inputProps={{ 
                            style: { textAlign: 'center', fontWeight: 700, fontSize: '0.9rem', padding: '4px 4px', width: 50 }
                          }}
                          sx={{ 
                            width: 60,
                            '& .MuiOutlinedInput-root': {
                              height: 32,
                              '& fieldset': {
                                borderColor: '#3b82f6',
                                borderWidth: 2,
                              },
                            },
                          }}
                          autoFocus
                        />
                      ) : (
                        <Box
                          onClick={() => setEditingQuantity(prev => ({ ...prev, [productId]: qty.toString() }))}
                          sx={{ 
                            fontWeight: 700, 
                            fontSize: '0.9rem',
                            color: '#1e293b',
                            minWidth: 40,
                            textAlign: 'center',
                            cursor: 'pointer',
                            px: 1,
                            py: 0.5,
                            borderRadius: 1,
                            border: '1px solid rgba(0, 0, 0, 0.1)',
                            '&:hover': {
                              bgcolor: 'rgba(59, 130, 246, 0.05)',
                              borderColor: '#3b82f6',
                            }
                          }}
                        >
                          {qty}
                        </Box>
                      )}
                      
                      <IconButton
                        size="small"
                        onClick={() => handleQuantityChange(productId, qty + 1)}
                        disabled={maxQty <= qty}
                        sx={{
                          bgcolor: qty < maxQty ? 'rgba(59, 130, 246, 0.1)' : 'rgba(156, 163, 175, 0.1)',
                          border: qty < maxQty ? '1px solid rgba(59, 130, 246, 0.3)' : '1px solid rgba(156, 163, 175, 0.3)',
                          color: qty < maxQty ? '#3b82f6' : '#9ca3af',
                          width: 32,
                          height: 32,
                          '&:hover': qty < maxQty ? {
                            bgcolor: 'rgba(59, 130, 246, 0.2)',
                          } : {},
                          '&:disabled': {
                            opacity: 0.3,
                          }
                        }}
                      >
                        <AddIcon fontSize="small" />
                      </IconButton>
                    </Box>
                    
                    {/* Price */}
                    <Box sx={{ minWidth: 90, textAlign: 'right' }}>
                      <Typography sx={{ fontWeight: 700, color: '#3b82f6', fontSize: '1.1rem' }}>
                        ₱{(qty * product.sell_price).toFixed(2)}
                      </Typography>
                    </Box>
                  </Box>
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


