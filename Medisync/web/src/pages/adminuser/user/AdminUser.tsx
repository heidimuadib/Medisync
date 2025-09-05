import React from 'react';
import { Container, Typography, Box, Alert, Grid, Paper } from '@mui/material';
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
    deleteUserMutation,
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

  if (!currentUser || currentUser.role !== 'ADMIN') {
    return (
      <Container>
        <Alert severity="error">Access denied. Only administrators can view this page.</Alert>
      </Container>
    );
  }

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ py: 3 }}>
        <Typography>Loading users...</Typography>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="xl" sx={{ py: 3 }}>
        <Alert severity="error">Error loading users: {error.message}</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      {/* Removed page heading per request */}
      
      <Grid container spacing={3}>
        {/* Toolbar */}
        <Grid item xs={12}>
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
        </Grid>

        {/* User Table/Grid */}
        <Grid item xs={12}>
          <Paper sx={{ p: 2 }}>
            <UserTable
              users={users}
              viewMode={viewMode}
              onEditUser={handleEditUser}
              onDeleteUser={handleDeleteUser}
            />
          </Paper>
        </Grid>
      </Grid>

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
    </Container>
  );
}