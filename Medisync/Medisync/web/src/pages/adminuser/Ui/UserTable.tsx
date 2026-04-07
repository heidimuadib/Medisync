import React from 'react';
import { TableContainer, Paper, Table, TableHead, TableRow, TableCell, TableBody, Avatar, Typography, Chip, Box, IconButton, Tooltip, Grid } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import PowerSettingsNewIcon from '@mui/icons-material/PowerSettingsNew';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { AdminUser, getRoleColor } from '../logic/useAdminUser';
import UserCard from './UserCard';

interface UserTableProps {
  users: AdminUser[];
  viewMode: 'table' | 'grid';
  onEditUser: (user: AdminUser) => void;
  onDeleteUser: (user: AdminUser) => void;
}

export default function UserTable({ 
  users, 
  viewMode,
  onEditUser, 
  onDeleteUser
}: UserTableProps) {
  // Grid View
  if (viewMode === 'grid') {
    return (
      <Box sx={{ 
        boxShadow: '0 2px 8px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)',
        borderRadius: 3,
        border: '1px solid #e5e7eb',
        bgcolor: 'white',
        p: 3,
        transition: 'all 0.3s ease',
        '&:hover': {
          boxShadow: '0 4px 16px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.06)'
        }
      }}>
        {users.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 6 }}>
            <Typography variant="body1" sx={{ color: '#64748b', fontSize: '1rem' }}>
              No users found
            </Typography>
          </Box>
        ) : (
          <Grid container spacing={2.5}>
            {users.map((user) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={user.id}>
                <UserCard
                  user={user}
                  onEdit={onEditUser}
                  onDelete={onDeleteUser}
                  onView={() => {}}
                />
              </Grid>
            ))}
          </Grid>
        )}
      </Box>
    );
  }

  // Table View
  return (
    <TableContainer 
      component={Paper} 
      sx={{ 
        boxShadow: '0 2px 8px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)',
        borderRadius: 3,
        border: '1px solid #e5e7eb',
        overflow: 'hidden',
        transition: 'all 0.3s ease',
        '&:hover': {
          boxShadow: '0 4px 16px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.06)'
        }
      }}
    >
      <Table>
        <TableHead>
          <TableRow sx={{ 
            bgcolor: 'linear-gradient(135deg, #f0f9ff 0%, #ffffff 100%)',
            background: 'linear-gradient(135deg, #f0f9ff 0%, #ffffff 100%)',
            borderBottom: '2px solid #e5e7eb'
          }}>
            <TableCell sx={{ 
              fontWeight: 700, 
              color: '#0f172a',
              fontSize: '0.875rem',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              py: 2
            }}>
              User
            </TableCell>
            <TableCell sx={{ 
              fontWeight: 700, 
              color: '#0f172a',
              fontSize: '0.875rem',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              py: 2
            }}>
              Email
            </TableCell>
            <TableCell sx={{ 
              fontWeight: 700, 
              color: '#0f172a',
              fontSize: '0.875rem',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              py: 2
            }}>
              Phone
            </TableCell>
            <TableCell sx={{ 
              fontWeight: 700, 
              color: '#0f172a',
              fontSize: '0.875rem',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              py: 2
            }}>
              Role
            </TableCell>
            <TableCell sx={{ 
              fontWeight: 700, 
              color: '#0f172a',
              fontSize: '0.875rem',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              py: 2
            }}>
              Actions
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {users.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} sx={{ textAlign: 'center', py: 6 }}>
                <Typography variant="body1" sx={{ color: '#64748b', fontSize: '1rem' }}>
                  No users found
                </Typography>
              </TableCell>
            </TableRow>
          ) : (
            users.map((user) => (
              <TableRow 
                key={user.id} 
                sx={{ 
                  '&:hover': { 
                    bgcolor: '#f8fafc',
                    transform: 'scale(1.01)',
                    transition: 'all 0.2s ease'
                  },
                  transition: 'all 0.2s ease',
                  borderBottom: '1px solid #f1f5f9'
                }}
              >
                <TableCell sx={{ py: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar sx={{ 
                      bgcolor: getRoleColor(user.role), 
                      width: 40, 
                      height: 40,
                      fontWeight: 600,
                      fontSize: '0.875rem',
                      boxShadow: `0 2px 8px ${getRoleColor(user.role)}40`
                    }}>
                      {user.first_name?.charAt(0)?.toUpperCase() || user.email?.charAt(0)?.toUpperCase() || 'U'}
                    </Avatar>
                    <Typography variant="body2" sx={{ 
                      fontWeight: 600,
                      color: '#0f172a',
                      fontSize: '0.875rem'
                    }}>
                      {user.first_name || ''} {user.middle_name ? `${user.middle_name} ` : ''}{user.last_name || ''}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell sx={{ py: 2 }}>
                  {(user as any).is_walkin ? (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Chip 
                        label="Direct Entry" 
                        size="small" 
                        sx={{ 
                          bgcolor: '#fef3c7', 
                          color: '#92400e', 
                          fontWeight: 700, 
                          fontSize: '0.7rem',
                          height: 22,
                          borderRadius: '6px',
                          border: '1px solid #fde68a'
                        }} 
                      />
                      {user.email && (
                        <Typography variant="body2" sx={{ color: '#475569', fontSize: '0.8rem' }}>
                          {user.email}
                        </Typography>
                      )}
                    </Box>
                  ) : (
                    <Typography variant="body2" sx={{ 
                      color: '#475569',
                      fontSize: '0.875rem'
                    }}>
                      {user.email}
                    </Typography>
                  )}
                </TableCell>
                <TableCell sx={{ py: 2 }}>
                  <Typography variant="body2" sx={{ 
                    color: '#475569',
                    fontSize: '0.875rem'
                  }}>
                    {user.phone || '-'}
                  </Typography>
                </TableCell>
                <TableCell sx={{ py: 2 }}>
                  <Chip 
                    label={user.role} 
                    size="small" 
                    sx={{ 
                      bgcolor: getRoleColor(user.role), 
                      color: 'white', 
                      fontWeight: 600,
                      fontSize: '0.75rem',
                      height: 24,
                      boxShadow: `0 2px 4px ${getRoleColor(user.role)}40`
                    }}
                  />
                </TableCell>
                <TableCell sx={{ py: 2 }}>
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Tooltip title="Edit User" arrow>
                      <IconButton 
                        size="small" 
                        onClick={() => onEditUser(user)}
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
                          onClick={() => onDeleteUser(user)} 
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
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
