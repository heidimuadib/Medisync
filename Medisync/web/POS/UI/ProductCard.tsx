import React from 'react';
import { Card, CardContent, CardMedia, Typography, Box, IconButton } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import { Product } from '../../INVENTORY/Products/brain/useProductList';

interface ProductCardProps {
  product: Product;
  quantity: number;
  onAdd: () => void;
  onRemove: () => void;
}

const placeholderImg = 'https://via.placeholder.com/100x100?text=No+Image';

const ProductCard: React.FC<ProductCardProps> = ({ product, quantity, onAdd, onRemove }) => {
  return (
    <Card sx={{ width: 230, minHeight: 220, maxHeight: 240, borderRadius: 3, boxShadow: 2, m: 1, p: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', bgcolor: '#fafdff' }}>
      <CardMedia
        component="img"
        height="100"
        image={placeholderImg}
        alt={product.product_name}
        sx={{ objectFit: 'contain', borderRadius: 2, mb: 1, width: 100, bgcolor: '#eaf6fa' }}
      />
      <CardContent sx={{ p: 0.5, width: '100%', textAlign: 'center', flex: 1 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, fontSize: 15, mb: 0.2, color: '#1e293b' }} noWrap>
          {product.product_name}
        </Typography>
        <Typography variant="body2" sx={{ color: '#7bb1d1', mb: 0.5, fontSize: 12 }} noWrap>
          {product.generic_name || ''}
        </Typography>
        <Typography variant="h6" sx={{ fontWeight: 700, color: '#0a3d62', mb: 0.5, fontSize: 17 }}>
          ₱{Number(product.selling_price).toFixed(2)}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
          <IconButton size="small" onClick={onRemove} disabled={quantity <= 0} sx={{ bgcolor: '#eaf6fa', width: 28, height: 28 }}>
            <RemoveIcon fontSize="small" />
          </IconButton>
          <Typography sx={{ fontWeight: 600, fontSize: 16, mx: 1 }}>{quantity}</Typography>
          <IconButton size="small" onClick={onAdd} sx={{ bgcolor: '#eaf6fa', width: 28, height: 28 }}>
            <AddIcon fontSize="small" />
          </IconButton>
        </Box>
      </CardContent>
    </Card>
  );
};

export default ProductCard;
