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
import { getDoctorGlassStyle, getSubtle } from '../UI/glassStyles';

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

  return (
    <Box sx={{ p: 4, height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
        <Box>
           <Typography variant="h3" sx={{ fontWeight: 900, letterSpacing: -2 }}>Appointments</Typography>
           <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600, mt: 0.5 }}>
             {new Date().toLocaleDateString(undefined, { dateStyle: 'full' })}
           </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          {viewMode === 'calendar' && (
            <Stack direction="row" spacing={1} sx={{ mr: 2, alignItems: 'center', bgcolor: subtle(0.04), px: 1, borderRadius: 2 }}>
              <IconButton size="small" onClick={handlePrevMonth}><ChevronLeft size={18} /></IconButton>
              <Typography variant="body2" sx={{ fontWeight: 800, minWidth: 120, textAlign: 'center' }}>
                {currentDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
              </Typography>
              <IconButton size="small" onClick={handleNextMonth}><ChevronRight size={18} /></IconButton>
            </Stack>
          )}
          <Tooltip title="Refresh Schedule">
            <IconButton onClick={refresh} sx={{ bgcolor: subtle(0.04), '&:hover': { bgcolor: subtle(0.08) } }}>
              <RefreshCw size={20} />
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
              {viewMode === 'queue' ? <Calendar size={20} /> : <ListFilter size={20} />}
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      <SummaryBoard stats={stats} isDark={isDark} />

       {viewMode === 'queue' ? (
        <Grid container spacing={4} sx={{ flex: 1, minHeight: 0 }}>
          {/* Left: List */}
          <Grid xs={12} lg={4} sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
             <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
               <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: 1.2 }}>PATIENT QUEUE</Typography>
               <ListFilter size={18} style={{ color: subtle(0.4) }} />
             </Stack>
             <AppointmentList 
               appointments={appointments} 
               selectedId={selectedId} 
               onSelect={setSelectedId} 
               isDark={isDark} 
             />
          </Grid>

          {/* Right: Control Center */}
          <Grid xs={12} lg={8} sx={{ height: '100%' }}>
             <ConsultationPanel 
               appointment={selectedAppointment} 
               onStart={handleStartConsultation} 
               onEnd={handleEndConsultation} 
               isDark={isDark} 
             />
          </Grid>
        </Grid>
      ) : (
        <DoctorCalendar 
          currentDate={currentDate} 
          appointments={appointments} 
          onSelectDate={(d) => {
            setCurrentDate(d);
            setViewMode('queue'); // Zoom into the day's queue
          }}
          isDark={isDark} 
        />
      )}
    </Box>
  );
};

export default DoctorAppointmentDirector;
