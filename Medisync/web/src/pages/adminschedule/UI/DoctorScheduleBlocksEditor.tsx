import React from 'react';
import { Box, Button, Grid, FormControl, InputLabel, Select, MenuItem, TextField, IconButton } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { ScheduleBlock } from '../logic/useScheduleManagement';

const WEEKDAY_KEYS: ScheduleBlock['weekday'][] = ['MON','TUE','WED','THU','FRI','SAT','SUN'];

interface Props {
  blocks: ScheduleBlock[];
  onBlocksChange: (blocks: ScheduleBlock[]) => void;
  disabled?: boolean;
}

const DoctorScheduleBlocksEditor: React.FC<Props> = ({ blocks, onBlocksChange, disabled }) => {
  const handleChange = (idx: number, field: keyof ScheduleBlock, value: any) => {
    const next = [...blocks];
    (next[idx] as any)[field] = value;
    onBlocksChange(next);
  };
  const handleRemove = (idx: number) => {
    const next = [...blocks];
    next.splice(idx,1);
    onBlocksChange(next);
  };
  const handleAdd = () => {
    onBlocksChange([...blocks, { weekday: 'MON', start_time: '', end_time: '' }]);
  };
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {blocks.map((blk, idx) => (
        <Grid container spacing={1} key={idx} alignItems="center">
          <Grid item xs={12} md={2}>
            <FormControl fullWidth>
              <InputLabel>Weekday</InputLabel>
              <Select label="Weekday" value={blk.weekday} onChange={e => handleChange(idx, 'weekday', e.target.value)} disabled={!!disabled}>
                {WEEKDAY_KEYS.map(d => (
                  <MenuItem key={d} value={d}>{d}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              label="Start"
              type="time"
              value={blk.start_time}
              onChange={e => handleChange(idx, 'start_time', e.target.value)}
              fullWidth
              InputLabelProps={{ shrink: true }}
              disabled={!!disabled}
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              label="End"
              type="time"
              value={blk.end_time}
              onChange={e => handleChange(idx, 'end_time', e.target.value)}
              fullWidth
              InputLabelProps={{ shrink: true }}
              disabled={!!disabled}
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              label="Capacity (optional)"
              type="number"
              value={(blk as any).capacity_per_block ?? ''}
              onChange={e => handleChange(idx, 'capacity_per_block', e.target.value)}
              fullWidth
              inputProps={{ min: 1 }}
              disabled={!!disabled}
            />
          </Grid>
          <Grid item xs={12} md={1}>
            <IconButton onClick={() => handleRemove(idx)} color="error" disabled={!!disabled}>
              <DeleteIcon />
            </IconButton>
          </Grid>
        </Grid>
      ))}
      <Box>
        <Button variant="outlined" onClick={handleAdd} disabled={!!disabled}>Add Block</Button>
      </Box>
    </Box>
  );
};
export default DoctorScheduleBlocksEditor;
