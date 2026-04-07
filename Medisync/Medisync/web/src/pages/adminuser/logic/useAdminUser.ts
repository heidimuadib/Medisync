import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../../services/api';

export interface AdminUser {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  middle_name?: string;
  phone?: string;
  role: 'ADMIN' | 'DOCTOR' | 'PATIENT' | 'STAFF' | 'INVENTORY_ADMIN' | 'POS_ADMIN';
  is_active: boolean;
  created_at: string;
  updated_at: string;
  assigned_doctor_id?: string | null;
  ptr?: string;
  is_walkin?: boolean;
  patient_id?: string | null;
  relationship_to_user?: string | null;
}

export interface CreateUserData {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: 'ADMIN' | 'DOCTOR' | 'PATIENT' | 'STAFF' | 'INVENTORY_ADMIN' | 'POS_ADMIN';
  assigned_doctor_id?: string;
  ptr?: string;
}

export interface UpdateUserData {
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: 'ADMIN' | 'DOCTOR' | 'PATIENT' | 'STAFF' | 'INVENTORY_ADMIN' | 'POS_ADMIN';
  assigned_doctor_id?: string;
  ptr?: string;
}

export function useAdminUser({ onSuccess }: { onSuccess?: (message: string) => void } = {}) {
  const queryClient = useQueryClient();
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');

  // Fetch users query
  const { data: allUsers = [], isLoading: loading, error } = useQuery<AdminUser[]>({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const { data } = await api.get<AdminUser[]>('/admin/users');
      return data || [];
    },
  });

  // Filter users based on search term and role filter
  // Remove duplicates by id first
  const uniqueUsers = Array.from(
    new Map(allUsers.map((user: AdminUser) => [user.id, user])).values()
  );
  
  const users = uniqueUsers.filter((user: AdminUser) => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = searchTerm === '' || 
      user.first_name?.toLowerCase().includes(searchLower) ||
      user.last_name?.toLowerCase().includes(searchLower) ||
      user.middle_name?.toLowerCase().includes(searchLower) ||
      user.email?.toLowerCase().includes(searchLower) ||
      user.phone?.toLowerCase().includes(searchLower);
    
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    
    return matchesSearch && matchesRole;
  });

  // Create user mutation
  const createUserMutation = useMutation({
    mutationFn: async (userData: CreateUserData) => {
      const { data } = await api.post('/admin/users', userData);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setIsFormOpen(false);
      setSelectedUser(null);
      if (onSuccess) onSuccess('User registered successfully!');
    },
  });

  // Update user mutation
  const updateUserMutation = useMutation({
    mutationFn: async ({ userId, userData }: { userId: string; userData: UpdateUserData }) => {
      const { data } = await api.put(`/admin/users/${userId}`, userData);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setIsFormOpen(false);
      setSelectedUser(null);
      if (onSuccess) onSuccess('User updated successfully!');
    },
  });

  // Toggle user active status mutation
  const setUserActiveStatusMutation = useMutation({
    mutationFn: async ({ userId, is_active }: { userId: string; is_active: boolean }) => {
      const { data } = await api.patch(`/admin/users/${userId}/active`, { is_active });
      return data;
    },
    onSuccess: (data: any, variables: any) => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setIsDeleteDialogOpen(false);
      setSelectedUser(null);
      if (onSuccess) onSuccess(`User ${variables.is_active ? 'activated' : 'deactivated'} successfully!`);
    },
  });

  // Handlers
  const handleCreateUser = useCallback(() => {
    setSelectedUser(null);
    setIsFormOpen(true);
  }, []);

  const handleEditUser = useCallback(async (user: AdminUser) => {
    // Open immediately with what we have
    setSelectedUser(user);
    setIsFormOpen(true);

    // Walk-in patients don't have a users table entry, nothing more to fetch
    if (user.is_walkin) {
      return;
    }

    try {
      // Fetch fresh, more detailed user data in the background
      const { data } = await api.get(`/admin/users/${user.id}`);
      // Update once fetched
      setSelectedUser({ ...data, is_walkin: false });
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  }, []);

  const handleDeleteUser = useCallback((user: AdminUser) => {
    setSelectedUser(user);
    setIsDeleteDialogOpen(true);
  }, []);

  const handleCloseForm = useCallback(() => {
    setIsFormOpen(false);
    setSelectedUser(null);
  }, []);

  const handleCloseDeleteDialog = useCallback(() => {
    setIsDeleteDialogOpen(false);
    setSelectedUser(null);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (selectedUser) {
      setUserActiveStatusMutation.mutate({
        userId: selectedUser.id,
        is_active: !selectedUser.is_active,
      });
    }
  }, [selectedUser, setUserActiveStatusMutation]);

  const handleSearch = useCallback((term: string) => {
    setSearchTerm(term);
  }, []);

  const handleRoleFilter = useCallback((role: string) => {
    setRoleFilter(role);
  }, []);


  const handleViewModeChange = useCallback((mode: 'table' | 'grid') => {
    setViewMode(mode);
  }, []);

  return {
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
    setUserActiveStatusMutation,
    handleCreateUser,
    handleEditUser,
    handleDeleteUser,
    handleCloseForm,
    handleCloseDeleteDialog,
    handleConfirmDelete,
    handleSearch,
    handleRoleFilter,
    handleViewModeChange,
  };
}

export function getRoleColor(role: string): string {
  switch (role) {
    case 'ADMIN': return '#ef4444';
    case 'INVENTORY_ADMIN': return '#3b82f6';
    case 'POS_ADMIN': return '#8b5cf6';
    case 'DOCTOR': return '#10b981';
    case 'PATIENT': return '#3b82f6';
    case 'STAFF': return '#8b5cf6';
    default: return '#64748b';
  }
}

export function getRoleChipColor(role: string): string {
  switch (role) {
    case 'ADMIN': return '#ef4444';
    case 'INVENTORY_ADMIN': return '#2563eb';
    case 'POS_ADMIN': return '#7c3aed';
    case 'DOCTOR': return '#10b981';
    case 'PATIENT': return '#3b82f6';
    case 'STAFF': return '#8b5cf6';
    default: return '#64748b';
  }
}
