import React from 'react';
import { Box, Typography, Button, Paper, TextField, InputAdornment, FormControl, InputLabel, Select, MenuItem, ToggleButton, ToggleButtonGroup } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import ViewListIcon from '@mui/icons-material/ViewList';
import ViewModuleIcon from '@mui/icons-material/ViewModule';

interface UserToolbarProps {
  searchTerm: string;
  roleFilter: string;
  viewMode: 'table' | 'grid';
  totalUsers: number;
  filteredUsers: number;
  onSearch: (term: string) => void;
  onRoleFilter: (role: string) => void;
  onViewModeChange: (mode: 'table' | 'grid') => void;
  onCreateUser: () => void;
}

export default function UserToolbar({ 
  searchTerm,
  roleFilter,
  viewMode,
  totalUsers,
  filteredUsers,
  onSearch,
  onRoleFilter,
  onViewModeChange,
  onCreateUser
}: UserToolbarProps) {
  return (
    <Paper elevation={1} sx={{ p: 3, mb: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 600 }}>
            User Management
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748b', mt: 0.5 }}>
            {filteredUsers === totalUsers 
              ? `${totalUsers} users` 
              : `${filteredUsers} of ${totalUsers} users`}
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={onCreateUser}
        >
          Add User
        </Button>
      </Box>
      
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
        <TextField
          placeholder="Search users..."
          value={searchTerm}
          onChange={(e) => onSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
          sx={{ minWidth: 300 }}
        />
        
        <FormControl sx={{ minWidth: 120 }}>
          <InputLabel>Role</InputLabel>
          <Select
            value={roleFilter}
            label="Role"
            onChange={(e) => onRoleFilter(e.target.value)}
          >
            <MenuItem value="all">All Roles</MenuItem>
            <MenuItem value="ADMIN">Admin</MenuItem>
            <MenuItem value="DOCTOR">Doctor</MenuItem>
            <MenuItem value="PATIENT">Patient</MenuItem>
          </Select>
        </FormControl>
        
        <ToggleButtonGroup
          value={viewMode}
          exclusive
          onChange={(_, value) => value && onViewModeChange(value)}
          size="small"
        >
          <ToggleButton value="table">
            <ViewListIcon />
          </ToggleButton>
          <ToggleButton value="grid">
            <ViewModuleIcon />
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>
    </Paper>
  );
}
