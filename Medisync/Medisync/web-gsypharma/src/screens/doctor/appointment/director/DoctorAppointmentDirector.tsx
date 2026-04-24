import React from 'react';
import { Box, Grid, Stack, Typography, useTheme, IconButton, Tooltip } from '@mui/material';
import { RefreshCw, Calendar, ListFilter, ChevronLeft, ChevronRight } from 'lucide-react';

// Brain
import { useDoctorAppointmentState } from '../brain/useDoctorAppointmentState';

// UI
import { SummaryBoard } from '../UI/SummaryBoard';
import { AppointmentList } from '../UI/AppointmentList';
import { ConsultationPanel } from '../UI/ConsultationPanel';
import { DoctorCalendar } from '../UI/DoctorCalendar';
import { AppointmentBackground } from '../UI/AppointmentBackground';
import { DoctorAppointmentMultiModal } from '../UI/DoctorAppointmentMultiModal';
import { getSubtle } from '../UI/glassStyles';

export const DoctorAppointmentDirector: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const subtle = (o: number) => getSubtle(isDark, o);

  const {
    viewMode,
    setViewMode,
    currentDate,
    setCurrentDate,
    appointments,
    selectedId,
    setSelectedId,
    selectedAppointment,
    stats,
    filterMode,
    setFilterMode,
    isModalOpen,
    setIsModalOpen,
    focusedDate,
    setFocusedDate,
    handleStartConsultation,
    handleEndConsultation,
    refresh
  } = useDoctorAppointmentState();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };
  
  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const getListTitle = () => {
    switch (filterMode) {
      case 'UPCOMING': return 'Upcoming Appointments';
      case 'COMPLETED': return 'Completed Sessions';
      default: return "Today's Schedule";
    }
  };

  // Helper to get appointments for a specific focused date in the modal
  const getDailyAppointments = () => {
    if (!focusedDate) return [];
    const dateStr = `${focusedDate.getFullYear()}-${String(focusedDate.getMonth() + 1).padStart(2, '0')}-${String(focusedDate.getDate()).padStart(2, '0')}`;
    return appointments.filter(a => a.date === dateStr);
  };

  return (
    <Box sx={{ 
      minHeight: 'calc(100vh - 120px)',
      display: 'flex',
      flexDirection: 'column',
      position: 'relative', 
      maxWidth: 1600,
      mx: 'auto',
      width: '100%',
      px: { xs: 1, sm: 2, md: 4 },
      pb: 4,
      boxSizing: 'border-box',
      overflowX: 'hidden'
    }}>
      <AppointmentBackground />
      
      {/* Header */}
      <Stack 
        direction={{ xs: 'column', sm: 'row' }} 
        spacing={2}
        sx={{ 
          justifyContent: 'space-between', 
          alignItems: { xs: 'flex-start', sm: 'center' }, 
          mt: { xs: 1, md: 3 }, 
          mb: 3 
        }}
      >
        <Box>
           <Typography variant="h4" sx={{ 
             fontWeight: 950, 
             letterSpacing: -1.5, 
             fontFamily: 'Outfit, sans-serif',
             fontSize: { xs: '1.75rem', md: '2.125rem' },
             background: isDark ? 'linear-gradient(to bottom, #ffffff 0%, #94a3b8 100%)' : 'linear-gradient(to bottom, #1e293b 0%, #475569 100%)',
             WebkitBackgroundClip: 'text',
             WebkitTextFillColor: 'transparent',
           }}>
             Appointments
           </Typography>
           <Typography variant="body2" sx={{ 
             color: 'primary.main', 
             fontWeight: 800, 
             mt: 0.5, 
             textTransform: 'uppercase', 
             letterSpacing: 1.5,
             fontSize: '0.7rem',
             opacity: 0.8
           }}>
             {new Date().toLocaleDateString(undefined, { dateStyle: 'full' })}
           </Typography>
        </Box>
        <Stack direction="row" spacing={1} sx={{ width: { xs: '100%', sm: 'auto' }, justifyContent: { xs: 'flex-end', sm: 'flex-start' } }}>
          {viewMode === 'calendar' && (
            <Stack direction="row" spacing={1} sx={{ mr: 1, alignItems: 'center', bgcolor: subtle(0.04), px: 1, borderRadius: 2 }}>
              <IconButton size="small" onClick={handlePrevMonth}><ChevronLeft size={16} /></IconButton>
              <Typography variant="caption" sx={{ fontWeight: 800, minWidth: 100, textAlign: 'center' }}>
                {currentDate.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
              </Typography>
              <IconButton size="small" onClick={handleNextMonth}><ChevronRight size={16} /></IconButton>
            </Stack>
          )}
          <Tooltip title="Refresh Schedule">
            <IconButton onClick={refresh} sx={{ bgcolor: subtle(0.04), '&:hover': { bgcolor: subtle(0.08) } }}>
              <RefreshCw size={18} />
            </IconButton>
          </Tooltip>
          <Tooltip title={viewMode === 'queue' ? "Calendar View" : "Queue View"}>
             <IconButton 
              onClick={() => setViewMode(viewMode === 'queue' ? 'calendar' : 'queue')}
              sx={{ 
                bgcolor: viewMode === 'calendar' ? 'primary.main' : subtle(0.04),
                color: viewMode === 'calendar' ? '#fff' : 'inherit',
                '&:hover': { bgcolor: viewMode === 'calendar' ? 'primary.dark' : subtle(0.08) } 
              }}
             >
              {viewMode === 'queue' ? <Calendar size={18} /> : <ListFilter size={18} />}
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      <SummaryBoard 
        stats={stats} 
        activeFilter={filterMode}
        onFilterChange={setFilterMode}
        isDark={isDark} 
      />

      {viewMode === 'queue' ? (
        <Grid container spacing={4} sx={{ flex: 1, mt: 1, width: '100%', m: 0 }}>
          {/* Left: List Section */}
          <Grid item xs={12} lg={4.2} sx={{ 
            display: 'flex', 
            flexDirection: 'column', 
            height: { lg: 'calc(100vh - 340px)' },
          }}>
             <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2, px: 1 }}>
               <Typography variant="caption" sx={{ fontWeight: 950, color: 'text.secondary', letterSpacing: 2, textTransform: 'uppercase', opacity: 0.7 }}>
                 {getListTitle()}
               </Typography>
               <Box sx={{ p: 0.5, borderRadius: 1.5, bgcolor: subtle(0.05), color: 'text.secondary' }}>
                 <ListFilter size={14} />
               </Box>
             </Stack>
             <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <AppointmentList 
                  appointments={appointments} 
                  selectedId={selectedId} 
                  onSelect={setSelectedId} 
                  isDark={isDark} 
                />
             </Box>
          </Grid>

          {/* Right: Permanent Control Center (Fixed Position) */}
          <Grid item xs={12} lg={7.8} sx={{ 
            height: { lg: 'calc(100vh - 340px)' },
            display: 'flex',
            flexDirection: 'column'
          }}>
             <ConsultationPanel 
               appointment={selectedAppointment} 
               onStart={handleStartConsultation} 
               onEnd={handleEndConsultation} 
               isDark={isDark} 
             />
          </Grid>
        </Grid>
      ) : (
        <Box sx={{ flex: 1, minHeight: 500, mt: 2 }}>
          <DoctorCalendar 
            currentDate={currentDate} 
            appointments={appointments} 
            onSelectDate={(d) => {
              setFocusedDate(d);
              setIsModalOpen(true);
            }}
            isDark={isDark} 
          />
        </Box>
      )}

      {/* Staff-Style Daily List Modal */}
      <DoctorAppointmentMultiModal 
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        date={focusedDate}
        appointments={getDailyAppointments()}
        onStartSession={(id) => {
          handleStartConsultation(id);
          setIsModalOpen(false);
          setViewMode('queue'); // Jump to queue only when session is confirmed started
        }}
        onEndSession={(id) => {
          handleEndConsultation(id);
          setIsModalOpen(false);
        }}
        isDark={isDark}
      />
    </Box>
  );
};

export default DoctorAppointmentDirector;
