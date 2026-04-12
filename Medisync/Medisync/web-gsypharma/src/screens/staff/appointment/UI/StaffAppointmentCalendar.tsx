import React, { useMemo, useState } from 'react';
import { Box, Typography, Stack, IconButton, alpha, useTheme, Avatar } from '@mui/material';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MONTH_NAMES } from '../brain/appointmentTypes';
import type { Appointment } from '../brain/appointmentTypes';
import { STATUS_CONFIG } from './StaffAppointmentStyles';
import { StaffAppointmentMultiModal } from './StaffAppointmentMultiModal';

interface Props {
  calMonth: number;
  setCalMonth: (m: number) => void;
  calYear: number;
  setCalYear: (y: number) => void;
  appointments: Appointment[];
  onOpenDetail: (apt: Appointment) => void;
  glassCard: any;
  subtle: (o: number) => string;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const StaffAppointmentCalendar: React.FC<Props> = ({
  calMonth, setCalMonth, calYear, setCalYear, appointments, onOpenDetail, glassCard, subtle
}) => {
  const theme = useTheme();
  const [selectedDayForMulti, setSelectedDayForMulti] = useState<number | null>(null);

  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const calendarData = useMemo(() => {
    const map: Record<number, Appointment[]> = {};
    const monthPrefix = `${calYear}-${String(calMonth + 1).padStart(2, '0')}`;
    appointments.forEach(a => {
      if (a.appointment_date?.startsWith(monthPrefix)) {
        const day = parseInt(a.appointment_date.split('-')[2], 10);
        if (!map[day]) map[day] = [];
        map[day].push(a);
      }
    });
    return map;
  }, [appointments, calYear, calMonth]);

  const handleDayClick = (day: number) => {
    const dayAppts = calendarData[day] || [];
    if (dayAppts.length === 1) {
      onOpenDetail(dayAppts[0]);
    } else if (dayAppts.length > 1) {
      setSelectedDayForMulti(day);
    }
  };

  const totalDays = getDaysInMonth(calYear, calMonth);
  const firstDay = getFirstDayOfMonth(calYear, calMonth);
  const now = new Date();

  return (
    <Box sx={{ ...glassCard, p: 3 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <IconButton
          size="small"
          onClick={() => { if (calMonth === 0) { setCalMonth(11); setCalYear(calYear - 1); } else setCalMonth(calMonth - 1); }}
          sx={{ bgcolor: subtle(0.04) }}>
          <ChevronLeft size={18} />
        </IconButton>
        <Typography variant="h5" sx={{ fontWeight: 900, fontFamily: '"Outfit", sans-serif' }}>
          {MONTH_NAMES[calMonth]} {calYear}
        </Typography>
        <IconButton
          size="small"
          onClick={() => { if (calMonth === 11) { setCalMonth(0); setCalYear(calYear + 1); } else setCalMonth(calMonth + 1); }}
          sx={{ bgcolor: subtle(0.04) }}>
          <ChevronRight size={18} />
        </IconButton>
      </Stack>

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1, mb: 1 }}>
        {WEEKDAYS.map(w => (
          <Typography key={w} align="center" variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', py: 0.5, letterSpacing: 1 }}>
            {w}
          </Typography>
        ))}
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1 }}>
        {Array.from({ length: firstDay }).map((_, i) => <Box key={`empty-${i}`} />)}
        {Array.from({ length: totalDays }).map((_, i) => {
          const d = i + 1;
          const dayAppts = calendarData[d] || [];
          const isToday = d === now.getDate() && calMonth === now.getMonth() && calYear === now.getFullYear();

          return (
            <Box
              key={d}
              onClick={() => handleDayClick(d)}
              sx={{
                minHeight: 110, p: 1.5, cursor: 'pointer', borderRadius: 4,
                bgcolor: isToday ? subtle(0.1) : subtle(0.02),
                border: isToday ? '2px solid #3b82f6' : `1px solid ${subtle(0.05)}`,
                transition: 'all 0.2s',
                display: 'flex', flexDirection: 'column',
                '&:hover': { bgcolor: subtle(0.08), transform: 'translateY(-2px)' }
              }}>
              <Typography sx={{ fontWeight: isToday ? 900 : 700, fontSize: '0.9rem', color: isToday ? '#3b82f6' : 'text.primary', mb: 1 }}>
                {d}
              </Typography>
              {dayAppts.length > 0 && (
                <Stack spacing={0.6} sx={{ mt: 'auto' }}>
                  <Stack direction="row" spacing={0.5}>
                    {dayAppts.slice(0, 3).map(a => (
                      <Box key={a.id} sx={{ flex: 1, height: 4, borderRadius: 1, bgcolor: STATUS_CONFIG[a.status?.toUpperCase()]?.color || '#3b82f6' }} />
                    ))}
                  </Stack>
                  <Typography sx={{ fontSize: '0.65rem', color: 'text.secondary', fontWeight: 800 }}>
                    {dayAppts.length} {dayAppts.length === 1 ? 'Appt' : 'Appts'}
                  </Typography>
                </Stack>
              )}
            </Box>
          );
        })}
      </Box>

      <StaffAppointmentMultiModal 
        open={Boolean(selectedDayForMulti)}
        onClose={() => setSelectedDayForMulti(null)}
        appointments={selectedDayForMulti ? calendarData[selectedDayForMulti] : []}
        day={selectedDayForMulti}
        month={calMonth}
        year={calYear}
        onSelectAppointment={onOpenDetail}
      />
    </Box>
  );
};
