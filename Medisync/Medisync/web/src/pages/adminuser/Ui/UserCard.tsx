import React from 'react';
import { Card, CardContent, Box, Typography, Avatar, Chip, IconButton, Tooltip } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import PowerSettingsNewIcon from '@mui/icons-material/PowerSettingsNew';
import EmailIcon from '@mui/icons-material/Email';
import PhoneIcon from '@mui/icons-material/Phone';
import { AdminUser, getRoleColor } from '../logic/useAdminUser';

export default function UserCard({ user, onEdit, onDelete, onView }: {
  user: AdminUser;
  onEdit: (user: AdminUser) => void;
  onDelete: (user: AdminUser) => void;
  onView: (user: AdminUser) => void;
}) {
  return (
    <Card sx={{
      border: '1px solid #e5e7eb',
      borderRadius: 2,
      boxShadow: '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06)',
      transition: 'all 0.3s ease',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      '&:hover': {
        boxShadow: '0 4px 12px rgba(0,0,0,0.12), 0 2px 4px rgba(0,0,0,0.08)',
        transform: 'translateY(-2px)'
      }
    }}>
      <CardContent sx={{ p: 2.5, flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Header with Avatar and Name */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
          <Avatar sx={{ 
            bgcolor: getRoleColor(user.role), 
            width: 56, 
            height: 56,
            fontWeight: 600,
            fontSize: '1.25rem',
            boxShadow: `0 2px 8px ${getRoleColor(user.role)}40`
          }}>
            {user.first_name?.charAt(0)?.toUpperCase() || user.email?.charAt(0)?.toUpperCase() || 'U'}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h6" sx={{ 
              fontWeight: 700,
              fontSize: '1rem',
              color: '#0f172a',
              mb: 0.25,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}>
              {user.first_name || ''} {user.middle_name ? `${user.middle_name} ` : ''}{user.last_name || ''}
            </Typography>
            <Chip 
              label={user.role} 
              size="small" 
              sx={{ 
                bgcolor: getRoleColor(user.role), 
                color: 'white', 
                fontWeight: 600,
                fontSize: '0.7rem',
                height: 20,
                boxShadow: `0 2px 4px ${getRoleColor(user.role)}40`
              }}
            />
            {(user as any).is_walkin && (
              <Chip 
                label="Direct Entry" 
                size="small" 
                sx={{ 
                  bgcolor: '#fef3c7', 
                  color: '#92400e', 
                  fontWeight: 700, 
                  fontSize: '0.65rem',
                  height: 20,
                  ml: 0.5,
                  borderRadius: '6px',
                  border: '1px solid #fde68a'
                }} 
              />
            )}
          </Box>
        </Box>
        
        {/* User Info */}
        <Box sx={{ flex: 1, mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
            <EmailIcon sx={{ fontSize: 16, color: '#64748b' }} />
            <Typography variant="body2" sx={{ 
              color: '#475569',
              fontSize: '0.8125rem',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}>
              {(user as any).is_walkin ? (user.email || 'No Account') : user.email}
            </Typography>
          </Box>
          {user.phone && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <PhoneIcon sx={{ fontSize: 16, color: '#64748b' }} />
              <Typography variant="body2" sx={{ 
                color: '#475569',
                fontSize: '0.8125rem'
              }}>
                {user.phone}
              </Typography>
            </Box>
          )}
        </Box>
        
        {/* Actions */}
        <Box sx={{ 
          display: 'flex', 
          gap: 0.5, 
          justifyContent: 'flex-end',
          pt: 1.5,
          borderTop: '1px solid #f1f5f9'
        }}>
          <Tooltip title="Edit User" arrow>
            <IconButton 
              size="small" 
              onClick={() => onEdit(user)}
              sx={{
                color: '#3b82f6',
                '&:hover': {
                  bgcolor: '#eff6ff',
                  transform: 'scale(1.1)'
                },
                transition: 'all 0.2s ease'
              }}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          {!(user as any).is_walkin && (
            <Tooltip title={user.is_active ? 'Deactivate User' : 'Activate User'} arrow>
              <IconButton 
                size="small" 
                onClick={() => onDelete(user)} 
                sx={{
                  color: user.is_active ? '#ef4444' : '#22c55e',
                  '&:hover': {
                    bgcolor: user.is_active ? '#fef2f2' : '#ecfdf3',
                    transform: 'scale(1.1)'
                  },
                  transition: 'all 0.2s ease'
                }}
              >
                <PowerSettingsNewIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}
