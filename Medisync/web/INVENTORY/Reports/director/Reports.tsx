import React from 'react';
import { Box, Typography, Button } from '@mui/material';
import ReportFilters from '../UI/ReportFilters';
import ReportTable from '../UI/ReportTable';
import { useReports } from '../brain/useReports';

export default function Reports() {
  const {
    reportType, setReportType,
    dateFrom, setDateFrom,
    dateTo, setDateTo,
    data, loading, error, fetchReport
  } = useReports();

  const handleExport = () => {
    // TODO: implement export logic
    alert('Export to PDF/Excel');
  };

  return (
    <Box sx={{ p: 3, bgcolor: '#f8fafc', minHeight: '100vh' }}>
      <Typography variant="h4" sx={{ fontWeight: 700, color: '#1e293b', mb: 3 }}>
        Reports
      </Typography>
      <ReportFilters
        reportType={reportType}
        setReportType={setReportType}
        dateFrom={dateFrom}
        setDateFrom={setDateFrom}
        dateTo={dateTo}
        setDateTo={setDateTo}
        onFetch={fetchReport}
      />
      <ReportTable data={data} />
      <Button variant="outlined" color="primary" sx={{ fontWeight: 700, borderRadius: 2 }} onClick={handleExport}>
        Export to PDF/Excel
      </Button>
      {loading && <Typography variant="body2">Loading...</Typography>}
      {error && <Typography color="error" sx={{ mt: 2 }}>{error}</Typography>}
    </Box>
  );
}
