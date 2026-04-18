import React from 'react';
import { Box, Typography, Stack } from '@mui/material';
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
    const today = new Date();
    
    // Previous month empty cells
    for (let i = 0; i < firstDay; i++) {
      cells.push(
        <Box key={`empty-${i}`} sx={{ 
          p: 2, 
          borderBottom: `1px solid ${subtle(0.04)}`, 
          borderRight: `1px solid ${subtle(0.04)}`,
          bgcolor: isDark ? 'rgba(0,0,0,0.1)' : 'rgba(0,0,0,0.02)',
          opacity: 0.3
        }} />
      );
    }

    // Active month days
    for (let d = 1; d <= days; d++) {
      const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayAppts = appointments.filter(a => a.date === dateStr);
      const isToday = d === today.getDate() && currentDate.getMonth() === today.getMonth() && currentDate.getFullYear() === today.getFullYear();

    cells.push(
        <Box
          key={d}
          onClick={() => onSelectDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), d))}
          sx={{
            minHeight: { xs: 70, sm: 90, md: 110 },
            p: { xs: 0.8, md: 1.5 },
            borderBottom: `1px solid ${subtle(0.06)}`,
            borderRight: (firstDay + d) % 7 === 0 ? 'none' : `1px solid ${subtle(0.06)}`,
            bgcolor: isToday ? (isDark ? 'rgba(59,130,246,0.08)' : 'rgba(59,130,246,0.04)') : 'transparent',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            cursor: 'pointer',
            position: 'relative',
            outline: isToday ? '2px solid #3b82f6' : 'none',
            outlineOffset: -2,
            zIndex: isToday ? 2 : 1,
            '&:hover': {
              bgcolor: subtle(0.04),
              zIndex: 3,
              transform: 'translateY(-2px)',
              boxShadow: isDark ? '0 10px 40px rgba(0,0,0,0.5)' : '0 10px 40px rgba(0,0,0,0.05)',
            }
          }}>
          <Typography 
            variant="h6" 
            sx={{ 
              fontWeight: 900, 
              lineHeight: 1,
              fontFamily: 'Outfit, sans-serif',
              color: isToday ? '#3b82f6' : 'text.primary',
              fontSize: { xs: '0.8rem', md: '1rem' },
              mb: 0.5
            }}>
            {d}
          </Typography>

          {dayAppts.length > 0 && (
            <Stack sx={{ mt: 'auto' }} spacing={0.5}>
               {/* Staff Style Color Bars */}
               <Stack direction="row" spacing={0.3}>
                 {dayAppts.slice(0, 3).map(a => {
                    const config = STATUS_UI_CONFIG[a.status] || STATUS_UI_CONFIG.APPROVED;
                    return (
                      <Box key={a.id} sx={{ flex: 1, height: { xs: 2.5, md: 4 }, borderRadius: 1, bgcolor: config.color }} />
                    );
                 })}
                 {dayAppts.length > 3 && <Box sx={{ flex: 0.5, height: { xs: 2.5, md: 4 }, borderRadius: 1, bgcolor: subtle(0.3) }} />}
               </Stack>

               <Typography sx={{ 
                 fontSize: { xs: '0.55rem', md: '0.65rem' }, 
                 color: 'text.secondary', 
                 fontWeight: 800,
                 textTransform: 'uppercase',
                 letterSpacing: 0.5,
                 display: { xs: 'none', sm: 'block' }
               }}>
                 {dayAppts.length} {dayAppts.length === 1 ? 'Apt' : 'Apts'}
               </Typography>
            </Stack>
          )}

          {isToday && (
            <Box sx={{ 
              position: 'absolute', top: 8, right: 8,
              width: 5, height: 5, borderRadius: '50%', bgcolor: '#3b82f6',
              display: { xs: 'block', md: 'none' }
            }} />
          )}
          {isToday && (
            <Typography variant="caption" sx={{ 
              position: 'absolute', top: 12, right: 12,
              color: '#3b82f6', fontWeight: 900, fontSize: '0.55rem', textTransform: 'uppercase', letterSpacing: 1,
              display: { xs: 'none', md: 'block' }
            }}>
              Today
            </Typography>
          )}
        </Box>
      );
    }
    return cells;
  };

  return (
    <Box sx={{ 
      ...glassStyle, 
      width: '100%',
      minHeight: 500,
      display: 'flex', 
      flexDirection: 'column', 
      overflow: 'hidden',
      boxShadow: isDark ? '0 25px 50px -12px rgba(0,0,0,0.5)' : '0 25px 50px -12px rgba(0,0,0,0.05)',
      border: `1px solid ${subtle(0.12)}`
    }}>
      {/* Calendar Weekday Header */}
      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(7, 1fr)', 
        bgcolor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.01)',
        borderBottom: `1px solid ${subtle(0.08)}`
      }}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => {
          const fullDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
          return (
            <Typography 
              key={i} 
              variant="caption" 
              sx={{ 
                py: 1.5, 
                textAlign: 'center', 
                fontWeight: 900, 
                color: 'text.secondary', 
                letterSpacing: 1, 
                textTransform: 'uppercase',
                fontSize: { xs: '0.6rem', md: '0.65rem' },
                opacity: 0.6
              }}>
              <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>{day}</Box>
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>{fullDays[i]}</Box>
            </Typography>
          );
        })}
      </Box>

      {/* Calendar Day Grid */}
      <Box sx={{ 
        flex: 1, 
        overflowY: 'auto',
        overflowX: 'hidden',
        display: 'grid', 
        gridTemplateColumns: 'repeat(7, 1fr)',
        '&::-webkit-scrollbar': { width: 5 },
        '&::-webkit-scrollbar-track': { bgcolor: 'transparent' },
        '&::-webkit-scrollbar-thumb': { 
          bgcolor: subtle(0.1), 
          borderRadius: 10,
          border: '2px solid transparent',
          backgroundClip: 'padding-box'
        }
      }}>
        {renderCells()}
      </Box>
    </Box>
  );
};
