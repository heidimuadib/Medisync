import React from 'react';
import { Box, Button, MenuItem, TextField } from '@mui/material';
import { ReportType } from '../brain/useReports';

interface ReportFiltersProps {
  reportType: ReportType;
  setReportType: (t: ReportType) => void;
  dateFrom: string;
  setDateFrom: (d: string) => void;
  dateTo: string;
  setDateTo: (d: string) => void;
  onFetch: () => void;
}

const REPORT_OPTIONS = [
  { value: 'inventoryValue', label: 'Inventory Value Report' },
  { value: 'stockHistory', label: 'Stock History Report' },
  { value: 'salesVelocity', label: 'Sales Velocity Report' },
  { value: 'profitability', label: 'Profitability Report' },
];

const ReportFilters: React.FC<ReportFiltersProps> = ({
  reportType, setReportType, dateFrom, setDateFrom, dateTo, setDateTo, onFetch
}) => (
  <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
    <TextField
      select
      label="Report Type"
      value={reportType}
      onChange={e => setReportType(e.target.value as ReportType)}
      sx={{ minWidth: 220 }}
    >
      {REPORT_OPTIONS.map(opt => (
        <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
      ))}
    </TextField>
    <TextField
      label="From"
      type="date"
      value={dateFrom}
      onChange={e => setDateFrom(e.target.value)}
      InputLabelProps={{ shrink: true }}
    />
    <TextField
      label="To"
      type="date"
      value={dateTo}
      onChange={e => setDateTo(e.target.value)}
      InputLabelProps={{ shrink: true }}
    />
    <Button variant="contained" color="primary" sx={{ fontWeight: 700, borderRadius: 2 }} onClick={onFetch}>
      Fetch Report
    </Button>
  </Box>
);

export default ReportFilters;
