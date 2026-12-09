import React from 'react';
import { Box, Typography } from '@mui/material';
import { STATUS_CONFIG, type Appointment } from '../brain/appointment-core';
import { panelSx, subtle } from './panelStyles';

interface Props {
  currentDate: Date;
  isDark: boolean;
  appointments: Appointment[];
  setSelectedDayDetail: (appts: Appointment[] | null) => void;
  onOpenDetail: (apt: Appointment) => void;
}

/**
 * Appointment calendar (spec §4.7): same function, plain white cells.
 * Day cells are real buttons; the status dots are flat, with no shadow.
 */
export const AppointmentCalendar: React.FC<Props> = ({ currentDate, appointments, setSelectedDayDetail, onOpenDetail }) => {
  if (!currentDate || !(currentDate instanceof Date) || isNaN(currentDate.getTime())) {
    return null;
  }
  const subtleFn = (o: number) => subtle(o);

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const days = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    return { days, firstDay };
  };

  const { days, firstDay } = getDaysInMonth(currentDate);

  const renderCells = () => {
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(<Box key={`empty-${i}`} />);

    for (let d = 1; d <= days; d++) {
      const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayAppts = appointments.filter(a => a.date === dateStr);
      const isToday = d === new Date().getDate() && currentDate.getMonth() === new Date().getMonth();

      cells.push(
        <Box
          key={d}
          component="button"
          type="button"
          aria-label={`${d}${dayAppts.length > 0 ? `, ${dayAppts.length} appointment${dayAppts.length === 1 ? '' : 's'}` : ''}`}
          onClick={() => {
            if (dayAppts.length === 1) {
              onOpenDetail(dayAppts[0]);
            } else if (dayAppts.length > 1) {
              setSelectedDayDetail(dayAppts);
            }
          }}
          sx={{
            minHeight: { xs: 80, sm: 100 },
            p: 1.5,
            borderRadius: '6px',
            cursor: 'pointer',
            bgcolor: isToday ? 'primary.main' : '#ffffff',
            color: isToday ? '#fff' : 'text.primary',
            border: isToday ? 'none' : `1px solid ${subtleFn(0.06)}`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            fontFamily: 'inherit',
            textAlign: 'left',
            '&:hover': {
              bgcolor: isToday ? 'primary.dark' : '#f8fafc',
            },
          }}>
          <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.9rem' }}>{d}</Typography>
          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 1 }}>
            {dayAppts.map(a => (
              <Box
                key={a.id}
                sx={{
                  width: 6, height: 6, borderRadius: '50%',
                  bgcolor: STATUS_CONFIG[a.status].color,
                }}
              />
            ))}
          </Box>
        </Box>
      );
    }
    return cells;
  };

  return (
    <Box sx={{ ...panelSx, p: 3, overflow: 'hidden' }}>
      <Box sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(7, 1fr)',
        gap: 1.5,
      }}>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(w => (
          <Typography key={w} variant="caption" sx={{
            textAlign: 'center',
            fontWeight: 700, color: 'text.secondary',
            letterSpacing: 1.2, pb: 2, fontSize: '0.65rem'
          }}>
            {w}
          </Typography>
        ))}
        {renderCells()}
      </Box>
    </Box>
  );
};
