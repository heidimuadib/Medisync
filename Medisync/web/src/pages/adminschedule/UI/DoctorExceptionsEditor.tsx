import React from 'react';
import { Box, Button, Grid, TextField, IconButton, FormControlLabel, Checkbox } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { ExceptionBlock } from '../logic/useScheduleManagement';

interface Props {
  exceptions: ExceptionBlock[];
  onExceptionsChange: (exceptions: ExceptionBlock[]) => void;
  disabled?: boolean;
}

const DoctorExceptionsEditor: React.FC<Props> = ({ exceptions, onExceptionsChange, disabled }) => {
  const handleChange = (idx: number, field: keyof ExceptionBlock, value: any) => {
    const next = [...exceptions];
    (next[idx] as any)[field] = value;
    // If closed, clear times and capacity
    if (field === 'is_closed' && value) {
      next[idx].start_time = undefined;
      next[idx].end_time = undefined;
      next[idx].capacity_per_block = undefined;
    }
    onExceptionsChange(next);
  };
  const handleRemove = (idx: number) => {
    const next = [...exceptions];
    next.splice(idx,1);
    onExceptionsChange(next);
  };
  const handleAdd = () => {
    onExceptionsChange([...exceptions, { exception_date: '', is_closed: false }]);
  };
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {exceptions.map((blk, idx) => (
        <Grid container spacing={1} key={idx} alignItems="center">
          <Grid item xs={12} md={3}>
            <TextField
              label="Date"
              type="date"
              value={blk.exception_date}
              onChange={e => handleChange(idx, 'exception_date', e.target.value)}
              fullWidth
              InputLabelProps={{ shrink: true }}
              disabled={!!disabled}
            />
          </Grid>
          <Grid item xs={12} md={2}>
            <FormControlLabel
              control={<Checkbox checked={!!blk.is_closed} onChange={e => handleChange(idx, 'is_closed', e.target.checked)} disabled={!!disabled} />}
              label="Closed"
            />
          </Grid>
          {!blk.is_closed && (
            <>
              <Grid item xs={12} md={2}>
                <TextField
                  label="Start"
                  type="time"
                  value={blk.start_time || ''}
                  onChange={e => handleChange(idx, 'start_time', e.target.value)}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                  disabled={!!disabled}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <TextField
                  label="End"
                  type="time"
                  value={blk.end_time || ''}
                  onChange={e => handleChange(idx, 'end_time', e.target.value)}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                  disabled={!!disabled}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <TextField
                  label="Capacity"
                  type="number"
                  value={(blk as any).capacity_per_block ?? ''}
                  onChange={e => handleChange(idx, 'capacity_per_block', e.target.value)}
                  fullWidth
                  inputProps={{ min: 1 }}
                  disabled={!!disabled}
                />
              </Grid>
            </>
          )}
          <Grid item xs={12} md={1}>
            <IconButton onClick={() => handleRemove(idx)} color="error" disabled={!!disabled}>
              <DeleteIcon />
            </IconButton>
          </Grid>
        </Grid>
      ))}
      <Box>
        <Button variant="outlined" onClick={handleAdd} disabled={!!disabled}>Add Exception</Button>
      </Box>
    </Box>
  );
};
export default DoctorExceptionsEditor;
