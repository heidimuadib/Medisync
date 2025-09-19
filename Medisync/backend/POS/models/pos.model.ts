// Product model
export interface POSProduct {
  id: string;
  name: string;
  sku?: string;
  stock: number;
  price: number;
  category: string;
}

// Cart item model
export interface POSCartItem {
  productId: string;
  name: string;
  qty: number;
  price: number;
  stock: number;
}

// Transaction model
export interface POSTransaction {
  id: string;
  patientId: string;
  items: POSCartItem[];
  subtotal: number;
  discount: number;
  vat: number;
  total: number;
  paymentMethod: string;
  createdAt: Date;
}
