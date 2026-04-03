import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import {
  Box,
  Grid,
  Typography,
  Avatar,
  Button,
  TextField,
  InputAdornment,
  Select,
  MenuItem,
  FormControl,
  Paper,
  Tabs,
  Tab,
  GlobalStyles
} from '@mui/material';
import {
  PointOfSale as POSIcon,
  Search as SearchIcon,
  Logout as LogoutIcon,
  History as HistoryIcon,
  Assessment as ReportsIcon
} from '@mui/icons-material';
import ProductSearch from './ProductSearch';
import CheckoutPanel from './CheckoutPanel';
import PaymentModal from './PaymentModal';
import BatchCostWarningModal from './BatchCostWarningModal';
import ProductCard from './ProductCard';
import CategoryBar from './CategoryBar';
import SalesHistory from './SalesHistory';
import POSReports from '../../../src/pages/posadmin/reports/POSReports';
import { useProductList, Product } from '../../../INVENTORY/Products/brain/useProductList';
import { useAuth } from '../../../src/context/AuthContext';
import { useSocket } from '../../../src/context/SocketContext';
import { uniq } from 'lodash';
import api from '../../../src/services/api';

export default function POS() {
  const [showPayment, setShowPayment] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentTab, setCurrentTab] = useState(0);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  const productsScrollRef = useRef<HTMLDivElement | null>(null);
  const productNodeRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const { products, loading, categories, error, refetch } = useProductList();
  const [cart, setCart] = useState<{ [productId: string]: number }>({});
  const [priceOverrides, setPriceOverrides] = useState<{ [productId: string]: number }>({});
  const [preallocIssues, setPreallocIssues] = useState<any[] | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [supplierFilter, setSupplierFilter] = useState('all');
  const { user, logout } = useAuth();
  const { socket } = useSocket();

  // Fetch suppliers from Inventory API for dynamic dropdown
  const [apiSuppliers, setApiSuppliers] = useState<Array<{ id: string; name: string }>>([]);
  const fetchSuppliers = useCallback(async () => {
    try {
      const res = await api.get('/inventory/suppliers');
      setApiSuppliers(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error('Failed to load suppliers for POS:', e);
    }
  }, []);
  useEffect(() => { fetchSuppliers(); }, [fetchSuppliers]);
  // Real-time: refresh suppliers when inventory changes
  useEffect(() => {
    if (!socket) return;
    const handleRefresh = () => fetchSuppliers();
    socket.on('inventory:updated', handleRefresh);
    socket.on('pos:updated', handleRefresh);
    return () => {
      socket.off('inventory:updated', handleRefresh);
      socket.off('pos:updated', handleRefresh);
    };
  }, [socket, fetchSuppliers]);

  const navigationTabs = [
    { id: 'pos', label: 'POS', icon: <POSIcon /> },
    { id: 'sales-history', label: 'Sales History', icon: <HistoryIcon /> },
    { id: 'reports', label: 'Reports', icon: <ReportsIcon /> },
  ];

  // Dynamically generate categories from products table
  const dynamicCategories = uniq(products.map((p) => p.category).filter(Boolean)).map((cat: string) => ({ id: cat, name: cat }));
  const allCategories = [{ id: 'all', name: 'All Products' }, ...dynamicCategories];


  // Listen for real-time product updates via Socket.IO
  useEffect(() => {
    if (!socket) return;

    const handleRefresh = () => {
      console.log('Real-time inventory update received in POS');
      refetch(true);
    };

    // Listen for events that should trigger a product list refresh
    socket.on('product:created', handleRefresh);
    socket.on('product:updated', handleRefresh);
    socket.on('product:stock_updated', handleRefresh);
    socket.on('inventory:updated', handleRefresh);
    socket.on('pos:updated', handleRefresh);

    // Cleanup listeners on unmount
    return () => {
      socket.off('product:created', handleRefresh);
      socket.off('product:updated', handleRefresh);
      socket.off('product:stock_updated', handleRefresh);
      socket.off('inventory:updated', handleRefresh);
      socket.off('pos:updated', handleRefresh);
    };
  }, [socket, refetch]);

  // Measure sticky header height for fixed checkout panel offset
  useLayoutEffect(() => {
    const compute = () => {
      if (headerRef.current) {
        setHeaderHeight(headerRef.current.offsetHeight || 0);
      }
    };
    compute();
    window.addEventListener('resize', compute);
    return () => window.removeEventListener('resize', compute);
  }, []);

  // Calculate real-time stock for each product
  const getRealTimeStock = (product: Product) => {
    const cartQuantity = cart[product.id] || 0;
    return product.qty_on_hand - cartQuantity;
  };

  const handleAdd = (product: Product) => {
    const currentQty = cart[product.id] || 0;
    const realTimeStock = getRealTimeStock(product);
    // Check if adding one more would exceed available stock
    if (currentQty < realTimeStock) {
      setCart((prev) => ({ ...prev, [product.id]: currentQty + 1 }));
      // Smoothly bring the added product into view within the grid
      requestAnimationFrame(() => {
        const node = productNodeRefs.current[product.id];
        if (node) {
          node.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        }
      });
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

  const handleQuantityChange = (product: Product, qty: number) => {
    const realTimeStock = getRealTimeStock(product);
    const finalQty = Math.min(Math.max(0, qty), realTimeStock);
    if (finalQty <= 0) {
      setCart((prev) => {
        const { [product.id]: _, ...rest } = prev;
        return rest;
      });
    } else {
      setCart((prev) => ({ ...prev, [product.id]: finalQty }));
    }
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

    // Stock filter - use real-time stock
    const realTimeStock = getRealTimeStock(product);
    const stockMatch = stockFilter === 'all' ||
      (stockFilter === 'in-stock' && realTimeStock > product.reorder_point) ||
      (stockFilter === 'low-stock' && realTimeStock > 0 && realTimeStock <= product.reorder_point) ||
      (stockFilter === 'out-of-stock' && realTimeStock <= 0);

    // Supplier filter
    const supplierMatch = supplierFilter === 'all' || product.supplier === supplierFilter;

    return categoryMatch && searchMatch && stockMatch && supplierMatch;
  });

  // Sort products by stock status and name for better UX
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    const aRealTimeStock = getRealTimeStock(a);
    const bRealTimeStock = getRealTimeStock(b);

    // Out of stock products go to bottom
    if (aRealTimeStock <= 0 && bRealTimeStock > 0) return 1;
    if (bRealTimeStock <= 0 && aRealTimeStock > 0) return -1;
    // Low stock products go after in-stock products
    const aLowStock = aRealTimeStock <= a.reorder_point && aRealTimeStock > 0;
    const bLowStock = bRealTimeStock <= b.reorder_point && bRealTimeStock > 0;
    if (aLowStock && !bLowStock && bRealTimeStock > 0) return 1;
    if (bLowStock && !aLowStock && aRealTimeStock > 0) return -1;
    // Then sort alphabetically by brand name
    return (a.brand_name || '').localeCompare(b.brand_name || '');
  });


  // Check if there are items in cart
  const hasItemsInCart = Object.values(cart).some(qty => qty > 0);

  // Helper to build cart items for backend
  const getCartItems = () => {
    return Object.entries(cart)
      .filter(([_, qty]) => qty > 0)
      .map(([productId, qty]) => {
        const product = products.find(p => p.id === productId);
        if (!product) return null;
        const unitPrice = priceOverrides[product.id] ?? product.sell_price;
        return {
          productId: product.id,
          productName: product.brand_name,
          quantity: qty,
          unitPrice,
          lineTotal: qty * unitPrice,
          batchId: null // Add batch if needed
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  };

  // Calculate totals
  const subtotal = getCartItems().reduce((sum, item) => sum + item.lineTotal, 0);
  const total = subtotal; // Add discount/vat logic if needed

  // Handle payment submission
  const handleSubmitPayment = async (paymentInfo: { cashReceived: number; changeGiven: number; paymentMethod: string; paymentReference?: string; }) => {
    // Validate user is logged in
    if (!user || !user.id) {
      alert('You must be logged in to process payments. Please log in and try again.');
      setShowPayment(false);
      return;
    }

    setIsSubmitting(true);
    try {
      const transactionNumber = 'TXN-' + Date.now();
      const payload = {
        transactionNumber,
        patientId: null, // Add patient if needed
        cashierId: user.id,
        subtotal,
        discountAmount: 0,
        discountType: null,
        vatAmount: 0,
        totalAmount: total,
        paymentMethod: paymentInfo.paymentMethod.toLowerCase() || 'cash',
        paymentReference: paymentInfo.paymentReference || null,
        cashReceived: paymentInfo.cashReceived,
        changeGiven: paymentInfo.changeGiven,
        status: 'COMPLETED',
        notes: null,
        items: getCartItems()
      };
      await api.post('/pos/transactions/pay', payload);
      await refetch(true); // Force refresh product list with updated stock counts
      setCart({});
      setShowPayment(false);
      // Optionally show a receipt/confirmation here
    } catch (err: any) {
      const errorMessage = err?.response?.data?.error || err?.response?.data?.message || err?.message || 'Failed to process payment';
      const statusCode = err?.response?.status;

      // Handle authentication errors - redirect to login
      if (statusCode === 401) {
        const authErrorMsg = err?.response?.data?.message || errorMessage;
        if (confirm(`${authErrorMsg}\n\nWould you like to log in again?`)) {
          logout();
          window.location.href = '/admin/login';
        }
        return;
      }

      // Show detailed error message for other errors
      alert(errorMessage);
      console.error('Payment error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePlaceOrder = async () => {
    try {
      const items = getCartItems().map(i => ({ productId: i.productId, quantity: i.quantity, productName: i.productName }));
      const res = await api.post('/pos/transactions/preallocate', { items });
      const issues = (res.data?.items || []).filter((x: any) => x.mixedCost === true || x.hasCostPriceWarning === true);
      if (issues.length > 0) {
        setPreallocIssues(issues);
        return;
      }
      setShowPayment(true);
    } catch (e) {
      // If preallocate fails, fallback to payment but show error
      console.error('Preallocate failed', e);
      setShowPayment(true);
    }
  };

  return (
    <>
      <GlobalStyles styles={{
        html: { scrollbarWidth: 'none', msOverflowStyle: 'none' },
        body: { scrollbarWidth: 'none', msOverflowStyle: 'none' },
        'html::-webkit-scrollbar': { display: 'none' },
        'body::-webkit-scrollbar': { display: 'none' },
        '#root': { scrollbarWidth: 'none', msOverflowStyle: 'none' },
        '#root::-webkit-scrollbar': { display: 'none' }
      }} />
      <Box sx={{
        height: '100vh',
        bgcolor: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: '"Inter", "SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif'
      }}>
        {/* Main Content Area */}
        <Box sx={{
          flexGrow: 1,
          display: 'flex',
          flexDirection: 'column'
        }}>
          {/* Top Bar */}
          <Paper ref={headerRef} elevation={0} sx={{
            bgcolor: 'rgba(255, 255, 255, 0.8)',
            backdropFilter: 'blur(20px)',
            borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
            borderRadius: 0,
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
            position: 'sticky',
            top: 0,
            zIndex: 10
          }}>
            {/* Logo and Navigation */}
            <Box sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              p: 3,
              borderBottom: '1px solid rgba(0, 0, 0, 0.05)'
            }}>
              {/* Logo */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{
                  width: 40,
                  height: 40,
                  borderRadius: '12px',
                  bgcolor: '#3b82f6',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
                }}>
                  <POSIcon sx={{ color: '#ffffff', fontSize: 20 }} />
                </Box>
                <Typography variant="h5" sx={{
                  fontWeight: 800,
                  color: '#1e293b',
                  letterSpacing: '-0.02em'
                }}>
                  GSY Pharma POS
                </Typography>
              </Box>

              {/* Navigation Tabs */}
              <Tabs
                value={currentTab}
                onChange={(_, newValue) => setCurrentTab(newValue)}
                sx={{
                  '& .MuiTab-root': {
                    minHeight: 48,
                    textTransform: 'none',
                    fontWeight: 600,
                    fontSize: '0.9rem',
                    color: '#64748b',
                    '&.Mui-selected': {
                      color: '#3b82f6',
                    },
                  },
                  '& .MuiTabs-indicator': {
                    bgcolor: '#3b82f6',
                    height: 3,
                    borderRadius: '2px 2px 0 0',
                  },
                }}
              >
                {navigationTabs.map((tab, index) => (
                  <Tab
                    key={tab.id}
                    label={tab.label}
                    icon={tab.icon}
                    iconPosition="start"
                    sx={{ minWidth: 120 }}
                  />
                ))}
              </Tabs>

              {/* User Profile */}
              {user && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Avatar sx={{
                    bgcolor: 'rgba(59, 130, 246, 0.1)',
                    border: '1px solid rgba(59, 130, 246, 0.2)',
                    color: '#3b82f6'
                  }}>
                    {user.first_name || user.last_name
                      ? `${(user.first_name?.[0] || '') + (user.last_name?.[0] || '')}`.toUpperCase()
                      : (user.email?.[0] || 'U').toUpperCase()}
                  </Avatar>
                  <Button
                    onClick={logout}
                    variant="outlined"
                    size="small"
                    startIcon={<LogoutIcon />}
                    sx={{
                      color: '#64748b',
                      borderColor: '#e2e8f0',
                      '&:hover': {
                        color: '#ef4444',
                        borderColor: '#ef4444'
                      }
                    }}
                  >
                    Logout
                  </Button>
                </Box>
              )}
            </Box>

            {/* Search and Filters Container - Only show on POS tab */}
            {currentTab === 0 && (
              <Box sx={{
                p: 3,
                pt: 2,
                bgcolor: 'rgba(248, 250, 252, 0.8)',
                borderTop: '1px solid rgba(0, 0, 0, 0.05)'
              }}>
                <Box sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 3,
                  flexWrap: 'wrap'
                }}>
                  {/* Search Bar */}
                  <TextField
                    placeholder="Search products by name, generic, or SKU..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    sx={{
                      width: 550,
                      '& .MuiOutlinedInput-root': {
                        bgcolor: 'rgba(255, 255, 255, 0.9)',
                        borderRadius: 4,
                        border: '1px solid rgba(0, 0, 0, 0.1)',
                        color: '#1e293b',
                        fontSize: '1rem',
                        '&:hover': {
                          border: '1px solid rgba(59, 130, 246, 0.3)',
                        },
                        '&.Mui-focused': {
                          border: '1px solid #3b82f6',
                          boxShadow: '0 0 0 3px rgba(59, 130, 246, 0.1)',
                        },
                        '& input': {
                          color: '#1e293b',
                          '&::placeholder': {
                            color: '#64748b',
                          },
                        },
                      },
                    }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon sx={{ color: '#64748b' }} />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <Button
                            variant="contained"
                            size="small"
                            sx={{
                              bgcolor: '#3b82f6',
                              borderRadius: 3,
                              px: 2,
                              py: 0.5,
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              '&:hover': { bgcolor: '#2563eb' }
                            }}
                          >
                            Smart Search
                          </Button>
                        </InputAdornment>
                      ),
                    }}
                  />

                  {/* Filters */}
                  <FormControl size="small" sx={{ minWidth: 160 }}>
                    <Select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      displayEmpty
                      sx={{
                        bgcolor: 'rgba(255, 255, 255, 0.9)',
                        color: '#1e293b',
                        borderRadius: 3,
                        border: '1px solid rgba(0, 0, 0, 0.1)',
                        '& .MuiOutlinedInput-notchedOutline': {
                          border: 'none',
                        },
                        '& .MuiSvgIcon-root': {
                          color: '#64748b',
                        },
                      }}
                    >
                      <MenuItem value="all" sx={{ color: '#1e293b' }}>All Categories</MenuItem>
                      {allCategories.slice(1).map((category) => (
                        <MenuItem key={category.id} value={category.id} sx={{ color: '#1e293b' }}>
                          {category.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl size="small" sx={{ minWidth: 160 }}>
                    <Select
                      value={supplierFilter}
                      onChange={(e) => setSupplierFilter(e.target.value)}
                      displayEmpty
                      sx={{
                        bgcolor: 'rgba(255, 255, 255, 0.9)',
                        color: '#1e293b',
                        borderRadius: 3,
                        border: '1px solid rgba(0, 0, 0, 0.1)',
                        '& .MuiOutlinedInput-notchedOutline': {
                          border: 'none',
                        },
                        '& .MuiSvgIcon-root': {
                          color: '#64748b',
                        },
                      }}
                    >
                      <MenuItem value="all" sx={{ color: '#1e293b' }}>All Suppliers</MenuItem>
                      {apiSuppliers.map((supplier) => (
                        <MenuItem key={supplier.id} value={supplier.name} sx={{ color: '#1e293b' }}>
                          {supplier.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl size="small" sx={{ minWidth: 160 }}>
                    <Select
                      value={stockFilter}
                      onChange={(e) => setStockFilter(e.target.value)}
                      displayEmpty
                      sx={{
                        bgcolor: 'rgba(255, 255, 255, 0.9)',
                        color: '#1e293b',
                        borderRadius: 3,
                        border: '1px solid rgba(0, 0, 0, 0.1)',
                        '& .MuiOutlinedInput-notchedOutline': {
                          border: 'none',
                        },
                        '& .MuiSvgIcon-root': {
                          color: '#64748b',
                        },
                      }}
                    >
                      <MenuItem value="all" sx={{ color: '#1e293b' }}>All Stock</MenuItem>
                      <MenuItem value="in-stock" sx={{ color: '#10b981' }}>In Stock</MenuItem>
                      <MenuItem value="low-stock" sx={{ color: '#f59e0b' }}>Low Stock</MenuItem>
                      <MenuItem value="out-of-stock" sx={{ color: '#ef4444' }}>Out of Stock</MenuItem>
                    </Select>
                  </FormControl>
                </Box>
              </Box>
            )}
          </Paper>

          {/* Main Content */}
          <Box sx={{ display: 'flex', flex: 1, overflow: 'hidden', bgcolor: '#f8fafc', position: 'relative' }}>
            {currentTab === 1 ? (
              <Box sx={{ flex: 1, overflow: 'hidden' }}>
                <SalesHistory />
              </Box>
            ) : currentTab === 2 ? (
              <Box sx={{ flex: 1, overflow: 'hidden' }}>
                <POSReports />
              </Box>
            ) : (
              <>
                {/* Product Grid */}
                <Box ref={productsScrollRef} sx={{
                  flex: 1,
                  p: 4,
                  overflow: 'auto',
                  pr: hasItemsInCart ? '420px' : 4,
                  // Ensure grid scroll area accounts for fixed header height
                  pt: `${headerHeight}px`,
                  mt: `-${headerHeight}px`,
                  // Hide scrollbar but keep scrolling
                  scrollbarWidth: 'none',
                  msOverflowStyle: 'none',
                  '&::-webkit-scrollbar': { display: 'none' }
                }}>
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="h4" sx={{
                      fontWeight: 800,
                      color: '#1e293b',
                      mb: 1,
                      fontSize: '2rem'
                    }}>
                      Available Products
                    </Typography>
                    <Typography sx={{
                      color: '#64748b',
                      fontSize: '1rem',
                      fontWeight: 500
                    }}>
                      {sortedProducts.length} products found
                    </Typography>
                  </Box>

                  <Grid container spacing={3}>
                    {loading ? (
                      <Grid item xs={12}>
                        <Box sx={{ textAlign: 'center', py: 8 }}>
                          <Typography variant="h6" sx={{ color: '#64748b' }}>
                            Loading products...
                          </Typography>
                        </Box>
                      </Grid>
                    ) : error ? (
                      <Grid item xs={12}>
                        <Box sx={{ textAlign: 'center', py: 8 }}>
                          <Typography variant="h6" sx={{ color: '#ef4444', mb: 1 }}>
                            Error loading products
                          </Typography>
                          <Typography variant="body2" sx={{ color: '#64748b' }}>
                            {error}
                          </Typography>
                        </Box>
                      </Grid>
                    ) : sortedProducts.length === 0 ? (
                      <Grid item xs={12}>
                        <Box sx={{ textAlign: 'center', py: 8 }}>
                          <Typography variant="h6" sx={{ color: '#64748b', mb: 1 }}>
                            No products found
                          </Typography>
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
                          md={hasItemsInCart ? 4 : 3}
                          lg={hasItemsInCart ? 3 : 2}
                        >
                          <Box ref={(el: HTMLDivElement | null) => { productNodeRefs.current[product.id] = el; }}>
                            <ProductCard
                              product={product}
                              quantity={cart[product.id] || 0}
                              realTimeStock={getRealTimeStock(product)}
                              onAdd={() => handleAdd(product)}
                              onRemove={() => handleRemove(product)}
                              onQuantityChange={(qty) => handleQuantityChange(product, qty)}
                            />
                          </Box>
                        </Grid>
                      ))
                    )}
                  </Grid>
                </Box>

                {/* Checkout Cart - detached from main scroll */}
                {hasItemsInCart && (
                  <CheckoutPanel
                    headerHeight={headerHeight}
                    cart={cart}
                    products={products}
                    total={total}
                    onCancel={handleCancelOrder}
                    onConfirm={handlePlaceOrder}
                    onQuantityChange={(productId, qty) => {
                      if (qty <= 0) {
                        setCart((prev) => {
                          const { [productId]: _, ...rest } = prev;
                          return rest;
                        });
                      } else {
                        setCart((prev) => ({ ...prev, [productId]: qty }));
                      }
                    }}
                    getRealTimeStock={getRealTimeStock}
                  />
                )}
              </>
            )}
          </Box>
        </Box>

        {/* Mixed-Cost Warning Modal */}
        <BatchCostWarningModal
          open={!!preallocIssues}
          issues={preallocIssues || []}
          onClose={() => setPreallocIssues(null)}
          onProceed={(overrides) => { setPriceOverrides(overrides); setPreallocIssues(null); setShowPayment(true); }}
        />

        <PaymentModal
          open={showPayment}
          onClose={() => setShowPayment(false)}
          onSubmit={handleSubmitPayment}
          cart={cart}
          products={products}
          user={user}
          isSubmitting={isSubmitting}
        />
      </Box>
    </>
  );
}
