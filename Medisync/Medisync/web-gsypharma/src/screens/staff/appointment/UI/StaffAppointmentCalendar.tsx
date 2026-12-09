import React, { useMemo, useState } from 'react';
import { Box, Typography, Stack, IconButton } from '@mui/material';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MONTH_NAMES } from '../brain/appointmentTypes';
import type { Appointment } from '../brain/appointmentTypes';
import { StaffAppointmentMultiModal } from './StaffAppointmentMultiModal';

/**
 * Appointment calendar — same function as before (spec §4.17): month
 * grid, day counts, one appointment opens its detail, several open the
 * day list. Plain white, no hover lift, no status colours — the bars
 * under a day only show how many appointments it has.
 */

interface Props {
  calMonth: number;
  setCalMonth: (m: number) => void;
  calYear: number;
  setCalYear: (y: number) => void;
  appointments: Appointment[];
  onOpenDetail: (apt: Appointment) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const StaffAppointmentCalendar: React.FC<Props> = ({
  calMonth, setCalMonth, calYear, setCalYear, appointments, onOpenDetail
}) => {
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
    <Box sx={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', p: 3 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <IconButton
          size="small"
          aria-label="Previous month"
          onClick={() => { if (calMonth === 0) { setCalMonth(11); setCalYear(calYear - 1); } else setCalMonth(calMonth - 1); }}
          sx={{ bgcolor: '#f8fafc' }}>
          <ChevronLeft size={18} />
        </IconButton>
        <Typography variant="h5" sx={{ fontWeight: 800 }}>
          {MONTH_NAMES[calMonth]} {calYear}
        </Typography>
        <IconButton
          size="small"
          aria-label="Next month"
          onClick={() => { if (calMonth === 11) { setCalMonth(0); setCalYear(calYear + 1); } else setCalMonth(calMonth + 1); }}
          sx={{ bgcolor: '#f8fafc' }}>
          <ChevronRight size={18} />
        </IconButton>
      </Stack>

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1, mb: 1 }}>
        {WEEKDAYS.map(w => (
          <Typography key={w} align="center" variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', py: 0.5 }}>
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
              role="button"
              tabIndex={dayAppts.length > 0 ? 0 : -1}
              aria-label={`${d} ${MONTH_NAMES[calMonth]}${dayAppts.length > 0 ? `, ${dayAppts.length} appointment${dayAppts.length === 1 ? '' : 's'}` : ''}`}
              onClick={() => handleDayClick(d)}
              onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && dayAppts.length > 0) { e.preventDefault(); handleDayClick(d); } }}
              sx={{
                minHeight: 110, p: 1.5, cursor: dayAppts.length > 0 ? 'pointer' : 'default', borderRadius: '6px',
                bgcolor: isToday ? '#eff6ff' : '#f8fafc',
                border: isToday ? '2px solid #3b82f6' : '1px solid #e2e8f0',
                display: 'flex', flexDirection: 'column',
                '&:hover': dayAppts.length > 0 ? { bgcolor: '#eff6ff' } : {},
              }}>
              <Typography sx={{ fontWeight: isToday ? 800 : 700, fontSize: '0.9rem', color: isToday ? '#3b82f6' : 'text.primary', mb: 1 }}>
                {d}
              </Typography>
              {dayAppts.length > 0 && (
                <Stack spacing={0.6} sx={{ mt: 'auto' }}>
                  <Stack direction="row" spacing={0.5}>
                    {dayAppts.slice(0, 3).map(a => (
                      <Box key={a.id} sx={{ flex: 1, height: 4, borderRadius: 1, bgcolor: '#3b82f6' }} />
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
