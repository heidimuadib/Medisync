import { useCallback } from 'react';

export interface Appointment {
  id: string;
  appointmentTime: string;
  appointmentReason?: string;
  doctorName?: string;
}

export interface UseAppointmentFormattingReturn {
  formatAppointmentTime: (appointmentTime: string) => string;
  formatAppointmentDate: (appointmentTime: string) => string;
  formatAppointmentDateTime: (appointmentTime: string) => string;
  isValidAppointmentTime: (appointmentTime: string) => boolean;
  separateAppointments: (appointments: Appointment[]) => {
    upcoming: Appointment[];
    past: Appointment[];
  };
}

export function useAppointmentFormatting(): UseAppointmentFormattingReturn {
  
  const isValidAppointmentTime = useCallback((appointmentTime: string): boolean => {
    try {
      if (!appointmentTime || typeof appointmentTime !== 'string') {
        return false;
      }
      
      const date = new Date(appointmentTime);
      return !isNaN(date.getTime());
    } catch (error) {
      return false;
    }
  }, []);

  const formatAppointmentTime = useCallback((appointmentTime: string): string => {
    try {
      if (!isValidAppointmentTime(appointmentTime)) {
        return 'Invalid time';
      }
      
      const d = new Date(appointmentTime);
      return d.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    } catch (error) {
      console.error('Error formatting appointment time:', error);
      return 'Invalid time';
    }
  }, [isValidAppointmentTime]);

  const formatAppointmentDate = useCallback((appointmentTime: string): string => {
    try {
      if (!isValidAppointmentTime(appointmentTime)) {
        return 'Invalid date';
      }
      
      const d = new Date(appointmentTime);
      return d.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch (error) {
      console.error('Error formatting appointment date:', error);
      return 'Invalid date';
    }
  }, [isValidAppointmentTime]);

  const formatAppointmentDateTime = useCallback((appointmentTime: string): string => {
    try {
      if (!isValidAppointmentTime(appointmentTime)) {
        return 'Invalid date/time';
      }
      
      const d = new Date(appointmentTime);
      return d.toLocaleString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    } catch (error) {
      console.error('Error formatting appointment date/time:', error);
      return 'Invalid date/time';
    }
  }, [isValidAppointmentTime]);

  const separateAppointments = useCallback((appointments: Appointment[]) => {
    const now = new Date();
    const upcoming: Appointment[] = [];
    const past: Appointment[] = [];

    appointments.forEach(appointment => {
      try {
        if (!isValidAppointmentTime(appointment.appointmentTime)) {
          console.warn('Invalid appointment time:', appointment.appointmentTime);
          return;
        }

        const appointmentDate = new Date(appointment.appointmentTime);
        
        if (appointmentDate >= now) {
          upcoming.push(appointment);
        } else {
          past.push(appointment);
        }
      } catch (error) {
        console.error('Error processing appointment:', appointment, error);
      }
    });

    // Sort upcoming by date (earliest first)
    upcoming.sort((a, b) => {
      try {
        return new Date(a.appointmentTime).getTime() - new Date(b.appointmentTime).getTime();
      } catch (error) {
        console.error('Error sorting upcoming appointments:', error);
        return 0;
      }
    });
    
    // Sort past by date (most recent first)
    past.sort((a, b) => {
      try {
        return new Date(b.appointmentTime).getTime() - new Date(a.appointmentTime).getTime();
      } catch (error) {
        console.error('Error sorting past appointments:', error);
        return 0;
      }
    });

    return { upcoming, past };
  }, [isValidAppointmentTime]);

  return {
    formatAppointmentTime,
    formatAppointmentDate,
    formatAppointmentDateTime,
    isValidAppointmentTime,
    separateAppointments
  };
}
