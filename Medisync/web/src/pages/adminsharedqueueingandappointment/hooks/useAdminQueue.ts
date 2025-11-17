import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queueService, StaffQueueEntry, StaffQueueResponse } from '../../../services/queue.service';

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

  const { data, isLoading, error, refetch } = useQuery<StaffQueueResponse>({
    queryKey: ['admin-queue', filters],
    queryFn: () => queueService.getStaffQueue(filters),
    refetchInterval: 30000, // Refetch every 30 seconds for live updates
  });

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

