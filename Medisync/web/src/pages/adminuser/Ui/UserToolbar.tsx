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
      bgcolor: 'white',
      backdropFilter: 'blur(10px)',
      borderRadius: 2,
      boxShadow: '0 2px 8px rgba(0,0,0,0.08), 0 1px 3px rgba(0,0,0,0.06)',
      border: '1px solid #e5e7eb',
      p: 2,
      transition: 'all 0.3s ease',
      '&:hover': {
        boxShadow: '0 4px 12px rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.08)'
      }
    }}>
      {/* Header Section - Compact */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{
            bgcolor: '#0ea5e9',
            color: 'white',
            borderRadius: 1.5,
            p: 0.75,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 6px rgba(14, 165, 233, 0.25)'
          }}>
            <PeopleIcon sx={{ fontSize: 18 }} />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ 
              fontWeight: 700, 
              color: '#1e293b', 
              fontSize: '1.125rem',
              lineHeight: 1.2,
              mb: 0.25
            }}>
              User Management
            </Typography>
            <Typography variant="caption" sx={{ 
              color: '#64748b', 
              fontWeight: 500,
              fontSize: '0.75rem'
            }}>
              {filteredUsers === totalUsers 
                ? `${totalUsers} ${totalUsers === 1 ? 'user' : 'users'}` 
                : `${filteredUsers} of ${totalUsers} ${totalUsers === 1 ? 'user' : 'users'}`}
            </Typography>
          </Box>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={onCreateUser}
          size="small"
          sx={{
            bgcolor: '#0ea5e9',
            color: 'white',
            py: 0.75,
            px: 2,
            borderRadius: 1.5,
            textTransform: 'none',
            fontWeight: 600,
            fontSize: '0.8125rem',
            boxShadow: '0 2px 6px rgba(14, 165, 233, 0.25)',
            transition: 'all 0.2s ease',
            '&:hover': {
              bgcolor: '#0284c7',
              transform: 'translateY(-1px)',
              boxShadow: '0 4px 10px rgba(14, 165, 233, 0.35)'
            }
          }}
        >
          Add User
        </Button>
      </Box>
      
      {/* Filters Section - Compact */}
      <Box sx={{ 
        display: 'flex', 
        gap: 1.5, 
        alignItems: 'center', 
        flexWrap: 'wrap',
        p: 1.5,
        bgcolor: '#f8fafc',
        borderRadius: 2,
        border: '1px solid #e5e7eb'
      }}>
        <TextField
          placeholder="Search users..."
          value={searchTerm}
          onChange={(e) => onSearch(e.target.value)}
          size="small"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: '#64748b', fontSize: 18 }} />
              </InputAdornment>
            ),
          }}
          sx={{ 
            minWidth: 250,
            flex: 1,
            '& .MuiOutlinedInput-root': {
              bgcolor: 'white',
              borderRadius: 1.5,
              fontSize: '0.875rem',
              '&:hover': {
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: '#0ea5e9'
                }
              },
              '&.Mui-focused': {
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: '#0ea5e9',
                  borderWidth: '2px'
                }
              }
            }
          }}
        />
        
        <FormControl 
          size="small"
          sx={{ 
            minWidth: 140,
            '& .MuiOutlinedInput-root': {
              bgcolor: 'white',
              borderRadius: 1.5,
              fontSize: '0.875rem',
              '&:hover': {
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: '#0ea5e9'
                }
              },
              '&.Mui-focused': {
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: '#0ea5e9',
                  borderWidth: '2px'
                }
              }
            }
          }}
        >
          <InputLabel sx={{ fontWeight: 600, fontSize: '0.875rem' }}>Role</InputLabel>
          <Select
            value={roleFilter}
            label="Role"
            onChange={(e) => onRoleFilter(e.target.value)}
          >
            <MenuItem value="all">All Roles</MenuItem>
            <MenuItem value="ADMIN">Admin</MenuItem>
            <MenuItem value="DOCTOR">Doctor</MenuItem>
            <MenuItem value="PATIENT">Patient</MenuItem>
            <MenuItem value="STAFF">Staff</MenuItem>
          </Select>
        </FormControl>
        
        <ToggleButtonGroup
          value={viewMode}
          exclusive
          onChange={(_, value) => value && onViewModeChange(value)}
          size="small"
          sx={{
            bgcolor: 'white',
            borderRadius: 1.5,
            '& .MuiToggleButton-root': {
              border: '1px solid #e5e7eb',
              borderRadius: 1.5,
              px: 1,
              '&.Mui-selected': {
                bgcolor: '#0ea5e9',
                color: 'white',
                '&:hover': {
                  bgcolor: '#0284c7'
                }
              },
              '&:hover': {
                bgcolor: '#f0f9ff'
              }
            }
          }}
        >
          <ToggleButton value="table">
            <ViewListIcon sx={{ fontSize: 18 }} />
          </ToggleButton>
          <ToggleButton value="grid">
            <ViewModuleIcon sx={{ fontSize: 18 }} />
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>
    </Box>
  );
}
