import { useState, useEffect } from 'react';

export interface Product {
  id: string;
  productName: string;
  category: string;
  supplier: string;
  quantityOnHand: number;
  sellingPrice: number;
  costPrice: number;
  reorderPoint: number;
}

export function useProductList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // TODO: Replace with real API call
    setLoading(true);
    setTimeout(() => {
      setProducts([
        {
          id: '1',
          productName: 'Biogesic 500mg',
          category: 'Vitamins',
          supplier: 'United Pharma',
          quantityOnHand: 12,
          sellingPrice: 5.5,
          costPrice: 4.0,
          reorderPoint: 10,
        },
        {
          id: '2',
          productName: 'Amoxicillin 250mg',
          category: 'Antibiotics',
          supplier: 'MedExpress',
          quantityOnHand: 30,
          sellingPrice: 8.0,
          costPrice: 6.0,
          reorderPoint: 15,
        },
      ]);
      setLoading(false);
    }, 800);
  }, []);

  return { products, loading, error };
}
