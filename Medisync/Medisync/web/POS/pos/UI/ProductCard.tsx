import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardMedia, Typography, Box, IconButton, Chip, Button, TextField } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import { Product } from '../../../INVENTORY/Products/brain/useProductList';
import { useSocket } from '../../../src/context/SocketContext';
import { formatPHP } from '../../../src/services/currencyUtils';

interface ProductCardProps {
  product: Product;
  quantity: number;
  realTimeStock: number;
  onAdd: () => void;
  onRemove: () => void;
  onQuantityChange?: (qty: number) => void;
}

const placeholderImg = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iI2Y4ZjlmYSIvPjx0ZXh0IHg9IjUwIiB5PSI1NSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjEyIiBmaWxsPSIjNjY2IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ObyBJbWFnZTwvdGV4dD48L3N2Zz4=';

// Helper function to validate URL
const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace('/api', '');

// Function to get product image
const getProductImage = (product: Product, imageKey: number = 0): string => {
  // First try to use the image_url from database
  if (product.image_url && product.image_url.trim() !== '') {
    // If it's already a full URL (like Cloudinary), use it as is
    if (product.image_url.startsWith('http')) {
      return `${product.image_url}${product.image_url.includes('?') ? '&' : '?'}v=${imageKey}`;
    }
    // If it's a relative path, prepend the backend URL
    const imagePath = product.image_url.startsWith('/') ? product.image_url : `/${product.image_url}`;
    const fullUrl = `${API_URL}${imagePath}`;

    // Check if the URL is valid
    if (isValidUrl(fullUrl)) {
      return `${fullUrl}?v=${imageKey}`;
    } else {
      return placeholderImg;
    }
  }

  // Fallback to placeholder
  return placeholderImg;
};

