import React from 'react';
import { Box, Typography, Button, Paper, TextField, InputAdornment, FormControl, InputLabel, Select, MenuItem, ToggleButton, ToggleButtonGroup } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import ViewListIcon from '@mui/icons-material/ViewList';
import ViewModuleIcon from '@mui/icons-material/ViewModule';
import PeopleIcon from '@mui/icons-material/People';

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
    <Box sx={{
      bgcolor: 'rgba(255, 255, 255, 0.7)',
      backdropFilter: 'blur(24px) saturate(180%)',
      borderRadius: '24px',
      boxShadow: '0 12px 30px -10px rgba(0, 0, 0, 0.08), 0 4px 12px -5px rgba(0, 0, 0, 0.03)',
      border: '1px solid rgba(255, 255, 255, 0.5)',
      p: 3,
      transition: 'all 0.3s ease',
      fontFamily: "'Outfit', 'Inter', sans-serif",
      display: 'flex',
      flexDirection: 'column',
      gap: 2.5
    }}>
      {/* Header Section */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
          <Box sx={{
            width: 52,
            height: 52,
            bgcolor: '#3b82f6',
            color: 'white',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 16px -4px rgba(59, 130, 246, 0.4)'
          }}>
            <PeopleIcon sx={{ fontSize: 28 }} />
          </Box>
          <Box>
            <Typography variant="h4" sx={{ 
              fontWeight: 900, 
              color: '#0f172a', 
              letterSpacing: '-0.04em',
              fontFamily: "'Outfit', 'Inter', sans-serif",
              fontSize: { xs: '1.5rem', md: '1.875rem' }
            }}>
              User Management
            </Typography>
            <Typography variant="body2" sx={{ 
              color: '#64748b', 
              fontWeight: 600,
              display: 'flex', 
              alignItems: 'center', 
              gap: 1,
              mt: 0.2,
              fontFamily: "'Outfit', 'Inter', sans-serif"
            }}>
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#10b981' }} />
              {filteredUsers === totalUsers 
                ? `${totalUsers} ${totalUsers === 1 ? 'user' : 'users'} total` 
                : `${filteredUsers} of ${totalUsers} ${totalUsers === 1 ? 'user' : 'users'}`}
            </Typography>
          </Box>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={onCreateUser}
          sx={{
            bgcolor: '#0f172a',
            color: 'white',
            textTransform: 'none',
            fontWeight: 700,
            px: 3,
            borderRadius: '12px',
            height: 44,
            fontFamily: "'Outfit', 'Inter', sans-serif",
            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)',
            transition: 'all 0.2s ease',
            '&:hover': {
              bgcolor: '#1e293b',
              boxShadow: '0 6px 16px rgba(15, 23, 42, 0.3)'
            }
          }}
        >
          Add User
        </Button>
      </Box>
      
      {/* Filters Section */}
      <Box sx={{ 
        display: 'flex', 
        gap: 2, 
        alignItems: 'center', 
        flexWrap: 'wrap'
      }}>
        <TextField
          placeholder="Search users..."
          value={searchTerm}
          onChange={(e) => onSearch(e.target.value)}
          size="small"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: '#64748b', fontSize: 20 }} />
              </InputAdornment>
            ),
          }}
          sx={{ 
            minWidth: 280,
            flex: 1,
            '& .MuiOutlinedInput-root': {
              bgcolor: 'white',
              borderRadius: '10px',
              fontFamily: "'Outfit', 'Inter', sans-serif",
              '& fieldset': { borderColor: 'rgba(0,0,0,0.08)' },
              '&:hover fieldset': { borderColor: 'rgba(0,0,0,0.15)' },
              '&.Mui-focused fieldset': { borderColor: '#3b82f6', borderWidth: '1px' },
            }
          }}
        />
        
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel sx={{ fontFamily: "'Outfit', sans-serif" }}>Role</InputLabel>
          <Select
            value={roleFilter}
            label="Role"
            onChange={(e) => onRoleFilter(e.target.value)}
            sx={{ 
              bgcolor: 'white', 
              borderRadius: '10px',
              fontFamily: "'Outfit', sans-serif",
              '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(0,0,0,0.08)' },
              '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(0,0,0,0.15)' },
            }}
          >
            <MenuItem value="all">All Roles</MenuItem>
            <MenuItem value="DOCTOR">Doctor</MenuItem>
            <MenuItem value="PATIENT">Patient</MenuItem>
            <MenuItem value="STAFF">Staff</MenuItem>
            <MenuItem value="POS_ADMIN">POS Admin</MenuItem>
            <MenuItem value="INVENTORY_ADMIN">Inventory Admin</MenuItem>
          </Select>
        </FormControl>
        
        <ToggleButtonGroup
          value={viewMode}
          exclusive
          onChange={(_, value) => value && onViewModeChange(value)}
          size="small"
          sx={{
            bgcolor: 'white',
            borderRadius: '10px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            '& .MuiToggleButton-root': {
              border: '1px solid rgba(0,0,0,0.08)',
              px: { xs: 1.5, md: 2 },
              '&.Mui-selected': {
                bgcolor: '#eff6ff',
                color: '#3b82f6',
                borderColor: 'rgba(59,130,246,0.5)',
                '&:hover': { bgcolor: '#e0f2fe' }
              },
              '&:hover': { bgcolor: '#f8fafc' }
            }
          }}
        >
          <ToggleButton value="table">
            <ViewListIcon sx={{ fontSize: 20 }} />
          </ToggleButton>
          <ToggleButton value="grid">
            <ViewModuleIcon sx={{ fontSize: 20 }} />
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>
    </Box>
  );
}
