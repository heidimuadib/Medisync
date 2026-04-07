import React from 'react';
import { Box, Button, Typography, FormControl, Select, MenuItem, TextField, IconButton, Tooltip } from '@mui/material';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import { ScheduleBlock } from '../logic/useScheduleManagement';

const WEEKDAY_KEYS: ScheduleBlock['weekday'][] = ['MON','TUE','WED','THU','FRI','SAT','SUN'];

interface Props {
  blocks: ScheduleBlock[];
  onBlocksChange: (blocks: ScheduleBlock[]) => void;
  disabled?: boolean;
}

const textFieldSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '12px',
    bgcolor: 'rgba(255, 255, 255, 0.8)',
    transition: 'all 0.2s',
    '&:hover': {
      bgcolor: 'rgba(255, 255, 255, 1)',
      '& .MuiOutlinedInput-notchedOutline': { borderColor: '#cbd5e1' }
    },
    '&.Mui-focused': {
      bgcolor: '#fff',
      boxShadow: '0 0 0 3px rgba(59, 130, 246, 0.1)',
      '& .MuiOutlinedInput-notchedOutline': { borderColor: '#3b82f6', borderWidth: '2px' }
    }
  },
  '& .MuiOutlinedInput-notchedOutline': { borderColor: '#e2e8f0' },
  '& .MuiInputLabel-root': { fontWeight: 500, color: '#64748b' }
};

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
      {blocks.length === 0 && (
        <Box sx={{ p: 4, textAlign: 'center', bgcolor: '#f8fafc', borderRadius: '16px', border: '1px dashed #cbd5e1' }}>
          <AccessTimeRoundedIcon sx={{ fontSize: 48, color: '#94a3b8', mb: 1 }} />
          <Typography variant="body1" sx={{ color: '#475569', fontWeight: 600 }}>No Weekly Blocks Configured</Typography>
          <Typography variant="body2" sx={{ color: '#94a3b8' }}>Add new blocks to define standard availability.</Typography>
        </Box>
      )}

      {blocks.map((blk, idx) => (
        <Box 
          key={idx} 
          sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 2, 
            p: 1.5,
            px: 2,
            bgcolor: '#f8fafc', 
            border: '1px solid #e2e8f0', 
            borderRadius: '16px',
            flexWrap: { xs: 'wrap', md: 'nowrap' },
            transition: 'all 0.2s',
            '&:hover': {
              bgcolor: '#fff',
              boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
              transform: 'translateY(-1px)'
            }
          }}
        >
          <FormControl sx={{ minWidth: 120, flex: { xs: '1 1 100%', md: '0 0 auto' }, ...textFieldSx }}>
            <Select 
              value={blk.weekday} 
              onChange={e => handleChange(idx, 'weekday', e.target.value)} 
              disabled={!!disabled}
              displayEmpty
            >
              {WEEKDAY_KEYS.map(d => (
                <MenuItem key={d} value={d} sx={{ fontWeight: 600 }}>{d}</MenuItem>
              ))}
            </Select>
          </FormControl>
          
          <Box sx={{ display: 'flex', gap: 2, flex: 1 }}>
            <TextField
              type="time"
              value={blk.start_time}
              onChange={e => handleChange(idx, 'start_time', e.target.value)}
              fullWidth
              disabled={!!disabled}
              sx={textFieldSx}
            />
            <TextField
              type="time"
              value={blk.end_time}
              onChange={e => handleChange(idx, 'end_time', e.target.value)}
              fullWidth
              disabled={!!disabled}
              sx={textFieldSx}
            />
            <TextField
              placeholder="Capacity"
              type="number"
              value={(blk as any).capacity_per_block ?? ''}
              onChange={e => handleChange(idx, 'capacity_per_block', e.target.value)}
              fullWidth
              inputProps={{ min: 1 }}
              disabled={!!disabled}
              sx={textFieldSx}
            />
          </Box>
          
          <Tooltip title="Remove Block" placement="top">
            <IconButton 
              onClick={() => handleRemove(idx)} 
              disabled={!!disabled}
              sx={{ 
                color: '#ef4444', 
                bgcolor: 'rgba(239, 68, 68, 0.1)',
                '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.2)' },
                borderRadius: '10px',
                p: 1.2
              }}
            >
              <DeleteOutlineRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ))}

      <Box sx={{ display: 'flex', justifyContent: 'flex-start', mt: 1 }}>
        <Button 
          variant="outlined" 
          onClick={handleAdd} 
          disabled={!!disabled}
          startIcon={<AddRoundedIcon />}
          sx={{ 
            borderRadius: '12px',
            textTransform: 'none',
            fontWeight: 700,
            color: '#3b82f6',
            borderColor: '#bfdbfe',
            bgcolor: '#eff6ff',
            px: 3,
            py: 1.2,
            transition: 'all 0.2s',
            '&:hover': {
              bgcolor: '#dbeafe',
              borderColor: '#60a5fa'
            }
          }}
        >
          Add New Block
        </Button>
      </Box>
    </Box>
  );
};

export default DoctorScheduleBlocksEditor;
