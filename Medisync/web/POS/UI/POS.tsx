import React, { useState, useEffect } from 'react';
import { Box, Grid, AppBar, Toolbar, Typography, Avatar, Button } from '@mui/material';
import ProductSearch from './ProductSearch';
import CheckoutSummary from './CheckoutSummary';
import PaymentModal from './PaymentModal';
import ProductCard from './ProductCard';
import CategoryBar from './CategoryBar';
import { useProductList, Product } from '../../INVENTORY/Products/brain/useProductList';
import { useAuth } from '../../src/context/AuthContext';
import { useSocket } from '../../src/context/SocketContext';
import { uniq } from 'lodash';

export default function POS() {
  const [showPayment, setShowPayment] = useState(false);
  const { products, loading, categories, error, refetch } = useProductList();
  const [cart, setCart] = useState<{ [productId: string]: number }>({});
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [supplierFilter, setSupplierFilter] = useState('all');
  const { user, logout } = useAuth();
  const { socket } = useSocket();

  // Dynamically generate categories from products table
  const dynamicCategories = uniq(products.map((p) => p.category).filter(Boolean)).map((cat: string) => ({ id: cat, name: cat }));
  const allCategories = [{ id: 'all', name: 'All Products' }, ...dynamicCategories];

  // Dynamically generate suppliers from products table
  const dynamicSuppliers = uniq(products.map((p) => p.supplier).filter(Boolean)).map((supplier: string) => ({ id: supplier, name: supplier }));


  // Listen for real-time product updates via Socket.IO
  useEffect(() => {
    if (!socket) return;

    const handleProductCreated = (product: Product) => {
      refetch(); // Refresh the product list
    };

    const handleProductUpdated = (product: Product) => {
      refetch(); // Refresh the product list
    };

    // Listen for product events
    socket.on('product:created', handleProductCreated);
    socket.on('product:updated', handleProductUpdated);

    // Cleanup listeners on unmount
    return () => {
      socket.off('product:created', handleProductCreated);
      socket.off('product:updated', handleProductUpdated);
    };
  }, [socket, refetch]);

  const handleAdd = (product: Product) => {
    const currentQty = cart[product.id] || 0;
    // Check if adding one more would exceed available stock
    if (currentQty < product.qty_on_hand) {
      setCart((prev) => ({ ...prev, [product.id]: currentQty + 1 }));
    }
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

  const handleCancelOrder = () => {
    setCart({});
  };

  const handleClearFilters = () => {
    setStockFilter('all');
    setSupplierFilter('all');
  };

  // Filter products based on selected category, search term, and filters
  const filteredProducts = products.filter(product => {
    // Category filter
    const categoryMatch = selectedCategory === 'all' || product.category === selectedCategory;
    
    // Search filter
    const searchMatch = !searchTerm || 
      product.brand_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.generic_name && product.generic_name.toLowerCase().includes(searchTerm.toLowerCase()));
    
    // Stock filter
    const stockMatch = stockFilter === 'all' || 
      (stockFilter === 'in-stock' && product.qty_on_hand > product.reorder_point) ||
      (stockFilter === 'out-of-stock' && product.qty_on_hand <= 0);
    
    // Supplier filter
    const supplierMatch = supplierFilter === 'all' || product.supplier === supplierFilter;
    
    return categoryMatch && searchMatch && stockMatch && supplierMatch;
  });

  // Sort products by stock status and name for better UX
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    // Out of stock products go to bottom
    if (a.qty_on_hand <= 0 && b.qty_on_hand > 0) return 1;
    if (b.qty_on_hand <= 0 && a.qty_on_hand > 0) return -1;
    // Low stock products go after in-stock products
    const aLowStock = a.qty_on_hand <= a.reorder_point && a.qty_on_hand > 0;
    const bLowStock = b.qty_on_hand <= b.reorder_point && b.qty_on_hand > 0;
    if (aLowStock && !bLowStock && b.qty_on_hand > 0) return 1;
    if (bLowStock && !aLowStock && a.qty_on_hand > 0) return -1;
    // Then sort alphabetically by brand name
    return (a.brand_name || '').localeCompare(b.brand_name || '');
  });


  // Check if there are items in cart
  const hasItemsInCart = Object.values(cart).some(qty => qty > 0);

  return (
    <Box sx={{ height: '100vh', bgcolor: '#f6fbfd', display: 'flex', flexDirection: 'column' }}>
      {/* Top Bar - Fixed at top */}
      <AppBar position="fixed" color="default" elevation={0} sx={{ bgcolor: '#fafdff', borderBottom: '1px solid #e0e7ef', zIndex: 1201 }}>
        <Toolbar sx={{ minHeight: 64, px: 4 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#0a3d62', flexGrow: 1 }}>
            MediSync POS
          </Typography>
          
          {/* POS Navigation Menu */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mr: 3 }}>
            <Button 
              variant="contained" 
              size="small" 
              sx={{ 
                bgcolor: '#3b82f6', 
                color: 'white', 
                fontWeight: 600,
                '&:hover': { bgcolor: '#2563eb' }
              }}
            >
              POS
            </Button>
            <Button 
              variant="outlined" 
              size="small" 
              sx={{ 
                borderColor: '#e2e8f0', 
                color: '#64748b',
                fontWeight: 500,
                '&:hover': { 
                  borderColor: '#3b82f6', 
                  color: '#3b82f6',
                  bgcolor: '#f8fafc'
                }
              }}
            >
              Sales History
            </Button>
            <Button 
              variant="outlined" 
              size="small" 
              sx={{ 
                borderColor: '#e2e8f0', 
                color: '#64748b',
                fontWeight: 500,
                '&:hover': { 
                  borderColor: '#3b82f6', 
                  color: '#3b82f6',
                  bgcolor: '#f8fafc'
                }
              }}
            >
              Returns/Refunds
            </Button>
          </Box>

          {user && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Typography sx={{ color: '#1e293b', fontWeight: 500 }}>
                {user.first_name || user.last_name ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : user.email}
              </Typography>
              <Avatar sx={{ bgcolor: '#3b82f6' }}>
                {user.first_name || user.last_name
                  ? `${(user.first_name?.[0] || '') + (user.last_name?.[0] || '')}`.toUpperCase()
                  : (user.email?.[0] || 'U').toUpperCase()}
              </Avatar>
              <Button variant="outlined" color="error" size="small" onClick={logout} sx={{ ml: 2 }}>
                Logout
              </Button>
            </Box>
          )}
        </Toolbar>
      </AppBar>
      {/* Main POS Layout */}
      <Box sx={{ display: 'flex', flex: 1, mt: '64px', bgcolor: '#f6fbfd' }}>
        {/* Left: Product Search + Product Grid */}
        <Box sx={{ flex: 1, bgcolor: '#eaf6fa', borderRight: hasItemsInCart ? '1px solid #d0e3ef' : 'none', display: 'flex', flexDirection: 'column', mr: hasItemsInCart ? '380px' : 0, transition: 'margin-right 0.3s ease' }}>
          {/* Fixed Search and Category Section */}
          <Box sx={{ 
            p: 3, 
            bgcolor: '#eaf6fa', 
            position: 'fixed', 
            top: 64, 
            left: 0, 
            right: hasItemsInCart ? '380px' : 0, 
            zIndex: 100, 
            borderBottom: '1px solid #d0e3ef',
            minHeight: '340px'
          }}>
            <ProductSearch 
              searchTerm={searchTerm} 
              onSearchChange={setSearchTerm}
              stockFilter={stockFilter}
              onStockFilterChange={setStockFilter}
              supplierFilter={supplierFilter}
              onSupplierFilterChange={setSupplierFilter}
              suppliers={dynamicSuppliers}
              onClearFilters={handleClearFilters}
            />
            <CategoryBar selectedCategory={selectedCategory} onCategoryChange={setSelectedCategory} categories={allCategories} />
          </Box>
          
          {/* Scrollable Content */}
          <Box sx={{ flex: 1, p: 3, pt: '360px', overflow: 'auto' }}>
            
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 600, color: '#1e293b', mb: 2 }}>
                All Products
              </Typography>
              <Grid container spacing={1.5}>
                {loading ? (
                  <Grid item xs={12}>
                    <Box sx={{ textAlign: 'center', py: 4 }}>
                      <Typography variant="h6" sx={{ color: '#64748b' }}>Loading products...</Typography>
                    </Box>
                  </Grid>
                ) : error ? (
                  <Grid item xs={12}>
                    <Box sx={{ textAlign: 'center', py: 4 }}>
                      <Typography variant="h6" sx={{ color: '#ef4444', mb: 1 }}>Error loading products</Typography>
                      <Typography variant="body2" sx={{ color: '#64748b' }}>{error}</Typography>
                    </Box>
                  </Grid>
                ) : sortedProducts.length === 0 ? (
                  <Grid item xs={12}>
                    <Box sx={{ textAlign: 'center', py: 4 }}>
                      <Typography variant="h6" sx={{ color: '#64748b', mb: 1 }}>No products found</Typography>
                      <Typography variant="body2" sx={{ color: '#9ca3af' }}>
                        {searchTerm ? 'Try adjusting your search terms' : 'No products available in this category'}
                      </Typography>
                    </Box>
                  </Grid>
                ) : (
                  sortedProducts.map((product) => (
                    <Grid 
                      item 
                      key={product.id} 
                      xs={12} 
                      sm={hasItemsInCart ? 6 : 4} 
                      md={hasItemsInCart ? 6 : 4} 
                      lg={hasItemsInCart ? 3 : 2}
                    >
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
        </Box>
        {/* Right: Checkout Summary - Only show when there are items in cart */}
        {hasItemsInCart && (
          <Box 
            sx={{ 
              width: 380, 
              p: 3, 
              bgcolor: '#f8fafc', 
              borderLeft: '1px solid #e0e7ef', 
              display: 'flex', 
              flexDirection: 'column', 
              justifyContent: 'space-between', 
              position: 'fixed', 
              right: 0, 
              top: 0, 
              height: '100vh', 
              zIndex: 10, 
              boxShadow: '-4px 0 16px 0 #e0e7ef',
              animation: 'slideInFromRight 0.3s ease-out',
              '@keyframes slideInFromRight': {
                '0%': {
                  transform: 'translateX(100%)',
                  opacity: 0,
                },
                '100%': {
                  transform: 'translateX(0)',
                  opacity: 1,
                },
              },
            }}
          >
            <Box sx={{ mt: 8 }}>
              <CheckoutSummary 
                onConfirmSale={() => setShowPayment(true)} 
                onCancel={handleCancelOrder} 
                cart={cart}
                products={products}
              />
            </Box>
          </Box>
        )}
        <PaymentModal open={showPayment} onClose={() => setShowPayment(false)} />
      </Box>
    </Box>
  );
}
