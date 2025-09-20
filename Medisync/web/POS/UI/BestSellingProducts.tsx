import React from 'react';
import { Box, Typography, Paper, Grid } from '@mui/material';
import ProductCard from './ProductCard';
import { Product } from '../../INVENTORY/Products/brain/useProductList';

interface BestSellingProductsProps {
  products: Product[];
  cart: { [productId: string]: number };
  onAdd: (product: Product) => void;
  onRemove: (product: Product) => void;
}

const BestSellingProducts: React.FC<BestSellingProductsProps> = ({ products, cart, onAdd, onRemove }) => {
  // Mock best selling products - in real app, this would come from API
  // For now, we'll show first 4 products as "best selling"
  const bestSellingProducts = products.slice(0, 4);

  if (bestSellingProducts.length === 0) return null;

  return (
    <Paper sx={{ p: 3, mb: 3, bgcolor: '#fff', borderRadius: 3, boxShadow: 2 }}>
      <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', mb: 2, display: 'flex', alignItems: 'center' }}>
        🔥 Best Selling Products
      </Typography>
      <Grid container spacing={1}>
        {bestSellingProducts.map((product) => (
          <Grid item key={product.id} xs={12} sm={6} md={3}>
            <ProductCard
              product={product}
              quantity={cart[product.id] || 0}
              onAdd={() => onAdd(product)}
              onRemove={() => onRemove(product)}
            />
          </Grid>
        ))}
      </Grid>
    </Paper>
  );
};

export default BestSellingProducts;
