import React, { useEffect, useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, TextField, Button, Stack } from '@mui/material';
import { CreateRecordData, MedicalRecord, UpdateRecordData } from '../logic/useAdminMedicalRecords';

export default function RecordForm({
  open,
  onClose,
  onSubmit,
  record
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateRecordData | UpdateRecordData) => Promise<void>;
  record: MedicalRecord | null;
}) {
  const [form, setForm] = useState<CreateRecordData>({
    doctor_id: '',
    appointment_id: '',
    visit_date: '',
    chief_complaint: '',
    diagnosis: '',
    treatment_prescription: '',
    lab_requests: '',
    notes: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (record) {
      setForm({
        chief_complaint: record.chief_complaint || '',
        diagnosis: record.diagnosis || '',
        treatment_prescription: record.treatment_prescription || '',
        lab_requests: record.lab_requests || '',
        notes: record.notes || ''
      });
    } else {
      setForm({
        chief_complaint: '',
        diagnosis: '',
        treatment_prescription: '',
        lab_requests: '',
        notes: ''
      });
    }
  }, [record]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(form);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '24px',
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          boxShadow: '0 20px 50px rgba(0,0,0,0.1)',
          overflow: 'hidden'
        }
      }}
    >
      <DialogTitle sx={{
        fontWeight: 800,
        color: '#1e293b',
        borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
        px: 3,
        py: 2.5
      }}>
        {record ? 'Edit Medical Record' : 'Create New Record'}
      </DialogTitle>
      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ p: 3 }}>
          <Stack spacing={2.5}>
            <TextField
              label="Chief Complaint"
              value={form.chief_complaint}
              onChange={(e) => setForm(prev => ({ ...prev, chief_complaint: e.target.value }))}
              required
              fullWidth
              variant="outlined"
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: '#f8fafc',
                  '& fieldset': { borderColor: '#e2e8f0' },
                  '&:hover fieldset': { borderColor: '#cbd5e1' },
                  '&.Mui-focused fieldset': { borderColor: '#3b82f6' },
                }
              }}
            />
            <TextField
              label="Diagnosis"
              value={form.diagnosis}
              onChange={(e) => setForm(prev => ({ ...prev, diagnosis: e.target.value }))}
              multiline
              minRows={2}
              fullWidth
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: '#f8fafc',
                  '& fieldset': { borderColor: '#e2e8f0' },
                  '&:hover fieldset': { borderColor: '#cbd5e1' },
                  '&.Mui-focused fieldset': { borderColor: '#3b82f6' },
                }
              }}
            />
            <TextField
              label="Treatment/Prescription"
              value={form.treatment_prescription}
              onChange={(e) => setForm(prev => ({ ...prev, treatment_prescription: e.target.value }))}
              multiline
              minRows={2}
              fullWidth
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: '#f0fdf4',
                  '& fieldset': { borderColor: '#dcfce7' },
                  '&:hover fieldset': { borderColor: '#bbf7d0' },
                  '&.Mui-focused fieldset': { borderColor: '#22c55e' },
                }
              }}
            />
            <TextField
              label="Lab Requests"
              value={form.lab_requests}
              onChange={(e) => setForm(prev => ({ ...prev, lab_requests: e.target.value }))}
              multiline
              minRows={2}
              fullWidth
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: '#fffbeb',
                  '& fieldset': { borderColor: '#fef3c7' },
                  '&:hover fieldset': { borderColor: '#fde68a' },
                  '&.Mui-focused fieldset': { borderColor: '#f59e0b' },
                }
              }}
            />
            <TextField
              label="Notes"
              value={form.notes}
              onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
              multiline
              minRows={3}
              fullWidth
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: '#f8fafc',
                  '& fieldset': { borderColor: '#e2e8f0' },
                  '&:hover fieldset': { borderColor: '#cbd5e1' },
                  '&.Mui-focused fieldset': { borderColor: '#3b82f6' },
                }
              }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, pt: 1, borderTop: '1px solid rgba(226, 232, 240, 0.8)' }}>
          <Button
            onClick={onClose}
            disabled={loading}
            sx={{
              borderRadius: '10px',
              color: '#64748b',
              fontWeight: 600,
              textTransform: 'none',
              px: 2
            }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            sx={{
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
              textTransform: 'none',
              fontWeight: 600,
              px: 3
            }}
          >
            {loading ? 'Saving...' : (record ? 'Update Record' : 'Create Record')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}



