import React from 'react';
import { Typography, Box, Alert, LinearProgress } from '@mui/material';
import { useAuth } from '../../../context/AuthContext';
import { useAdminUser, AdminUser as AdminUserType, CreateUserData } from '../logic/useAdminUser';
import UserToolbar from '../Ui/UserToolbar';
import UserTable from '../Ui/UserTable';
import UserForm from '../Ui/UserForm';
import DeleteUserDialog from '../Ui/DeleteUserDialog';

export default function AdminUserPage() {
  const { user: currentUser } = useAuth();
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
  } = useAdminUser();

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
      bgcolor: '#f8fafc',
      minHeight: '100vh',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      overflow: 'hidden'
    }}>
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
            updateUserMutation.mutate({ userId: selectedUser.id, userData });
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
    </Box>
  );
}