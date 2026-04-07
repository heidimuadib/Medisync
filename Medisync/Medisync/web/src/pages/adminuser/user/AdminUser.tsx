import React, { useState } from 'react';
import { Typography, Box, Alert, LinearProgress, Snackbar } from '@mui/material';
import { useAuth } from '../../../context/AuthContext';
import { useAdminUser, AdminUser as AdminUserType, CreateUserData } from '../logic/useAdminUser';
import { useAdminDoctors } from '../../adminsharedqueueingandappointment/hooks/useAdminDoctors';
import { useQueryClient } from '@tanstack/react-query';
import api from '../../../services/api';
import UserToolbar from '../Ui/UserToolbar';
import UserTable from '../Ui/UserTable';
import UserForm from '../Ui/UserForm';
import DeleteUserDialog from '../Ui/DeleteUserDialog';

export default function AdminUserPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  
  // Pre-fetch doctors so the UserForm opens instantly
  useAdminDoctors();

  const {
    users,
    allUsers,
    loading,
    error,
    selectedUser,
    isFormOpen,
    isDeleteDialogOpen,
    viewMode,
    searchTerm,
    roleFilter,
    createUserMutation,
    updateUserMutation,
    handleCreateUser,
    handleEditUser,
    handleDeleteUser,
    handleCloseForm,
    handleCloseDeleteDialog,
    handleConfirmDelete,
    handleSearch,
    handleRoleFilter,
    handleViewModeChange
  } = useAdminUser({
    onSuccess: (message) => setSnackbar({ open: true, message, severity: 'success' })
  });

  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });

  if (!currentUser || (currentUser.role !== 'ADMIN' && currentUser.role !== 'SUPERADMIN')) {
    return (
      <Box sx={{ width: '100%', p: 3 }}>
        <Alert severity="error">Access denied. Only administrators can view this page.</Alert>
      </Box>
    );
  }

  if (loading) {
    return (
      <Box sx={{ width: '100%', p: 3 }}>
        <LinearProgress />
        <Typography variant="h6" sx={{ mt: 2 }}>Loading users...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ width: '100%', p: 3 }}>
        <Alert severity="error">Error loading users: {error.message}</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{
      background: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%)',
      minHeight: '100vh',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      overflow: 'hidden',
      fontFamily: "'Outfit', 'Inter', sans-serif"
    }}>
      {/* Modern Background Effects */}
      <Box sx={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
        <style>{`
          @keyframes slide {
            0% { transform: translate(0, 0); }
            100% { transform: translate(40px, 40px); }
          }
          @keyframes breathe {
            0%, 100% { transform: scale(1); opacity: 0.12; }
            50% { transform: scale(1.1); opacity: 0.2; }
          }
        `}</style>
        <Box sx={{ 
          position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
          opacity: 0.08,
          backgroundImage: 'radial-gradient(#3b82f6 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          animation: 'slide 60s linear infinite'
        }} />
        <Box sx={{ 
          position: 'absolute', top: '-10%', left: '-5%', width: '50%', height: '50%', 
          borderRadius: '50%', background: 'radial-gradient(circle, rgba(59,130,246,0.25) 0%, transparent 70%)', 
          filter: 'blur(80px)', animation: 'breathe 15s infinite ease-in-out' 
        }} />
        <Box sx={{ 
          position: 'absolute', bottom: '-10%', right: '-5%', width: '50%', height: '50%', 
          borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)', 
          filter: 'blur(80px)', animation: 'breathe 18s infinite ease-in-out reverse' 
        }} />
      </Box>
      {/* Fixed Header - Not Scrollable */}
      <Box sx={{
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        mx: 3,
        mt: 2,
        mb: 1.5,
        flexShrink: 0
      }}>
        <UserToolbar
          searchTerm={searchTerm}
          roleFilter={roleFilter}
          viewMode={viewMode}
          totalUsers={allUsers.length}
          filteredUsers={users.length}
          onSearch={handleSearch}
          onRoleFilter={handleRoleFilter}
          onViewModeChange={handleViewModeChange}
          onCreateUser={handleCreateUser}
        />
      </Box>

      {/* Scrollable Content Area */}
      <Box sx={{
        flex: 1,
        overflowY: 'auto',
        '&::-webkit-scrollbar': { display: 'none' },
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
        overflowX: 'hidden',
        px: 3,
        pb: 3,
        minHeight: 0
      }}>
        <UserTable
          users={users as AdminUserType[]}
          viewMode={viewMode}
          onEditUser={handleEditUser}
          onDeleteUser={handleDeleteUser}
        />
      </Box>

      {/* User Form Dialog */}
      <UserForm
        open={isFormOpen}
        user={selectedUser}
        isEditing={!!selectedUser}
        onClose={handleCloseForm}
        onSubmit={async (userData) => {
          if (selectedUser) {
            if ((selectedUser as any).is_walkin && (selectedUser as any).patient_id) {
              // Walk-in patient: update directly in patients table
              await api.put(`/admin/patients/walkin/${(selectedUser as any).patient_id}`, userData);
              setSnackbar({ open: true, message: 'Direct Entry profile updated successfully!', severity: 'success' });
              handleCloseForm();
              queryClient.invalidateQueries({ queryKey: ['admin-users'] });
            } else {
              updateUserMutation.mutate({ userId: selectedUser.id, userData });
            }
          } else {
            createUserMutation.mutate(userData as CreateUserData);
          }
        }}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteUserDialog
        open={isDeleteDialogOpen}
        user={selectedUser}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleConfirmDelete}
      />

      {/* Toast Notification */}
      <Snackbar 
        open={snackbar.open} 
        autoHideDuration={4000} 
        onClose={() => setSnackbar((prev: any) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert 
          onClose={() => setSnackbar((prev: any) => ({ ...prev, open: false }))} 
          severity={snackbar.severity} 
          variant="filled"
          sx={{ width: '100%', borderRadius: '12px', fontWeight: 600 }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}