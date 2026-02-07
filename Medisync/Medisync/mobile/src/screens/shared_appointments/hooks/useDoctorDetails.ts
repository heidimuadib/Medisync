import { useCallback, useEffect, useState, useMemo } from 'react';
import { appointmentService } from '../services/appointment.service';
import { Doctor } from '../types/appointment.types';
import { useDoctorScheduleQuery } from './useDoctorScheduleQuery';
import { useQueryClient } from '@tanstack/react-query';

export interface DoctorDetailsState {
  doctor: Doctor | null;
  loading: boolean;
  error?: string;
  scheduleBlocks?: Array<{ weekday: string; start_time: string; end_time: string; capacity_per_block?: number }>;
  exceptionBlocks?: Array<{ exception_date: string; is_closed: boolean; reason?: string }>;
}

export const useDoctorDetails = (doctorIdRaw?: string, initialDoctor?: Doctor | null) => {
  const normDoctorId = useMemo(() => {
    return (initialDoctor && (initialDoctor.userId || initialDoctor.id)) || doctorIdRaw;
  }, [initialDoctor?.userId, initialDoctor?.id, doctorIdRaw]);

  const queryClient = useQueryClient();
  const scheduleQuery = useDoctorScheduleQuery(normDoctorId);
  
  const [doctorState, setDoctorState] = useState<Doctor | null>(initialDoctor || null);
  const [fallbackError, setFallbackError] = useState<string | undefined>(undefined);
  const [isLoadingFallback, setIsLoadingFallback] = useState(false);

  useEffect(() => {
    if (scheduleQuery.data?.doctor) {
      setDoctorState(scheduleQuery.data.doctor);
      setFallbackError(undefined);
    } else if (initialDoctor) {
      const currentId = (initialDoctor.userId || initialDoctor.id) as string;
      if (!doctorState || doctorState.id !== currentId) {
        setDoctorState(initialDoctor);
      }
    }
  }, [scheduleQuery.data?.doctor, initialDoctor, doctorState]);

  useEffect(() => {
    if (scheduleQuery.isError && normDoctorId && !doctorState) {
      setIsLoadingFallback(true);
      appointmentService.getAvailableDoctors()
        .then((doctors) => {
          const foundDoctor = doctors.find((x: any) => (x.userId ?? x.id) === normDoctorId) || null;
          if (foundDoctor) {
            setDoctorState(foundDoctor);
            setFallbackError(undefined);
      } else {
            setFallbackError('Doctor not found');
      }
        })
        .catch((err) => {
          setFallbackError(err?.message || 'Failed to load doctor');
        })
        .finally(() => {
          setIsLoadingFallback(false);
        });
    }
  }, [scheduleQuery.isError, normDoctorId, doctorState]);

  const reload = useCallback(async (idProp?: string) => {
    const fetchId = idProp || normDoctorId;
    if (!fetchId) return;
    await queryClient.invalidateQueries({ queryKey: ['doctorSchedule', fetchId] });
  }, [normDoctorId, queryClient]);

  // NEVER return loading=true if we have ANY schedule data (even from cache)
  // This ensures zero flicker - data always takes priority over loading state
  const isLoading = useMemo(() => {
    if (!normDoctorId) return false;
    if (initialDoctor) return false;
    // If we have schedule data from ANY source, never show loading
    if (scheduleQuery.data || scheduleQuery.scheduleBlocks || scheduleQuery.exceptionBlocks) return false;
    return scheduleQuery.isLoading || isLoadingFallback;
  }, [normDoctorId, initialDoctor, scheduleQuery.isLoading, scheduleQuery.data, scheduleQuery.scheduleBlocks, scheduleQuery.exceptionBlocks, isLoadingFallback]);

  const error = useMemo(() => {
    if (scheduleQuery.error) {
      return scheduleQuery.error.message || 'Failed to load doctor schedule';
    }
    if (fallbackError) {
      return fallbackError;
    }
    return undefined;
  }, [scheduleQuery.error, fallbackError]);

  return {
    doctor: doctorState,
    loading: isLoading,
    error,
    scheduleBlocks: scheduleQuery.scheduleBlocks,
    exceptionBlocks: scheduleQuery.exceptionBlocks,
    reload,
  };
};

