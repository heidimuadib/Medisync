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
        border: '1px solid rgba(226, 232, 240, 0.8)',
        background: 'rgba(255, 255, 255, 0.8)',
        backdropFilter: 'blur(12px)',
        overflow: 'hidden',
        boxShadow: '0 4px 6px rgba(0,0,0,0.02)',
      }}
    >
      <Table sx={{ minWidth: 800 }}>
        <TableHead sx={{ bgcolor: '#f8fafc' }}>
          <TableRow>
            <TableCell sx={{ fontWeight: 800, color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Patient Name</TableCell>
            <TableCell sx={{ fontWeight: 800, color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Consulting Doctor</TableCell>
            <TableCell sx={{ fontWeight: 800, color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Visit Date</TableCell>
            <TableCell sx={{ fontWeight: 800, color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Record Type</TableCell>
            <TableCell sx={{ fontWeight: 800, color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Created At</TableCell>
            <TableCell sx={{ fontWeight: 800, color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }} align="right">Audit Activity</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {records.map((record) => (
            <TableRow
              key={record.record_id}
              sx={{
                '&:hover': { bgcolor: 'rgba(59, 130, 246, 0.02)' },
                transition: 'background-color 0.2s',
                cursor: 'pointer'
              }}
              onClick={() => onView(record)}
            >
              <TableCell>
                <Typography variant="body2" sx={{ fontWeight: 700, color: '#0f172a' }}>
                  {record.patient_first_name} {record.patient_last_name}
                </Typography>
                <Typography variant="caption" sx={{ color: '#64748b' }}>
                  {record.patient_gender} • {record.patient_dob ? format(new Date(record.patient_dob), 'MMM d, yyyy') : 'No DOB'}
                </Typography>
              </TableCell>
              <TableCell>
                <Typography variant="body2" sx={{ fontWeight: 600, color: '#334155' }}>
                  Dr. {record.doctor_first_name} {record.doctor_last_name}
                </Typography>
              </TableCell>
              <TableCell>
                <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>
                  {format(new Date(record.visit_date), 'MMM d, yyyy')}
                </Typography>
              </TableCell>
              <TableCell>
                <Chip
                  label={record.chief_complaint || 'General Consultation'}
                  size="small"
                  sx={{
                    bgcolor: 'rgba(59, 130, 246, 0.08)',
                    color: '#2563eb',
                    fontWeight: 700,
                    borderRadius: '8px',
                    fontSize: '0.75rem',
                    maxWidth: 180
                  }}
                />
              </TableCell>
              <TableCell>
                <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block' }}>
                  {format(new Date(record.created_at), 'MMM d, yyyy • h:mm a')}
                </Typography>
              </TableCell>
              <TableCell align="right">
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
