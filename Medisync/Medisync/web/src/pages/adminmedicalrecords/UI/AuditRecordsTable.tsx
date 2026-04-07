import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Chip,
  IconButton,
  Tooltip,
  Box,
  Stack,
  Skeleton,
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { format } from 'date-fns';
import { MedicalRecord } from '../logic/useAdminMedicalRecords';

// Safe date formatter to prevent RangeError: Invalid time value
const safeFormat = (dateValue: any, formatStr: string, fallback: string = 'N/A') => {
  if (!dateValue) return fallback;
  try {
    const date = new Date(dateValue);
    if (isNaN(date.getTime())) return fallback;
    return format(date, formatStr);
  } catch (e) {
    return fallback;
  }
};

type AuditRecordsTableProps = {
  records: MedicalRecord[];
  onView: (record: MedicalRecord) => void;
  loading?: boolean;
};

export default function AuditRecordsTable({ records, onView, loading }: AuditRecordsTableProps) {
  if (loading && records.length === 0) {
    return (
      <TableContainer component={Paper} elevation={0} sx={{ borderRadius: '24px', border: '1px solid rgba(226, 232, 240, 0.8)', overflow: 'hidden' }}>
        <Table>
          <TableHead sx={{ bgcolor: '#f8fafc' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700 }}>Patient Name</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Doctor</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Record Date</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Record Type</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {[1, 2, 3, 4, 5].map((i) => (
              <TableRow key={i}>
                {[1, 2, 3, 4, 5, 6].map((j) => (
                  <TableCell key={j}><Skeleton variant="text" /></TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );
  }

  if (records.length === 0) {
    return (
      <Paper
        elevation={0}
        sx={{
          py: 8,
          px: 3,
          textAlign: 'center',
          borderRadius: '32px',
          border: '1px dashed #e2e8f0',
          bgcolor: 'rgba(248, 250, 252, 0.5)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 2,
        }}
      >
        <Box sx={{ width: 64, height: 64, borderRadius: '50%', bgcolor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <InfoOutlinedIcon sx={{ fontSize: 32, color: '#94a3b8' }} />
        </Box>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b' }}>No record activity found</Typography>
          <Typography variant="body2" sx={{ color: '#64748b' }}>Try adjusting your filters or search criteria.</Typography>
        </Box>
      </Paper>
    );
  }

  return (
    <TableContainer
      component={Paper}
      elevation={0}
      sx={{
        borderRadius: '24px',
        border: '1px solid rgba(255, 255, 255, 0.4)',
        background: 'rgba(255, 255, 255, 0.65)',
        backdropFilter: 'blur(16px)',
        overflow: 'auto',
        boxShadow: '0 8px 32px rgba(0,0,0,0.04)',
        flex: 1,
      }}
    >
      <Table stickyHeader sx={{ minWidth: 800, '& .MuiTableCell-head': { bgcolor: '#f8fafc', zIndex: 2 } }}>
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 800, color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: "'Outfit', 'Inter', sans-serif" }}>Patient Name</TableCell>
            <TableCell sx={{ fontWeight: 800, color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: "'Outfit', 'Inter', sans-serif" }}>Recent Doctor</TableCell>
            <TableCell sx={{ fontWeight: 800, color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: "'Outfit', 'Inter', sans-serif" }}>Medical Problem / Case</TableCell>
            <TableCell sx={{ fontWeight: 800, color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: "'Outfit', 'Inter', sans-serif" }}>Visits</TableCell>
            <TableCell sx={{ fontWeight: 800, color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: "'Outfit', 'Inter', sans-serif" }}>Latest Visit</TableCell>
            <TableCell sx={{ fontWeight: 800, color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: "'Outfit', 'Inter', sans-serif" }}>Case Created</TableCell>
            <TableCell sx={{ fontWeight: 800, color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: "'Outfit', 'Inter', sans-serif" }} align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {records.map((record) => (
            <TableRow
              key={record.case_id || record.record_id}
              sx={{
                background: 'rgba(255, 255, 255, 0.4)',
                '&:hover': { bgcolor: 'rgba(59, 130, 246, 0.08)', transform: 'translateY(-2px)', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' },
                transition: 'all 0.2s ease',
                cursor: 'pointer',
              }}
              onClick={() => onView(record)}
            >
              <TableCell sx={{ borderBottom: '1px solid rgba(226, 232, 240, 0.5)' }}>
                <Typography variant="body2" sx={{ fontWeight: 800, color: '#0f172a', fontFamily: "'Outfit', 'Inter', sans-serif" }}>
                  {record.patient_first_name} {record.patient_last_name}
                </Typography>
                <Typography variant="caption" sx={{ color: '#64748b' }}>
                  {record.patient_gender} • {safeFormat(record.patient_dob, 'MMM d, yyyy', 'No DOB')}
                </Typography>
              </TableCell>
              <TableCell sx={{ borderBottom: '1px solid rgba(226, 232, 240, 0.5)' }}>
                <Typography variant="body2" sx={{ fontWeight: 700, color: '#334155', fontFamily: "'Outfit', 'Inter', sans-serif" }}>
                  Dr. {record.doctor_first_name} {record.doctor_last_name}
                </Typography>
              </TableCell>
              <TableCell sx={{ borderBottom: '1px solid rgba(226, 232, 240, 0.5)' }}>
                <Typography variant="body2" noWrap sx={{ fontWeight: 800, color: '#1e293b', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', fontFamily: "'Outfit', 'Inter', sans-serif" }}>
                  {record.case_title || record.chief_complaint || 'General Consultation'}
                </Typography>
                {record.diagnosis && (
                  <Typography variant="caption" sx={{ color: '#2563eb', fontWeight: 600, display: 'block' }}>
                    {record.diagnosis}
                  </Typography>
                )}
              </TableCell>
              <TableCell sx={{ borderBottom: '1px solid rgba(226, 232, 240, 0.5)' }}>
                <Chip
                  label={`${record.total_visits || 1} visit${(record.total_visits || 1) > 1 ? 's' : ''}`}
                  size="small"
                  sx={{
                    bgcolor: 'rgba(59, 130, 246, 0.08)',
                    color: '#2563eb',
                    fontWeight: 700,
                    borderRadius: '8px',
                    fontSize: '0.75rem',
                    fontFamily: "'Outfit', 'Inter', sans-serif",
                  }}
                />
              </TableCell>
              <TableCell sx={{ borderBottom: '1px solid rgba(226, 232, 240, 0.5)' }}>
                <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600, fontFamily: "'Outfit', 'Inter', sans-serif" }}>
                  {safeFormat(record.visit_date, 'MMM d, yyyy', 'No Date')}
                </Typography>
              </TableCell>
              <TableCell sx={{ borderBottom: '1px solid rgba(226, 232, 240, 0.5)' }}>
                <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', fontWeight: 500, fontFamily: "'Outfit', 'Inter', sans-serif" }}>
                  {safeFormat(record.case_created_at, 'MMM d, yyyy', 'No Date')}
                </Typography>
              </TableCell>
              <TableCell align="right" sx={{ borderBottom: '1px solid rgba(226, 232, 240, 0.5)' }}>
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                  <Tooltip title="View Read-Only Details">
                    <IconButton
                      size="small"
                      sx={{
                        borderRadius: '10px',
                        border: '1px solid #e2e8f0',
                        color: '#64748b',
                        '&:hover': {
                          bgcolor: '#1e293b',
                          color: 'white',
                          borderColor: '#1e293b'
                        }
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onView(record);
                      }}
                    >
                      <VisibilityIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
