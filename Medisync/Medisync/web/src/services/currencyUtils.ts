/**
 * Utility function to format numbers as Philippine Peso (PHP) currency.
 * Returns a string formatted as ₱XXX.XX
 */
export const formatPHP = (amount: number | string | undefined | null): string => {
  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  if (numericAmount === undefined || numericAmount === null || isNaN(numericAmount)) {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
    }).format(0);
  }

  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(numericAmount);
};
