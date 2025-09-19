import React, { useState } from 'react';
import { Box, Grid } from '@mui/material';
import ProductSearch from './ProductSearch';
import CheckoutSummary from './CheckoutSummary';
import PaymentModal from './PaymentModal';
import ProductCard from './ProductCard';
import { useProductList, Product } from '../../INVENTORY/Products/brain/useProductList';

export default function POS() {
  const [showPayment, setShowPayment] = useState(false);
  const { products, loading } = useProductList();
  const [cart, setCart] = useState<{ [productId: string]: number }>({});

  const handleAdd = (product: Product) => {
    setCart((prev) => ({ ...prev, [product.id]: (prev[product.id] || 0) + 1 }));
  };
  const handleRemove = (product: Product) => {
    setCart((prev) => {
      const qty = (prev[product.id] || 0) - 1;
      if (qty <= 0) {
        const { [product.id]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [product.id]: qty };
    });
  };

  return (
    <Box sx={{ display: 'flex', height: '100vh', bgcolor: '#f6fbfd' }}>
      {/* Left: Product Search + Product Grid */}
      <Box sx={{ flex: 1, p: 3, bgcolor: '#eaf6fa', borderRight: '1px solid #d0e3ef', display: 'flex', flexDirection: 'column', overflow: 'auto' }}>
        <ProductSearch />
        <Box sx={{ flex: 1, overflow: 'auto' }}>
          <Grid container spacing={2}>
            {loading ? (
              <Grid item xs={12}><div>Loading products...</div></Grid>
            ) : (
              products.map((product) => (
                <Grid item key={product.id} xs={12} sm={6} md={4} lg={3}>
                  <ProductCard
                    product={product}
                    quantity={cart[product.id] || 0}
                    onAdd={() => handleAdd(product)}
                    onRemove={() => handleRemove(product)}
                  />
                </Grid>
              ))
            )}
          </Grid>
        </Box>
      </Box>
      {/* Right: Checkout Summary */}
      <Box sx={{ width: 400, p: 3, bgcolor: '#f4f8f6', borderLeft: '1px solid #d0e3ef', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <CheckoutSummary onConfirmSale={() => setShowPayment(true)} />
      </Box>
      <PaymentModal open={showPayment} onClose={() => setShowPayment(false)} />
    </Box>
  );
}
