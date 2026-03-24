import { useQuery, useQueryClient } from '@tanstack/react-query';
import { appointmentService } from '../services/appointment.service';
import { useAuth } from '../../../context/AuthContext';
import { UserRole } from '../types/appointment.types';
import { useAppointmentSocket } from './useAppointmentSocket';
import { useCallback } from 'react';

/**
 * Hook to get badge counts for navigation icons
 * Specifically checks for approved appointments as requested
 */
export function useAppointmentBadge() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  // Only fetch if user is DOCTOR
  const isDoctor = user?.role === UserRole.DOCTOR || (user as any)?.role === 'DOCTOR';

  const queryKey = ['appointmentBadgeStats', user?.id];

  const { data: stats } = useQuery({
    queryKey,
    queryFn: async () => {
      if (!isDoctor) return null;
      try {
        return await appointmentService.getDoctorAppointmentStats();
      } catch (err) {
        console.error('Error fetching badge stats:', err);
        return null;
      }
    },
    // Refresh every 60 seconds as a fallback, but rely on socket for real-time
    refetchInterval: 60000,
    enabled: !!isDoctor && !!user?.id,
  });

  // Handle socket-triggered refreshes
  const handleRefresh = useCallback(() => {
    if (isDoctor && user?.id) {
      queryClient.invalidateQueries({ queryKey });
    }
  }, [isDoctor, user?.id, queryClient, queryKey]);

  // Subscribe to real-time appointment updates
  useAppointmentSocket(handleRefresh);

  // Return the count of approved appointments
  return stats?.approved || 0;
}
