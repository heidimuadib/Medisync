import React from 'react';
import { Box, IconButton, TextField, InputAdornment, Typography, Switch, Badge } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import NotificationsIcon from '@mui/icons-material/Notifications';

interface TopBarProps {
  onSearch?: (q: string) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  notifications?: number;
}

export default function TopBar({ onSearch, darkMode, onToggleDarkMode, notifications = 0 }: TopBarProps) {
  const [q, setQ] = React.useState('');

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setQ(v);
    onSearch && onSearch(v);
  };

  return (
    <Box sx={{
      position: 'sticky',
      top: 0,
      zIndex: 10,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 2,
      p: 2,
      borderRadius: 3,
      border: '1px solid rgba(255,255,255,0.25)',
      bgcolor: 'rgba(255,255,255,0.25)',
      backdropFilter: 'blur(20px)',
      boxShadow: '0 8px 32px rgba(59,130,246,0.25)',
    }}>
      <Typography sx={{ fontWeight: 800, letterSpacing: '-0.02em', color: '#0f172a' }}>
        Inventory Dashboard
      </Typography>
      <TextField
        placeholder="Search products, suppliers..."
        value={q}
        onChange={handleSearch}
        size="small"
        sx={{
          minWidth: 360,
          '& .MuiOutlinedInput-root': {
            borderRadius: 3,
            bgcolor: 'rgba(255,255,255,0.5)',
          }
        }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon sx={{ color: '#64748b' }} />
            </InputAdornment>
          )
        }}
      />
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography sx={{ color: '#64748b', mr: 0.5 }}>Dark</Typography>
        <Switch checked={darkMode} onChange={onToggleDarkMode} />
        <IconButton>
          <Badge color="primary" variant={notifications ? 'standard' : 'dot'} badgeContent={notifications || undefined}>
            <NotificationsIcon />
          </Badge>
        </IconButton>
      </Box>
    </Box>
  );
}


