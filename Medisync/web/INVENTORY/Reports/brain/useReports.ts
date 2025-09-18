import { useState } from 'react';

export type ReportType = 'inventoryValue' | 'stockHistory' | 'salesVelocity' | 'profitability';

export function useReports() {
  const [reportType, setReportType] = useState<ReportType>('inventoryValue');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = () => {
    setLoading(true);
    setError(null);
    // TODO: Replace with real API call
    setTimeout(() => {
      setData([{ id: 1, value: 1000 }]);
      setLoading(false);
    }, 800);
  };

  return {
    reportType, setReportType,
    dateFrom, setDateFrom,
    dateTo, setDateTo,
    data, loading, error, fetchReport
  };
}
