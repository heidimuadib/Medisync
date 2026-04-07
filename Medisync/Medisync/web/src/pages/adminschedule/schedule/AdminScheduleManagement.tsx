import React, { useState } from 'react';
import {
  Box,
  Typography,
  Alert,
  CircularProgress,
  Chip,
} from '@mui/material';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import { useDoctors, useDoctorSchedule, useUpdateScheduleBlocks, useUpdateExceptionBlocks, useUpdateDoctorSchedule } from '../logic/useScheduleManagement';
import DoctorScheduleEditor from '../UI/DoctorScheduleEditor';

const AdminScheduleManagement: React.FC = () => {
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('');

  const { data: doctors, isLoading: doctorsLoading, error: doctorsError } = useDoctors();
  const {
    data: doctorSchedule,
    isLoading: scheduleLoading,
    error: scheduleError
  } = useDoctorSchedule(selectedDoctorId);

  const updateScheduleBlocks = useUpdateScheduleBlocks();
  const updateExceptionBlocks = useUpdateExceptionBlocks();
  const updateDoctorSchedule = useUpdateDoctorSchedule();

  const handleDoctorChange = (doctorId: string) => {
    setSelectedDoctorId(doctorId);
  };

  const handleScheduleUpdate = async (type: 'basic' | 'blocks' | 'exceptions', data: any) => {
    try {
      if (type === 'basic') {
        await updateDoctorSchedule.mutateAsync({ doctorId: selectedDoctorId, data });
      } else if (type === 'blocks') {
        await updateScheduleBlocks.mutateAsync({ doctorId: selectedDoctorId, blocks: data });
      } else if (type === 'exceptions') {
        await updateExceptionBlocks.mutateAsync({ doctorId: selectedDoctorId, exceptions: data });
      }
    } catch (error) {
      console.error('Failed to update schedule:', error);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
        p: 3,
        background: 'linear-gradient(180deg, #f0f4f8 0%, #e2e8f0 100%)',
        position: 'relative',
        fontFamily: "'Outfit', sans-serif",
      }}
    >
      {/* Ambient Background Orbs */}
      <Box sx={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }}>
        <Box sx={{
          position: 'absolute', top: '-15%', left: '-10%', width: '50%', height: '50%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)',
          filter: 'blur(80px)',
          animation: 'breathe 15s infinite ease-in-out'
        }} />
        <Box sx={{
          position: 'absolute', bottom: '-15%', right: '-10%', width: '50%', height: '50%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 70%)',
          filter: 'blur(80px)',
          animation: 'breathe 20s infinite ease-in-out reverse'
        }} />
      </Box>

      {/* ─── Floating Header Island ─── */}
      <Box
        sx={{
          position: 'sticky',
          top: 16,
          zIndex: 1000,
          borderRadius: '24px',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08), 0 2px 8px rgba(0,0,0,0.04)',
          backdropFilter: 'blur(24px)',
          background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 40%, #3b82f6 100%)',
          px: { xs: 2.5, md: 4 },
          py: 2.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 2,
          transition: 'all 0.3s ease',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
          <Box
            sx={{
              width: 52, height: 52,
              borderRadius: '18px',
              background: 'rgba(255, 255, 255, 0.15)',
              backdropFilter: 'blur(10px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
              border: '1px solid rgba(255,255,255,0.2)',
            }}
          >
            <CalendarMonthRoundedIcon sx={{ fontSize: 28 }} />
          </Box>
          <Box>
            <Typography variant="h5" sx={{
              fontWeight: 800,
              color: 'white',
              letterSpacing: '-0.03em',
              fontSize: { xs: '1.3rem', md: '1.5rem' },
              lineHeight: 1.2,
              textShadow: '0 2px 8px rgba(0,0,0,0.1)'
            }}>
              Schedule Management
            </Typography>
            <Typography variant="body2" sx={{
              color: 'rgba(255, 255, 255, 0.8)',
              fontWeight: 500,
              mt: 0.3,
              fontSize: '0.85rem'
            }}>
              Configure doctor availability, time blocks & exception rules
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
          {selectedDoctorId && (
            <Chip
              label={`${doctors?.find(d => (d.user_id || d.id) === selectedDoctorId)?.first_name || 'Doctor'} Active`}
              sx={{
                bgcolor: 'rgba(255, 255, 255, 0.15)',
                color: 'white',
                fontWeight: 700,
                borderRadius: '12px',
                px: 1,
                height: 32,
                border: '1px solid rgba(255, 255, 255, 0.25)',
                backdropFilter: 'blur(10px)',
                fontSize: '0.8rem'
              }}
            />
          )}
          <Chip
            label="Admin Console"
            sx={{
              bgcolor: 'rgba(255, 255, 255, 0.15)',
              color: 'white',
              fontWeight: 700,
              borderRadius: '12px',
              px: 1,
              height: 32,
              border: '1px solid rgba(255, 255, 255, 0.25)',
              backdropFilter: 'blur(10px)',
              fontSize: '0.8rem'
            }}
          />
        </Box>
      </Box>

      {/* ─── Content Body ─── */}
      <Box sx={{
        flex: 1,
        minHeight: 0,
        position: 'relative',
        zIndex: 1,
      }}>
        {!selectedDoctorId && (
          <DoctorScheduleEditor
            doctor={{}}
            scheduleBlocks={[]}
            exceptionBlocks={[]}
            onScheduleUpdate={handleScheduleUpdate}
            isLoading={false}
            isDisabled
            selectDoctorProps={{
              selectedDoctorId,
              doctors: doctors || [],
              doctorsLoading,
              doctorsError,
              handleDoctorChange
            }}
          />
        )}

        {selectedDoctorId && (
          <>
            {scheduleLoading ? (
              <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
                <Box sx={{ textAlign: 'center' }}>
                  <CircularProgress size={48} sx={{ color: '#3b82f6', mb: 2 }} />
                  <Typography variant="body1" sx={{ color: '#64748b', fontWeight: 600 }}>
                    Loading schedule data...
                  </Typography>
                </Box>
              </Box>
            ) : scheduleError ? (
              <Alert severity="error" sx={{ borderRadius: '16px' }}>
                Failed to load schedule data. Please try again.
              </Alert>
            ) : doctorSchedule ? (
              <DoctorScheduleEditor
                doctor={doctorSchedule.doctor}
                scheduleBlocks={doctorSchedule.schedule_blocks}
                exceptionBlocks={doctorSchedule.exception_blocks}
                onScheduleUpdate={handleScheduleUpdate}
                isLoading={
                  updateScheduleBlocks.isPending ||
                  updateExceptionBlocks.isPending ||
                  updateDoctorSchedule.isPending
                }
                isDisabled={false}
                selectDoctorProps={{
                  selectedDoctorId,
                  doctors: doctors || [],
                  doctorsLoading,
                  doctorsError,
                  handleDoctorChange
                }}
              />
            ) : null}
          </>
        )}
      </Box>

      {/* Breathe animation keyframes */}
      <style>{`
        @keyframes breathe {
          0%, 100% { transform: scale(1); opacity: 0.6; }
          50% { transform: scale(1.15); opacity: 1; }
        }
      `}</style>
    </Box>
  );
};

export default AdminScheduleManagement;
