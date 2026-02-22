import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { queueService, StaffQueueEntry, StaffQueueResponse } from '../../../services/queue.service';
import { useSocket } from '../../../context/SocketContext';

export interface UseAdminQueueFilters {
  status?: string;
  type?: string;
  dateFrom?: string;
  dateTo?: string;
  patientName?: string;
  doctorId?: string;
  doctorName?: string;
  search?: string;
  showPendingOnly?: boolean;
  page?: number;
  limit?: number;
}

export function useAdminQueue(filters: UseAdminQueueFilters = {}) {
  const queryClient = useQueryClient();
  const { socket, isConnected } = useSocket();

  const { data, isLoading, error, refetch } = useQuery<StaffQueueResponse>({
    queryKey: ['admin-queue', filters],
    queryFn: () => queueService.getStaffQueue(filters),
    refetchInterval: 30000, // Refetch every 30 seconds for live updates
  });

  // Listen for real-time socket updates
  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleQueueUpdate = () => {
      console.log('[AdminQueue] Received queue update, refetching...');
      queryClient.invalidateQueries({ queryKey: ['admin-queue'] });
    };

    // Listen for queue updates
    socket.on('queue:updated', handleQueueUpdate); // Doctor room update
    socket.on('queue:global_update', handleQueueUpdate); // Global broadcast

    // Also listen for status changes which might be broadcasted
    socket.on('queue:status_update', handleQueueUpdate);
    socket.on('queue:patient_joined', handleQueueUpdate); // Patient joined (underscore)
    socket.on('queue:patient:joined', handleQueueUpdate); // Patient joined (colon - legacy)
    socket.on('queue:update', handleQueueUpdate); // General update

    // Listen for user activate/deactivate (e.g. doctor deactivated by superadmin)
    socket.on('user:status_changed', handleQueueUpdate);

    return () => {
      socket.off('queue:updated', handleQueueUpdate);
      socket.off('queue:global_update', handleQueueUpdate);
      socket.off('queue:status_update', handleQueueUpdate);
      socket.off('queue:patient_joined', handleQueueUpdate);
      socket.off('queue:patient:joined', handleQueueUpdate);
      socket.off('queue:update', handleQueueUpdate);
      socket.off('user:status_changed', handleQueueUpdate);
    };
  }, [socket, isConnected, queryClient]);

  const createQueueMutation = useMutation({
    mutationFn: queueService.createStaffQueue,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-queue'] });
    },
  });

  // Note: updateStatusMutation and removeQueueMutation are kept for backward compatibility
  // but the actual queue actions use direct service calls

  return {
    queue: data?.queue || [],
    stats: data?.stats,
    pagination: data?.pagination,
    isLoading,
    error,
    refetch,
    createQueue: createQueueMutation.mutateAsync,
    skipQueue: async (queueId: string) => {
      const result = await queueService.skipQueue(queueId);
      queryClient.invalidateQueries({ queryKey: ['admin-queue'] });
      return result;
    },
    startConsultation: async ({ queueId, status, queueType }: { queueId: string; status: string; queueType?: string }) => {
      const result = await queueService.startConsultation(queueId);
      queryClient.invalidateQueries({ queryKey: ['admin-queue'] });
      return result;
    },
    finishConsultation: async (queueId: string) => {
      const result = await queueService.finishConsultation(queueId);
      queryClient.invalidateQueries({ queryKey: ['admin-queue'] });
      return result;
    },
    recallQueue: async (queueId: string) => {
      const result = await queueService.recallQueue(queueId);
      queryClient.invalidateQueries({ queryKey: ['admin-queue'] });
      return result;
    },
    markArrived: async (queueId: string) => {
      const result = await queueService.markArrived(queueId);
      queryClient.invalidateQueries({ queryKey: ['admin-queue'] });
      return result;
    },
    callPatient: async (queueId: string) => {
      const result = await queueService.callPatient(queueId);
      queryClient.invalidateQueries({ queryKey: ['admin-queue'] });
      return result;
    },
    markAsNoShow: async (queueId: string) => {
      const result = await queueService.markAsNoShow(queueId);
      queryClient.invalidateQueries({ queryKey: ['admin-queue'] });
      return result;
    },
    isCreating: createQueueMutation.isPending,
  };
}

