import React from 'react';
import { Box, Typography, Stack, Avatar } from '@mui/material';
import { getDoctorGlassStyle, getSubtle } from './glassStyles';
import { type DoctorAppointment, STATUS_UI_CONFIG } from '../brain/types';

interface Props {
  currentDate: Date;
  appointments: DoctorAppointment[];
  onSelectDate: (date: Date) => void;
  isDark: boolean;
}

export const DoctorCalendar: React.FC<Props> = ({ currentDate, appointments, onSelectDate, isDark }) => {
  const glassStyle = getDoctorGlassStyle(isDark);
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
    for (let i = 0; i < firstDay; i++) {
      cells.push(<Box key={`empty-${i}`} sx={{ p: 2, borderBottom: `1px solid ${subtle(0.06)}`, borderRight: `1px solid ${subtle(0.06)}` }} />);
    }

    for (let d = 1; d <= days; d++) {
      const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayAppts = appointments.filter(a => a.date === dateStr);
      const isToday = d === new Date().getDate() && currentDate.getMonth() === new Date().getMonth() && currentDate.getFullYear() === new Date().getFullYear();

      cells.push(
        <Box
          key={d}
          onClick={() => onSelectDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), d))}
          sx={{
            minHeight: 120,
            p: 1.5,
            borderBottom: `1px solid ${subtle(0.06)}`,
            borderRight: d % 7 === 0 ? 'none' : `1px solid ${subtle(0.06)}`,
            bgcolor: isToday ? (isDark ? 'rgba(59,130,246,0.08)' : 'rgba(59,130,246,0.04)') : 'transparent',
            transition: 'all 0.2s ease',
            cursor: 'pointer',
            '&:hover': {
              bgcolor: subtle(0.05),
              '& .day-number': { color: 'primary.main', transform: 'scale(1.1)' }
            }
          }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
            <Typography 
              className="day-number"
              variant="subtitle2" 
              sx={{ 
                fontWeight: 900, 
                color: isToday ? 'primary.main' : 'text.primary',
                transition: 'all 0.2s ease'
              }}>
              {d}
            </Typography>
            {dayAppts.length > 0 && (
              <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', bgcolor: subtle(0.06), px: 0.8, borderRadius: 1 }}>
                {dayAppts.length}
              </Typography>
            )}
          </Box>

          <Stack spacing={0.5}>
            {dayAppts.slice(0, 3).map(a => (
              <Box 
                key={a.id} 
                sx={{ 
                  bgcolor: STATUS_UI_CONFIG[a.status].bg, 
                  px: 1, py: 0.3, borderRadius: 1,
                  borderLeft: `3px solid ${STATUS_UI_CONFIG[a.status].color}`,
                  display: 'flex', alignItems: 'center', gap: 0.5
                }}>
                <Typography noWrap variant="caption" sx={{ fontSize: '0.65rem', fontWeight: 700, color: 'text.primary' }}>
                  {a.time.split(' ')[0]} - {a.patientName}
                </Typography>
              </Box>
            ))}
            {dayAppts.length > 3 && (
              <Typography variant="caption" sx={{ pl: 0.5, fontSize: '0.6rem', color: 'text.secondary', fontWeight: 600 }}>
                + {dayAppts.length - 3} more
              </Typography>
            )}
          </Stack>
        </Box>
      );
    }
    return cells;
  };

  return (
    <Box sx={{ ...glassStyle, flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Calendar Header */}
      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(7, 1fr)', 
        bgcolor: subtle(0.03),
        borderBottom: `1px solid ${subtle(0.08)}`
      }}>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <Typography 
            key={day} 
            variant="caption" 
            sx={{ 
              py: 1.5, textAlign: 'center', fontWeight: 800, 
              color: 'text.secondary', letterSpacing: 1.5, textTransform: 'uppercase'
            }}>
            {day}
          </Typography>
        ))}
      </Box>

      {/* Calendar Grid */}
      <Box sx={{ 
        flex: 1, 
        overflowY: 'auto',
        display: 'grid', 
        gridTemplateColumns: 'repeat(7, 1fr)',
        '&::-webkit-scrollbar': { width: 4 },
        '&::-webkit-scrollbar-thumb': { bgcolor: subtle(0.1), borderRadius: 2 }
      }}>
        {renderCells()}
      </Box>
    </Box>
  );
};
