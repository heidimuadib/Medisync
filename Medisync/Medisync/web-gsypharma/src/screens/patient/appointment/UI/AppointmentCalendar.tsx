import React from 'react';
import { Box, Typography } from '@mui/material';
import { getGlassStyle, getSubtle } from './glassStyles.tsx';
import { STATUS_CONFIG, type Appointment, MOCK_APPOINTMENTS } from '../brain/appointment-core';

interface Props {
  currentDate: Date;
  isDark: boolean;
  appointments: Appointment[];
  setSelectedDayDetail: (appts: Appointment[] | null) => void;
  onOpenDetail: (apt: Appointment) => void;
}

export const AppointmentCalendar: React.FC<Props> = ({ currentDate, isDark, appointments, setSelectedDayDetail, onOpenDetail }) => {
  if (!currentDate || !(currentDate instanceof Date) || isNaN(currentDate.getTime())) {
    return null;
  }
  const glassStyle = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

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
            borderRadius: 3,
            cursor: 'pointer',
            bgcolor: isToday ? 'primary.main' : subtle(0.02),
            color: isToday ? '#fff' : 'text.primary',
            border: isToday ? 'none' : `1px solid ${subtle(0.06)}`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            '&:hover': {
              bgcolor: isToday ? 'primary.dark' : subtle(0.04),
              transform: 'scale(1.02)',
              zIndex: 1,
              boxShadow: isToday ? '0 8px 24px rgba(59,130,246,0.4)' : '0 8px 24px rgba(0,0,0,0.1)',
            },
            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          }}>
          <Typography variant="body2" sx={{ fontWeight: 800, fontSize: '0.9rem' }}>{d}</Typography>
          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 1 }}>
            {dayAppts.map(a => (
              <Box
                key={a.id}
                sx={{
                  width: 6, height: 6, borderRadius: '50%',
                  bgcolor: STATUS_CONFIG[a.status].color,
                  boxShadow: `0 0 8px ${STATUS_CONFIG[a.status].color}`,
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
    <Box sx={{ ...glassStyle, p: 3, overflow: 'hidden' }}>
      <Box sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(7, 1fr)',
        gap: 1.5,
      }}>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(w => (
          <Typography key={w} variant="caption" sx={{
            textAlign: 'center',
            fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase',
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
