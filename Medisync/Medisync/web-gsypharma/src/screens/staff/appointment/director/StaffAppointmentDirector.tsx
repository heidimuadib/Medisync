import React, { useState } from 'react';
import { Box, Typography, Stack, Button, CircularProgress, alpha, useTheme } from '@mui/material';
import { Plus, RefreshCcw } from 'lucide-react';
import { useStaffAppointments } from '../brain/useStaffAppointments';
import { StaffAppointmentStats } from '../UI/StaffAppointmentStats';
import { StaffAppointmentFilters } from '../UI/StaffAppointmentFilters';
import { StaffAppointmentList } from '../UI/StaffAppointmentList';
import { StaffAppointmentCalendar } from '../UI/StaffAppointmentCalendar';
import { StaffAppointmentDetailModal } from '../UI/StaffAppointmentDetailModal';
import { getGlassCard } from '../UI/StaffAppointmentStyles';
import { PatientInfoStepper } from '../../../shared_queueandappointment/PatientInfoStepper';
import type { Appointment } from '../brain/appointmentTypes';

export const StaffAppointmentDirector: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const glassCard = getGlassCard(isDark);
  const subtle = (opacity: number) => isDark ? `rgba(255,255,255,${opacity})` : `rgba(0,0,0,${opacity})`;

  const {
    filtered, appointments, stats, loading,
    searchQuery, setSearchQuery,
    statusFilter, setStatusFilter,
    selectedMonth, setSelectedMonth,
    selectedYear, setSelectedYear,
    viewMode, setViewMode,
    isAddModalOpen, setIsAddModalOpen,
    calMonth, setCalMonth,
    calYear, setCalYear,
    fetchAppointments,
    handleUpdateStatus
  } = useStaffAppointments();

  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [isActioning, setIsActioning] = useState(false);

  const onUpdateStatus = async (id: string, status: string) => {
    setIsActioning(true);
    const success = await handleUpdateStatus(id, status);
    if (success) {
      setSelectedAppointment(null);
    }
    setIsActioning(false);
  };

  if (loading && filtered.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 20 }}>
        <CircularProgress sx={{ color: '#3b82f6' }} />
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%', pb: 10 }}>
      {/* HEADER SECTION */}
      <Box sx={{ ...glassCard, p: 4, mb: 4, position: 'relative', overflow: 'hidden' }}>
        <Box sx={{ 
          position: 'absolute', top: -100, right: -100, width: 300, height: 300, 
          background: 'radial-gradient(circle, rgba(59, 130, 246, 0.08) 0%, transparent 70%)', zIndex: 0 
        }} />
        
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', alignItems: { md: 'center' }, position: 'relative', zIndex: 1 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 950, letterSpacing: -1, color: '#fff', mb: 0.5, fontFamily: '"Outfit", sans-serif' }}>
              Appointments Console
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>
              Orchestrating clinical schedules and patient approvals
            </Typography>
          </Box>
          
          <Stack direction="row" spacing={1.5}>
            <Button
              variant="contained" size="large"
              startIcon={<Plus size={20} />}
              onClick={() => setIsAddModalOpen(true)}
              sx={{ 
                bgcolor: '#3b82f6', borderRadius: 3, px: 4, fontWeight: 900, 
                boxShadow: `0 8px 16px ${alpha('#3b82f6', 0.2)}`,
                '&:hover': { bgcolor: '#2563eb' }
              }}>
              Create
            </Button>
            <Button
              variant="outlined" size="large"
              onClick={fetchAppointments}
              disabled={loading}
              sx={{ 
                borderColor: subtle(0.1), color: '#fff', borderRadius: 3, px: 2, minWidth: 56,
                '&:hover': { borderColor: subtle(0.2), bgcolor: subtle(0.05) },
                '@keyframes spin': { from: { transform: 'rotate(0deg)' }, to: { transform: 'rotate(360deg)' } }
              }}>
              <RefreshCcw size={18} style={loading ? { animation: 'spin 1s linear infinite' } : undefined} />
            </Button>
          </Stack>
        </Stack>
      </Box>

      {/* STATS SECTION */}
      <StaffAppointmentStats 
        stats={stats}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        viewMode={viewMode}
        glassCard={glassCard}
        subtle={subtle}
      />

      {/* FILTERS SECTION */}
      <StaffAppointmentFilters 
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedMonth={selectedMonth}
        setSelectedMonth={setSelectedMonth}
        selectedYear={selectedYear}
        setSelectedYear={setSelectedYear}
        viewMode={viewMode}
        setViewMode={setViewMode}
        glassCard={glassCard}
        subtle={subtle}
      />

      {/* CONTENT SECTION */}
      {viewMode === 'calendar' ? (
        <StaffAppointmentCalendar 
          calMonth={calMonth}
          setCalMonth={setCalMonth}
          calYear={calYear}
          setCalYear={setCalYear}
          appointments={appointments}
          onOpenDetail={setSelectedAppointment}
          glassCard={glassCard}
          subtle={subtle}
        />
      ) : (
        <StaffAppointmentList 
          appointments={filtered}
          loading={loading}
          onUpdateStatus={onUpdateStatus}
          onOpenDetail={setSelectedAppointment}
          glassCard={glassCard}
          subtle={subtle}
        />
      )}

      {/* MODALS */}
      <PatientInfoStepper
        mode="appointment"
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={fetchAppointments}
      />

      <StaffAppointmentDetailModal 
        open={Boolean(selectedAppointment)}
        onClose={() => setSelectedAppointment(null)}
        appointment={selectedAppointment}
        onUpdateStatus={onUpdateStatus}
        isActioning={isActioning}
      />
    </Box>
  );
};
