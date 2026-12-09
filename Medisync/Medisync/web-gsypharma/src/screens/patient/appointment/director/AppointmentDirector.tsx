import React from 'react';
import { Box, Typography, Stack, Tabs, Tab, TextField, MenuItem, IconButton, Snackbar, Alert, Portal } from '@mui/material';
import { LayoutGrid, CalendarDays, Plus } from 'lucide-react';

// Brain
import { useAppointmentState } from '../brain/useAppointmentState';

// UI
import { AppointmentStats } from '../UI/AppointmentStats';
import { AppointmentCardList } from '../UI/AppointmentCardList';
import { AppointmentCalendar } from '../UI/AppointmentCalendar';
import { BookingWizardUI } from '../UI/BookingWizardUI';
import { DayDetailModal } from '../UI/DayDetailModal';
import { AppointmentDetailModal } from '../UI/AppointmentDetailModal';
import { ModernConfirmModal } from '../UI/ModernConfirmModal';

export const AppointmentDirector: React.FC = () => {
  const {
    activeTab, setActiveTab,
    viewMode, setViewMode,
    selectedStatus, setSelectedStatus,
    filterMonth, setFilterMonth,
    filterYear, setFilterYear,
    currentDate,
    selectedDayDetail, setSelectedDayDetail,
    stats,
    filteredAppointments,
    appointments,
    bookingOpen, handleBookingOpen, handleBookingClose,
    bookingStep, handleNextStep, handleBackStep,
    bookingForm, setBookingForm,
    previewDoctor, setPreviewDoctor,
    handleBookAppointment,
    handleCancelAppointment,
    handleRescheduleInit,
    loading,
    doctors,
    toast, setToast,
    selectedAppointment, setSelectedAppointment,
    rescheduleId,
    confirmDialog, setConfirmDialog,
    setBookingStep
  } = useAppointmentState();

  if (loading) {
    return (
      <Box sx={{ p: 4, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }} role="status">
        <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.secondary' }}>Loading your appointments...</Typography>
      </Box>
    );
  }

  return (
    <>
      <Box sx={{ p: { xs: 2, md: 4 }, width: '100%', minHeight: '100vh', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {/* --- HEADER --- */}
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography variant="h3" sx={{ fontWeight: 700, color: '#0f172a' }}>My Appointments</Typography>
            <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 400, mt: 0.5 }}>Your appointments, upcoming and past.</Typography>
          </Box>
          <IconButton
            onClick={handleBookingOpen}
            aria-label="Book appointment"
            sx={{
              bgcolor: 'primary.main', color: '#fff', p: 1.5, borderRadius: '6px',
              boxShadow: 'none',
              '&:hover': { bgcolor: 'primary.dark' },
            }}>
            <Plus size={24} />
          </IconButton>
        </Stack>

        <AppointmentStats
          stats={stats}
          isDark={false}
          selectedStatus={selectedStatus}
          setSelectedStatus={setSelectedStatus}
          viewMode={viewMode}
        />

        {/* --- VIEW TOGGLE & TABS --- */}
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <Tabs
            value={activeTab}
            onChange={(_, v) => setActiveTab(v)}
            sx={{
              '& .MuiTabs-indicator': { height: 3, borderRadius: '3px 3px 0 0', bgcolor: '#3b82f6' },
              '& .MuiTab-root': { fontWeight: 700, textTransform: 'none', fontSize: '1rem', minWidth: 120, color: 'text.secondary', '&.Mui-selected': { color: 'text.primary' } }
            }}>
            <Tab label="Upcoming" />
            <Tab label="History" />
          </Tabs>

          <Stack
            direction="row"
            spacing={2}
            sx={{ alignItems: 'center' }}>
            {/* Month/Year Filter */}
            <Stack direction="row" spacing={1} sx={{ bgcolor: '#f8fafc', p: 0.5, borderRadius: '6px', border: '1px solid #e2e8f0' }}>
              <TextField
                select
                size="small"
                label="Month"
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                sx={{
                  minWidth: 120,
                  '& .MuiOutlinedInput-root': { borderRadius: '6px', fontWeight: 700, fontSize: '0.85rem' },
                  '& .MuiOutlinedInput-notchedOutline': { border: 'none' }
                }}>
                <MenuItem value="all">All Months</MenuItem>
                {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => (
                  <MenuItem key={m} value={i}>{m}</MenuItem>
                ))}
              </TextField>
              <TextField
                select
                size="small"
                label="Year"
                value={filterYear}
                onChange={(e) => setFilterYear(Number(e.target.value))}
                sx={{
                  minWidth: 80,
                  '& .MuiOutlinedInput-root': { borderRadius: '6px', fontWeight: 700, fontSize: '0.85rem' },
                  '& .MuiOutlinedInput-notchedOutline': { border: 'none' }
                }}>
                {[2024, 2025, 2026].map(y => (
                  <MenuItem key={y} value={y}>{y}</MenuItem>
                ))}
              </TextField>
            </Stack>

            <Box sx={{ display: 'flex', bgcolor: '#f8fafc', p: 0.5, borderRadius: '6px', border: '1px solid #e2e8f0' }}>
              <IconButton
                size="small"
                aria-label="List view"
                aria-pressed={viewMode === 'cards'}
                onClick={() => setViewMode('cards')}
                sx={{ borderRadius: '6px', px: 2, bgcolor: viewMode === 'cards' ? '#fff' : 'transparent', color: viewMode === 'cards' ? 'primary.main' : 'text.secondary', border: viewMode === 'cards' ? '1px solid #e2e8f0' : '1px solid transparent' }}>
                <LayoutGrid size={20} />
              </IconButton>
              <IconButton
                size="small"
                aria-label="Calendar view"
                aria-pressed={viewMode === 'calendar'}
                onClick={() => setViewMode('calendar')}
                sx={{ borderRadius: '6px', px: 2, bgcolor: viewMode === 'calendar' ? '#fff' : 'transparent', color: viewMode === 'calendar' ? 'primary.main' : 'text.secondary', border: viewMode === 'calendar' ? '1px solid #e2e8f0' : '1px solid transparent' }}>
                <CalendarDays size={20} />
              </IconButton>
            </Box>
          </Stack>
        </Stack>

        {viewMode === 'cards' ? (
          <AppointmentCardList
            appointments={filteredAppointments}
            isDark={false}
            onSelect={setSelectedAppointment}
          />
        ) : (
          <AppointmentCalendar
            currentDate={currentDate}
            isDark={false}
            appointments={filteredAppointments}
            setSelectedDayDetail={setSelectedDayDetail}
            onOpenDetail={setSelectedAppointment}
          />
        )}

        {/* --- BOOKING WIZARD --- */}
        <BookingWizardUI
          open={bookingOpen}
          onClose={handleBookingClose}
          bookingStep={bookingStep}
          handleNextStep={handleNextStep}
          handleBackStep={handleBackStep}
          bookingForm={bookingForm}
          setBookingForm={setBookingForm}
          setBookingStep={setBookingStep}
          previewDoctor={previewDoctor}
          setPreviewDoctor={setPreviewDoctor}
          onBook={handleBookAppointment}
          isDark={false}
          doctors={doctors}
          appointments={appointments}
          rescheduleId={rescheduleId}
        />

        {/* --- DAY DETAIL MODAL --- */}
        <DayDetailModal
          selectedDayDetail={selectedDayDetail}
          onClose={() => setSelectedDayDetail(null)}
          isDark={false}
          onSelect={setSelectedAppointment}
        />

        {/* --- APPOINTMENT DETAIL MODAL --- */}
        <AppointmentDetailModal
          appointment={selectedAppointment}
          onClose={() => setSelectedAppointment(null)}
          isDark={false}
          onReschedule={handleRescheduleInit}
          onCancel={handleCancelAppointment}
        />

        {/* --- CONFIRMATION DIALOG --- */}
        <ModernConfirmModal
          open={confirmDialog.open}
          onClose={() => setConfirmDialog(prev => ({ ...prev, open: false }))}
          onConfirm={confirmDialog.onConfirm}
          title={confirmDialog.title}
          message={confirmDialog.message}
          confirmLabel="Yes, Withdraw"
          confirmColor="error"
          isDark={false}
        />

      </Box>

      {/* --- NOTIFICATIONS (Portal = always on top of everything) --- */}
      <Portal>
        <Snackbar
          open={toast.open}
          autoHideDuration={4000}
          onClose={() => setToast({ ...toast, open: false })}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
          sx={{ zIndex: 99999 }}
        >
          <Alert
            onClose={() => setToast({ ...toast, open: false })}
            severity={toast.severity}
            variant="filled"
            sx={{
              width: '100%',
              minWidth: { sm: 420 },
              borderRadius: '6px',
              fontWeight: 700,
              fontSize: '0.95rem',
              boxShadow: 'none',
            }}
          >
            {toast.message}
          </Alert>
        </Snackbar>
      </Portal>
    </>
  );
};

export default AppointmentDirector;
