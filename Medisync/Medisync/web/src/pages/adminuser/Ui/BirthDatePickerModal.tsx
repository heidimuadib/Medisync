import React, { useEffect, useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Grid, FormControl, InputLabel, Select, MenuItem, Button } from '@mui/material';

interface Props {
  open: boolean;
  value?: string; // YYYY-MM-DD
  onChange: (dateIso: string) => void;
  onClose: () => void;
}

const BirthDatePickerModal: React.FC<Props> = ({ open, value, onChange, onClose }) => {
  const [year, setYear] = useState<string>('');
  const [month, setMonth] = useState<string>('');
  const [day, setDay] = useState<string>('');

  const years = Array.from({ length: 120 }, (_, i) => (new Date().getFullYear() - i).toString());
  const months = Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, '0'));
  const days = Array.from({ length: 31 }, (_, i) => (i + 1).toString().padStart(2, '0'));

  useEffect(() => {
    if (!open) return;
    if (value) {
      const d = new Date(value);
      if (!isNaN(d.getTime())) {
        setYear(d.getFullYear().toString());
        setMonth((d.getMonth() + 1).toString().padStart(2, '0'));
        setDay(d.getDate().toString().padStart(2, '0'));
        return;
      }
    }
    const now = new Date();
    setYear(now.getFullYear().toString());
    setMonth((now.getMonth() + 1).toString().padStart(2, '0'));
    setDay(now.getDate().toString().padStart(2, '0'));
  }, [open, value]);

  const confirm = () => {
    const y = year || '2000';
    const m = month || '01';
    const d = day || '01';
    onChange(`${y}-${m}-${d}`);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Select Birth Date</DialogTitle>
      <DialogContent>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth>
              <InputLabel>Year</InputLabel>
              <Select label="Year" value={year} onChange={(e) => setYear(e.target.value as string)}>
                {years.map(y => (
                  <MenuItem key={y} value={y}>{y}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth>
              <InputLabel>Month</InputLabel>
              <Select label="Month" value={month} onChange={(e) => setMonth(e.target.value as string)}>
                {months.map(m => (
                  <MenuItem key={m} value={m}>{m}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth>
              <InputLabel>Day</InputLabel>
              <Select label="Day" value={day} onChange={(e) => setDay(e.target.value as string)}>
                {days.map(d => (
                  <MenuItem key={d} value={d}>{d}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={confirm}>Confirm</Button>
      </DialogActions>
    </Dialog>
  );
};

export default BirthDatePickerModal;

