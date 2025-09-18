import { useState, useEffect } from 'react';

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phoneNumber: string;
}

export function useSupplierList() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // TODO: Replace with real API call
    setLoading(true);
    setTimeout(() => {
      setSuppliers([
        { id: '1', name: 'United Pharma', contactPerson: 'Juan Dela Cruz', phoneNumber: '09171234567' },
        { id: '2', name: 'MedExpress', contactPerson: 'Maria Santos', phoneNumber: '09179876543' },
      ]);
      setLoading(false);
    }, 800);
  }, []);

  return { suppliers, loading, error };
}
