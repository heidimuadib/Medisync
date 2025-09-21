import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardMedia, Typography, Box, IconButton } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import { Product } from '../../INVENTORY/Products/brain/useProductList';
import { useSocket } from '../../src/context/SocketContext';

interface ProductCardProps {
  product: Product;
  quantity: number;
  onAdd: () => void;
  onRemove: () => void;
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

// Function to get product image
const getProductImage = (product: Product, imageKey: number = 0): string => {
  // First try to use the image_url from database
  if (product.image_url && product.image_url.trim() !== '') {
    // If it's already a full URL, use it as is
    if (product.image_url.startsWith('http')) {
      return `${product.image_url}?v=${imageKey}`;
    }
    // If it's a relative path, prepend the backend URL
    const fullUrl = `http://localhost:3001${product.image_url}`;
    
    // Validate URL before returning
    if (isValidUrl(fullUrl)) {
      return `${fullUrl}?v=${imageKey}`;
    } else {
      return placeholderImg;
    }
  }
  
  // Fallback to placeholder
  return placeholderImg;
};

const ProductCard: React.FC<ProductCardProps> = ({ product, quantity, onAdd, onRemove }) => {
  const { socket } = useSocket();
  const [imageKey, setImageKey] = useState(0); // Force image refresh
  const isOutOfStock = product.qty_on_hand <= 0;
  const isLowStock = product.qty_on_hand <= product.reorder_point && product.qty_on_hand > 0;
  const canAddMore = product.qty_on_hand > 0 && quantity < product.qty_on_hand;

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
      width: 230, 
      minHeight: 220, 
      maxHeight: 240, 
      borderRadius: 3, 
      boxShadow: 2, 
      m: 1, 
      p: 1, 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      bgcolor: isOutOfStock ? '#f8f9fa' : '#fafdff',
      opacity: isOutOfStock ? 0.6 : 1,
      border: isLowStock ? '2px solid #f59e0b' : 'none'
    }}>
      <CardMedia
        component="img"
        height="100"
        image={getProductImage(product, imageKey)} // Pass imageKey for cache-busting
        alt={product.brand_name}
        sx={{ objectFit: 'contain', borderRadius: 2, mb: 1, width: 100, bgcolor: '#eaf6fa' }}
        onError={(e) => {
          // If the image fails to load, fallback to placeholder
          const target = e.target as HTMLImageElement;
          target.src = placeholderImg;
        }}
      />
      <CardContent sx={{ p: 0.5, width: '100%', textAlign: 'center', flex: 1 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, fontSize: 15, mb: 0.2, color: '#1e293b' }} noWrap>
          {product.brand_name}
        </Typography>
        <Typography variant="body2" sx={{ color: '#7bb1d1', mb: 0.5, fontSize: 12 }} noWrap>
          {product.generic_name || ''}
        </Typography>
        <Typography variant="h6" sx={{ fontWeight: 700, color: '#0a3d62', mb: 0.5, fontSize: 17 }}>
          ₱{Number(product.sell_price).toFixed(2)}
        </Typography>
        
        {/* Stock Status */}
        <Typography variant="caption" sx={{ 
          color: isOutOfStock ? '#ef4444' : isLowStock ? '#f59e0b' : '#10b981',
          fontWeight: 600,
          fontSize: 11,
          mb: 0.5,
          display: 'block'
        }}>
          {isOutOfStock ? 'Out of Stock' : isLowStock ? `Low Stock (${product.qty_on_hand})` : `Stock: ${product.qty_on_hand}`}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
          <IconButton 
            size="small" 
            onClick={onRemove} 
            disabled={quantity <= 0} 
            sx={{ bgcolor: '#eaf6fa', width: 28, height: 28 }}
          >
            <RemoveIcon fontSize="small" />
          </IconButton>
          <Typography sx={{ fontWeight: 600, fontSize: 16, mx: 1 }}>{quantity}</Typography>
          <IconButton 
            size="small" 
            onClick={onAdd} 
            disabled={!canAddMore}
            sx={{ 
              bgcolor: canAddMore ? '#eaf6fa' : '#f3f4f6', 
              width: 28, 
              height: 28,
              color: canAddMore ? 'inherit' : '#9ca3af'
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