const ProductCard: React.FC<ProductCardProps> = ({ product, quantity, realTimeStock, onAdd, onRemove, onQuantityChange }) => {
  const { socket } = useSocket();
  const [imageKey, setImageKey] = useState(0); // Force image refresh
  const [editMode, setEditMode] = useState(false);
  const [tempQty, setTempQty] = useState(quantity.toString());
  const isOutOfStock = realTimeStock <= 0;
  const isLowStock = realTimeStock <= product.reorder_point && realTimeStock > 0;
  const canAddMore = realTimeStock > 0 && quantity < realTimeStock;

  // Update tempQty when quantity prop changes
  useEffect(() => {
    setTempQty(quantity.toString());
  }, [quantity]);

  const handleQuantityBlur = () => {
    const numQty = parseInt(tempQty, 10);
    if (isNaN(numQty) || numQty < 0) {
      setTempQty('0');
      onQuantityChange?.(0);
    } else if (numQty > realTimeStock) {
      setTempQty(realTimeStock.toString());
      onQuantityChange?.(realTimeStock);
    } else {
      onQuantityChange?.(numQty);
    }
    setEditMode(false);
  };

  const handleQuantityKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleQuantityBlur();
    } else if (e.key === 'Escape') {
      setTempQty(quantity.toString());
      setEditMode(false);
    }
  };

  // Listen for product updates to refresh image
  useEffect(() => {
    if (!socket) return;

    const handleProductUpdated = (updatedProduct: Product) => {
      if (updatedProduct.id === product.id) {
        setImageKey(prev => prev + 1); // Force image refresh
      }
    };

    socket.on('product:updated', handleProductUpdated);

    return () => {
      socket.off('product:updated', handleProductUpdated);
    };
  }, [socket, product.id]);

  return (
    <Card sx={{
      width: '100%',
      minHeight: 320,
      borderRadius: 4,
      bgcolor: 'rgba(255, 255, 255, 0.9)',
      backdropFilter: 'blur(20px)',
      border: '1px solid rgba(0, 0, 0, 0.1)',
      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      transition: 'all 0.3s ease',
      opacity: isOutOfStock ? 0.6 : 1,
      '&:hover': {
        transform: 'translateY(-4px)',
        boxShadow: '0 8px 32px rgba(59, 130, 246, 0.2)',
        border: '1px solid rgba(59, 130, 246, 0.3)',
      }
    }}>
      {/* Product Image */}
      <Box sx={{
        height: 260, // was 200
        position: 'relative',
        overflow: 'hidden',
        bgcolor: '#f8fafc',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <CardMedia
          component="img"
          image={getProductImage(product, imageKey)}
          alt={product.brand_name}
          sx={{
            objectFit: 'contain',
            width: '100%',
            height: 260, // was 200
            maxHeight: 280, // allow even more height
            p: 0.5 // less padding for even bigger image
          }}
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.src = placeholderImg;
          }}
        />

        {/* Stock Status Badge */}
        <Chip
          label={isOutOfStock ? 'Out of Stock' : isLowStock ? 'Low Stock' : 'In Stock'}
          size="small"
          sx={{
            position: 'absolute',
            top: 8,
            right: 8,
            bgcolor: isOutOfStock
              ? '#ef4444'
              : isLowStock
                ? '#f59e0b'
                : '#10b981',
            color: '#ffffff',
            fontWeight: 600,
            fontSize: '0.7rem',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)'
          }}
        />
      </Box>

      <CardContent sx={{
        p: 2,
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
      }}>
        {/* Product Info */}
        <Box>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              fontSize: '1.1rem',
              color: '#1e293b',
              mb: 0.5,
              lineHeight: 1.2,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden'
            }}
          >
            {product.brand_name}
          </Typography>

          <Typography
            variant="body2"
            sx={{
              color: '#64748b',
              fontSize: '0.9rem',
              mb: 1,
              display: '-webkit-box',
              WebkitLineClamp: 1,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden'
            }}
          >
            {product.generic_name || ''}
          </Typography>

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Typography
              variant="body2"
              sx={{
                color: '#64748b',
                fontSize: '1rem',
              }}
            >
              <Box component="span" sx={{ color: '#64748b', fontWeight: 600 }}>Stock:</Box>{' '}
              <Box component="span" sx={{ color: '#1e293b', fontWeight: 800 }}>{realTimeStock}</Box>
            </Typography>

            <Typography
              variant="h5"
              sx={{
                fontWeight: 900,
                color: '#3b82f6',
                fontSize: '1.5rem',
              }}
            >
              {formatPHP(product.sell_price)}
            </Typography>
          </Box>
        </Box>

        {/* Quantity Controls */}
        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          mt: 'auto'
        }}>
          <IconButton
            onClick={onRemove}
            disabled={quantity <= 0}
            sx={{
              bgcolor: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#ef4444',
              width: 40,
              height: 40,
              '&:hover': {
                bgcolor: 'rgba(239, 68, 68, 0.2)',
                border: '1px solid rgba(239, 68, 68, 0.5)',
              },
              '&:disabled': {
                opacity: 0.3,
                bgcolor: 'rgba(156, 163, 175, 0.1)',
                border: '1px solid rgba(156, 163, 175, 0.3)',
                color: '#9ca3af',
              }
            }}
          >
            <RemoveIcon fontSize="small" />
          </IconButton>

          {editMode ? (
            <TextField
              value={tempQty}
              onChange={(e) => setTempQty(e.target.value)}
              onBlur={handleQuantityBlur}
              onKeyDown={handleQuantityKeyDown}
              inputProps={{
                style: { textAlign: 'center', fontWeight: 700, fontSize: '1.2rem', padding: '4px 8px' }
              }}
              sx={{
                width: 60,
                '& .MuiOutlinedInput-root': {
                  height: 40,
                  '& fieldset': {
                    borderColor: '#3b82f6',
                    borderWidth: 2,
                  },
                  '&:hover fieldset': {
                    borderColor: '#2563eb',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#2563eb',
                  },
                },
              }}
              autoFocus
            />
          ) : (
            <Box
              onClick={() => setEditMode(true)}
              sx={{
                fontWeight: 700,
                fontSize: '1.2rem',
                color: '#1e293b',
                minWidth: 60,
                textAlign: 'center',
                cursor: 'pointer',
                px: 2,
                py: 1,
                borderRadius: 1,
                '&:hover': {
                  bgcolor: 'rgba(59, 130, 246, 0.05)',
                }
              }}
            >
              {quantity}
            </Box>
          )}

          <IconButton
            onClick={onAdd}
            disabled={!canAddMore}
            sx={{
              bgcolor: canAddMore ? 'rgba(59, 130, 246, 0.1)' : 'rgba(156, 163, 175, 0.1)',
              border: canAddMore ? '1px solid rgba(59, 130, 246, 0.3)' : '1px solid rgba(156, 163, 175, 0.3)',
              color: canAddMore ? '#3b82f6' : '#9ca3af',
              width: 40,
              height: 40,
              '&:hover': canAddMore ? {
                bgcolor: 'rgba(59, 130, 246, 0.2)',
                border: '1px solid rgba(59, 130, 246, 0.5)',
                boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
              } : {},
              '&:disabled': {
                opacity: 0.3,
              }
            }}
          >
            <AddIcon fontSize="small" />
          </IconButton>
        </Box>
      </CardContent>
    </Card>
  );
};

export default ProductCard;