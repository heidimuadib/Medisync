import React from 'react';
import { Box, Typography, Stack, Tabs, Tab, TextField, MenuItem, IconButton, useTheme, Snackbar, Alert, Portal } from '@mui/material';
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
import { getSubtle } from '../UI/glassStyles.tsx';

export const AppointmentDirector: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const subtle = (o: number) => getSubtle(isDark, o);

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
      <Box sx={{ p: 4, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <Stack spacing={3} sx={{ alignItems: 'center' }}>
          <Box sx={{
            width: 80, height: 80, borderRadius: '50%', border: '4px solid',
            borderColor: 'primary.main', borderTopColor: 'transparent',
            animation: 'spin 1s linear infinite'
          }} />
          <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.secondary' }}>Loading your appointments...</Typography>
          <style dangerouslySetInnerHTML={{ __html: `@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }` }} />
        </Stack>
      </Box>
    );
  }

  return (
    <>
      <Box sx={{ p: { xs: 2, md: 4 }, width: '100%', minHeight: '100vh', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {/* --- HEADER --- */}
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography variant="h3" sx={{ fontWeight: 900, letterSpacing: -2 }}>My Appointments</Typography>
            <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600, mt: 0.5 }}>Manage your health journey and upcoming visits.</Typography>
          </Box>
          <IconButton
            onClick={handleBookingOpen}
            sx={{
              bgcolor: 'primary.main', color: '#fff', p: 1.5, borderRadius: 3,
              boxShadow: '0 8px 32px rgba(59,130,246,0.3)',
              '&:hover': { bgcolor: 'primary.dark', transform: 'translateY(-2px)' },
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
            }}>
            <Plus size={24} />
          </IconButton>
        </Stack>

        <AppointmentStats
          stats={stats}
          isDark={isDark}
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
              '& .MuiTabs-indicator': { height: 4, borderRadius: '4px 4px 0 0', bgcolor: '#3b82f6', boxShadow: '0 -4px 12px rgba(59,130,246,0.5)' },
              '& .MuiTab-root': { fontWeight: 800, textTransform: 'none', fontSize: '1rem', minWidth: 120, color: 'text.secondary', '&.Mui-selected': { color: 'text.primary' } }
            }}>
            <Tab label="Upcoming" />
            <Tab label="History" />
          </Tabs>

          <Stack
            direction="row"
            spacing={2}
            sx={{ alignItems: 'center' }}>
            {/* Month/Year Filter */}
            <Stack direction="row" spacing={1} sx={{ bgcolor: subtle(0.04), p: 0.5, borderRadius: 2.5 }}>
              <TextField
                select
                size="small"
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                sx={{
                  minWidth: 120,
                  '& .MuiOutlinedInput-root': { borderRadius: 2, fontWeight: 700, fontSize: '0.85rem' },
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
                value={filterYear}
                onChange={(e) => setFilterYear(Number(e.target.value))}
                sx={{
                  minWidth: 80,
                  '& .MuiOutlinedInput-root': { borderRadius: 2, fontWeight: 700, fontSize: '0.85rem' },
                  '& .MuiOutlinedInput-notchedOutline': { border: 'none' }
                }}>
                {[2024, 2025, 2026].map(y => (
                  <MenuItem key={y} value={y}>{y}</MenuItem>
                ))}
              </TextField>
            </Stack>

            <Box sx={{ display: 'flex', bgcolor: subtle(0.04), p: 0.5, borderRadius: 3 }}>
              <IconButton
                size="small"
                onClick={() => setViewMode('cards')}
                sx={{ borderRadius: 2.5, px: 2, bgcolor: viewMode === 'cards' ? (isDark ? 'rgba(255,255,255,0.1)' : '#fff') : 'transparent', color: viewMode === 'cards' ? 'primary.main' : 'text.secondary', boxShadow: viewMode === 'cards' ? '0 4px 12px rgba(0,0,0,0.05)' : 'none' }}>
                <LayoutGrid size={20} />
              </IconButton>
              <IconButton
                size="small"
                onClick={() => setViewMode('calendar')}
                sx={{ borderRadius: 2.5, px: 2, bgcolor: viewMode === 'calendar' ? (isDark ? 'rgba(255,255,255,0.1)' : '#fff') : 'transparent', color: viewMode === 'calendar' ? 'primary.main' : 'text.secondary', boxShadow: viewMode === 'calendar' ? '0 4px 12px rgba(0,0,0,0.05)' : 'none' }}>
                <CalendarDays size={20} />
              </IconButton>
            </Box>
          </Stack>
        </Stack>

        {viewMode === 'cards' ? (
          <AppointmentCardList
            appointments={filteredAppointments}
            isDark={isDark}
            onSelect={setSelectedAppointment}
          />
        ) : (
          <AppointmentCalendar
            currentDate={currentDate}
            isDark={isDark}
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
          isDark={isDark}
          doctors={doctors}
          appointments={appointments}
          rescheduleId={rescheduleId}
        />

        {/* --- DAY DETAIL MODAL --- */}
        <DayDetailModal
          selectedDayDetail={selectedDayDetail}
          onClose={() => setSelectedDayDetail(null)}
          isDark={isDark}
          onSelect={setSelectedAppointment}
        />

        {/* --- APPOINTMENT DETAIL MODAL --- */}
        <AppointmentDetailModal
          appointment={selectedAppointment}
          onClose={() => setSelectedAppointment(null)}
          isDark={isDark}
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
          isDark={isDark}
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
              borderRadius: 4,
              fontWeight: 800,
              fontSize: '0.95rem',
              boxShadow: '0 12px 40px rgba(0,0,0,0.35)',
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
