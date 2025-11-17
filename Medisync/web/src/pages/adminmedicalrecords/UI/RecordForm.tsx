import React, { useEffect, useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, TextField, Button } from '@mui/material';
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
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{record ? 'Edit Record' : 'Add Record'}</DialogTitle>
      <form onSubmit={handleSubmit}>
        <DialogContent>
          <TextField
            label="Chief Complaint"
            value={form.chief_complaint}
            onChange={(e) => setForm(prev => ({ ...prev, chief_complaint: e.target.value }))}
            required
            fullWidth
            sx={{ mb: 2 }}
          />
          <TextField
            label="Diagnosis"
            value={form.diagnosis}
            onChange={(e) => setForm(prev => ({ ...prev, diagnosis: e.target.value }))}
            multiline
            minRows={2}
            fullWidth
            sx={{ mb: 2 }}
          />
          <TextField
            label="Treatment/Prescription"
            value={form.treatment_prescription}
            onChange={(e) => setForm(prev => ({ ...prev, treatment_prescription: e.target.value }))}
            multiline
            minRows={2}
            fullWidth
            sx={{ mb: 2 }}
          />
          <TextField
            label="Lab Requests"
            value={form.lab_requests}
            onChange={(e) => setForm(prev => ({ ...prev, lab_requests: e.target.value }))}
            multiline
            minRows={2}
            fullWidth
            sx={{ mb: 2 }}
          />
          <TextField
            label="Notes"
            value={form.notes}
            onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
            multiline
            minRows={3}
            fullWidth
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={loading}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? 'Saving...' : (record ? 'Update' : 'Create')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}



