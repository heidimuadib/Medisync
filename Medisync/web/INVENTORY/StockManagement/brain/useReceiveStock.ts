import { useState } from 'react';

export function useReceiveStock() {
  const [product, setProduct] = useState('');
  const [quantity, setQuantity] = useState<number>(0);
  const [batchNumber, setBatchNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    // TODO: Replace with real API call
    setTimeout(() => {
      setLoading(false);
      alert('Stock received!');
    }, 800);
  };

  return {
    product, setProduct,
    quantity, setQuantity,
    batchNumber, setBatchNumber,
    expiryDate, setExpiryDate,
    loading, error, handleSubmit
  };
}
