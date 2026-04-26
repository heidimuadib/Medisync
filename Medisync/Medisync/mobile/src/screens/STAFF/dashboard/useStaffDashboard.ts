import { useMemo } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import { useStaffAppointments } from '../../shared_appointments/hooks/useAppointments';
import { useStaffQueue } from '../../shared_queueing/hooks/useQueue';
import dayjs from 'dayjs';

export const useStaffDashboard = () => {
  const navigation = useNavigation() as any;
  const { user } = useAuth();
  
  // Use specialized staff hooks
  const { appointments, loading: appointmentsLoading } = useStaffAppointments();
  const { queue, loading: queueLoading } = useStaffQueue();

  // Calculate today's stats
  const stats = useMemo(() => {
    const today = dayjs().startOf('day');
    
    const todaysAppointments = (appointments || []).filter((apt: any) => 
      dayjs(apt.appointmentDate).isSame(today, 'day')
    );

    const pendingAppointments = todaysAppointments.filter((apt: any) => apt.status === 'PENDING');
    const approvedAppointments = todaysAppointments.filter((apt: any) => apt.status === 'APPROVED');

    const waitingInQueue = (queue || []).filter((item: any) => item.status === 'WAITING' || item.status === 'ARRIVED').length;
    const servingInQueue = (queue || []).filter((item: any) => item.status === 'SERVING' || item.status === 'CALLING').length;

    return {
      todaysAppointmentsCount: todaysAppointments.length,
      pendingAppointmentsCount: pendingAppointments.length,
      approvedAppointmentsCount: approvedAppointments.length,
      waitingInQueue,
      servingInQueue,
      totalQueue: (queue || []).length
    };
  }, [appointments, queue]);

  const handleViewQueue = () => navigation.navigate('Queue');
  const handleViewAppointments = () => navigation.navigate('Appointments');
  const handleViewPatients = () => navigation.navigate('Patients');
  const handleProfilePress = () => navigation.navigate('Profile');

  return {
    user,
    stats,
    isLoading: appointmentsLoading || queueLoading,
    handleViewQueue,
    handleViewAppointments,
    handleViewPatients,
    handleProfilePress,
  };
};
