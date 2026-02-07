import React, { useMemo, useCallback } from 'react';
// @ts-ignore - types may be missing for react-big-calendar in this setup
import { Calendar, dateFnsLocalizer, ToolbarProps } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { enUS } from 'date-fns/locale';
import { Box, Paper, Typography, Chip } from '@mui/material';
import { AppointmentStatus } from '../../../types/appointment.types';
import 'react-big-calendar/lib/css/react-big-calendar.css';

const locales = {
  'en-US': enUS,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

export interface CalendarAppointment {
  id: string;
  title: string;
  start: Date;
  end: Date;
  allDay?: boolean; // Mark as all-day event
  resource: {
    appointment: any;
    status: AppointmentStatus;
    doctorName?: string;
    patientName?: string;
  };
}

interface AppointmentCalendarProps {
  appointments: any[];
  selectedDate?: Date;
  onDateSelect?: (date: Date) => void;
  onEventSelect?: (appointment: any) => void;
  onNavigate?: (date: Date) => void;
  loading?: boolean;
}

export default function AppointmentCalendar({
  appointments,
  selectedDate = new Date(),
  onDateSelect,
  onEventSelect,
  onNavigate,
  loading = false,
}: AppointmentCalendarProps) {
  // Convert appointments to calendar events
  const events: CalendarAppointment[] = useMemo(() => {
    const mapped = appointments
      .filter((appt) => appt && appt.id)
      .map((appt) => {
        try {
          // Parse appointment date and time
          let appointmentDate: Date;
          if (appt.appointmentDate) {
            appointmentDate = new Date(appt.appointmentDate);
          } else if (appt.start_time) {
            appointmentDate = new Date(appt.start_time);
          } else if (appt.date) {
            appointmentDate = new Date(appt.date);
          } else {
            // Skip if no date available
            return null;
          }

          // Validate date
          if (isNaN(appointmentDate.getTime())) {
            return null;
          }

          // Date-only appointments - no time slots
          // Set as all-day events (start at midnight, end at end of day)
          const startTime = new Date(appointmentDate);
          startTime.setHours(0, 0, 0, 0); // Start of day

          const endTime = new Date(appointmentDate);
          endTime.setHours(23, 59, 59, 999); // End of day

          // Generate title
          let doctorName = 'Unknown Doctor';
          if (appt.doctor) {
            const firstName = appt.doctor.firstName || appt.doctor.first_name || '';
            const lastName = appt.doctor.lastName || appt.doctor.last_name || '';
            doctorName = `${firstName} ${lastName}`.trim() || 'Unknown Doctor';
          } else if (appt.doctor_name) {
            doctorName = appt.doctor_name;
          }

          let patientName = 'Unknown Patient';
          if (appt.patient) {
            const firstName = appt.patient.firstName || appt.patient.first_name || '';
            const lastName = appt.patient.lastName || appt.patient.last_name || '';
            patientName = `${firstName} ${lastName}`.trim() || 'Unknown Patient';
          } else if (appt.patient_name) {
            patientName = appt.patient_name;
          }

          const title = `${patientName} - Dr. ${doctorName}`;

          const event: CalendarAppointment = {
            id: appt.id,
            title,
            start: startTime,
            end: endTime,
            allDay: true, // Mark as all-day event to hide time in week/day views
            resource: {
              appointment: appt,
              status: appt.status || AppointmentStatus.SCHEDULED,
              doctorName,
              patientName,
            },
          };
          return event;
        } catch (error) {
          console.error('Error processing appointment for calendar:', appt, error);
          return null;
        }
      })
      .filter((e): e is CalendarAppointment => e !== null);
    return mapped;
  }, [appointments]);

  const handleSelectSlot = useCallback(
    ({ start }: { start: Date }) => {
      if (onDateSelect) {
        onDateSelect(start);
      }
    },
    [onDateSelect]
  );

  const handleSelectEvent = useCallback(
    (event: CalendarAppointment) => {
      if (onEventSelect) {
        onEventSelect(event.resource.appointment);
      }
    },
    [onEventSelect]
  );

  const eventStyleGetter = (event: CalendarAppointment) => {
    const status = event.resource.status;
    let backgroundColor = '#3B82F6'; // Default blue
    let borderColor = '#2563EB';

    switch (status) {
      case AppointmentStatus.SCHEDULED:
      case AppointmentStatus.APPROVED:
        backgroundColor = '#10B981'; // Green
        borderColor = '#059669';
        break;
      case AppointmentStatus.COMPLETED:
        backgroundColor = '#6366F1'; // Indigo
        borderColor = '#4F46E5';
        break;
      case AppointmentStatus.CANCELLED:
        backgroundColor = '#EF4444'; // Red
        borderColor = '#DC2626';
        break;
      case AppointmentStatus.IN_PROGRESS:
        backgroundColor = '#8B5CF6'; // Purple
        borderColor = '#7C3AED';
        break;
      case AppointmentStatus.PENDING:
        backgroundColor = '#FBBF24'; // Yellow/Amber
        borderColor = '#F59E0B';
        break;
      case AppointmentStatus.REJECTED:
        backgroundColor = '#EF4444'; // Red
        borderColor = '#DC2626';
        break;
    }

    return {
      style: {
        backgroundColor,
        borderColor,
        borderWidth: 2,
        borderRadius: 4,
        color: '#FFFFFF',
        fontSize: '12px',
        fontWeight: 500,
        padding: '2px 4px',
      },
    };
  };

  const CustomToolbar = (toolbar: ToolbarProps) => {
    const goToBack = () => {
      toolbar.onNavigate('PREV');
    };

    const goToNext = () => {
      toolbar.onNavigate('NEXT');
    };

    const goToToday = () => {
      toolbar.onNavigate('TODAY');
    };

    const label = () => {
      return format(toolbar.date, 'MMMM yyyy', { locale: enUS });
    };

    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          p: 2,
          borderBottom: 1,
          borderColor: 'divider',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            {label()}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Chip
            label="Today"
            onClick={goToToday}
            size="small"
            sx={{ cursor: 'pointer' }}
          />
          <Chip
            label="‹"
            onClick={goToBack}
            size="small"
            sx={{ cursor: 'pointer', minWidth: 40 }}
          />
          <Chip
            label="›"
            onClick={goToNext}
            size="small"
            sx={{ cursor: 'pointer', minWidth: 40 }}
          />
        </Box>
      </Box>
    );
  };

  if (loading) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <Typography>Loading calendar...</Typography>
      </Paper>
    );
  }

  return (
    <Paper sx={{
      display: 'flex',
      flexDirection: 'column',
      borderRadius: '24px',
      background: 'rgba(255, 255, 255, 0.8)',
      backdropFilter: 'blur(20px)',
      border: '1px solid rgba(255, 255, 255, 0.5)',
      boxShadow: '0 20px 50px rgba(0,0,0,0.05)',
      overflow: 'hidden'
    }}>
      <Box sx={{ flex: 1, minHeight: '600px', p: 2 }}>
        <Calendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          style={{ height: '600px' }}
          date={selectedDate}
          onSelectSlot={handleSelectSlot}
          onSelectEvent={handleSelectEvent}
          onNavigate={onNavigate}
          selectable
          eventPropGetter={eventStyleGetter}
          components={{
            toolbar: CustomToolbar,
          }}
          messages={{
            next: 'Next',
            previous: 'Previous',
            today: 'Today',
            month: 'Month',
            date: 'Date',
            time: 'Time',
            event: 'Event',
            noEventsInRange: 'No appointments in this range',
          }}
          defaultView="month"
          formats={{
            dayHeaderFormat: (date: Date, culture: string, localizer: any) => localizer.format(date, 'EEEE MMMM d', culture),
            // Remove time from event display since all events are all-day
            eventTimeRangeFormat: () => '', // Hide time in events
          }}
        />
      </Box>
      {/* Legend */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 3,
          p: 2,
          borderTop: '1px solid rgba(226, 232, 240, 0.8)',
          background: 'linear-gradient(180deg, rgba(248,250,252,0.8) 0%, rgba(241,245,249,0.8) 100%)'
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box
            sx={{
              width: 12,
              height: 12,
              borderRadius: '50%',
              bgcolor: '#10B981', // Green for approved
              border: '1px solid #059669',
              boxShadow: '0 0 0 2px rgba(16, 185, 129, 0.2)'
            }}
          />
          <Typography variant="body2" sx={{ fontWeight: 600, color: '#1e293b' }}>
            Approved
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box
            sx={{
              width: 12,
              height: 12,
              borderRadius: '50%',
              bgcolor: '#FBBF24', // Yellow for pending
              border: '1px solid #F59E0B',
              boxShadow: '0 0 0 2px rgba(251, 191, 36, 0.2)'
            }}
          />
          <Typography variant="body2" sx={{ fontWeight: 600, color: '#1e293b' }}>
            Pending
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box
            sx={{
              width: 12,
              height: 12,
              borderRadius: '50%',
              bgcolor: '#EF4444', // Red for cancelled
              border: '1px solid #DC2626',
              boxShadow: '0 0 0 2px rgba(239, 68, 68, 0.2)'
            }}
          />
          <Typography variant="body2" sx={{ fontWeight: 600, color: '#1e293b' }}>
            Cancelled
          </Typography>
        </Box>
      </Box>
    </Paper>
  );
}

