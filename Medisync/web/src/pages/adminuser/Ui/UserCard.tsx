import React from 'react';
import { Card, CardContent, Box, Typography, Avatar, Chip, IconButton, Tooltip } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { AdminUser, getRoleColor } from '../logic/useAdminUser';

export default function UserCard({ user, onEdit, onDelete, onView }: {
  user: AdminUser;
  onEdit: (user: AdminUser) => void;
  onDelete: (user: AdminUser) => void;
  onView: (user: AdminUser) => void;
}) {
  return (
    <Card className="border border-slate-200 hover:shadow-lg transition-all duration-200 hover:-translate-y-1">
      <CardContent className="p-4">
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
          <Avatar sx={{ bgcolor: getRoleColor(user.role), width: 48, height: 48 }}>
            {user.first_name.charAt(0)}
          </Avatar>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {user.first_name} {user.last_name}
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              {user.email}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="View Details">
              <IconButton size="small" onClick={() => onView(user)}>
                <VisibilityIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Edit User">
              <IconButton size="small" onClick={() => onEdit(user)}>
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Delete User">
              <IconButton size="small" onClick={() => onDelete(user)} color="error">
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
          <Chip 
            label={user.role} 
            size="small" 
            sx={{ bgcolor: getRoleColor(user.role), color: 'white', fontWeight: 500 }}
          />
        </Box>
      </CardContent>
    </Card>
  );
}
