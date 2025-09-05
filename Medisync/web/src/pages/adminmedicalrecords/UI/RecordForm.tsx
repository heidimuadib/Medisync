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
  const [form, setForm] = useState<CreateRecordData>({ title: '', description: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (record) {
      setForm({ title: record.title, description: record.description });
    } else {
      setForm({ title: '', description: '' });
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
            label="Title"
            value={form.title}
            onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
            required
            fullWidth
            sx={{ mb: 2 }}
          />
          <TextField
            label="Description"
            value={form.description}
            onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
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



