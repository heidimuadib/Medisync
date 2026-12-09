import React, { useState } from 'react';
import { Box, Typography, Button, CircularProgress, Stack } from '@mui/material';
import { Calendar, Plus, RefreshCcw } from 'lucide-react';
import { useStaffAppointments } from '../brain/useStaffAppointments';
import { StaffAppointmentStats } from '../UI/StaffAppointmentStats';
import { StaffAppointmentFilters } from '../UI/StaffAppointmentFilters';
import { StaffAppointmentList } from '../UI/StaffAppointmentList';
import { StaffAppointmentCalendar } from '../UI/StaffAppointmentCalendar';
import { StaffAppointmentDetailModal } from '../UI/StaffAppointmentDetailModal';
import { PatientInfoStepper } from '../../../shared_queueandappointment/PatientInfoStepper';
import type { Appointment } from '../brain/appointmentTypes';

/**
 * Staff appointments director (spec §4.17). Plain white header with a
 * navy heading — the old one rendered its title in white on a light glass
 * card, so it was invisible, and carried a radial-gradient blob.
 */
export const StaffAppointmentDirector: React.FC = () => {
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
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <CircularProgress sx={{ color: 'primary.main' }} />
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      {/* HEADER */}
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { sm: 'flex-end' }, gap: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Box sx={{ width: 56, height: 56, bgcolor: '#3b82f6', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0 }}>
            <Calendar size={28} />
          </Box>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#0f172a' }}>
              Appointments Console
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
              Appointments for the clinic, with approvals.
            </Typography>
          </Box>
        </Box>

        <Stack direction="row" spacing={2} sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}>
          <Button
            variant="outlined" size="large" startIcon={<RefreshCcw size={18} />}
            onClick={fetchAppointments} disabled={loading}
            sx={{ fontWeight: 700, borderRadius: '6px' }}
          >
            Refresh
          </Button>
          <Button
            variant="contained" size="large" startIcon={<Plus size={18} />}
            onClick={() => setIsAddModalOpen(true)} disabled={loading}
            sx={{ bgcolor: '#3b82f6', fontWeight: 800, borderRadius: '6px', '&:hover': { bgcolor: '#2563eb' } }}
          >
            Create Appointment
          </Button>
        </Stack>
      </Box>

      {/* STATS LINE */}
      <StaffAppointmentStats
        stats={stats}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        viewMode={viewMode}
      />

      {/* FILTERS */}
      <StaffAppointmentFilters
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedMonth={selectedMonth}
        setSelectedMonth={setSelectedMonth}
        selectedYear={selectedYear}
        setSelectedYear={setSelectedYear}
        viewMode={viewMode}
        setViewMode={setViewMode}
      />

      {/* MAIN CONTENT */}
      {viewMode === 'calendar' ? (
        <StaffAppointmentCalendar
          calMonth={calMonth}
          setCalMonth={setCalMonth}
          calYear={calYear}
          setCalYear={setCalYear}
          appointments={appointments}
          onOpenDetail={setSelectedAppointment}
        />
      ) : (
        <StaffAppointmentList
          appointments={filtered}
          loading={loading}
          onUpdateStatus={onUpdateStatus}
          onOpenDetail={setSelectedAppointment}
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
