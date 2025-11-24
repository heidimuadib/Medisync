import React, { useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Alert,
  CircularProgress,
  Divider,
  Chip,
} from '@mui/material';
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

  // Page should always render; show inline states instead of blank page

  return (
    <Box
      sx={{
        p: 3,
        background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
      }}
    >
      {/* Header (compact + modern) */}
      <Box
        sx={{
          position: 'sticky',
          top: 24,
          zIndex: 1000,
          borderRadius: '24px',
          border: '1px solid rgba(255, 255, 255, 0.5)',
          boxShadow: '0 4px 24px -1px rgba(0, 0, 0, 0.05)',
          backdropFilter: 'blur(20px)',
          background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 50%, #1e3a8a 100%)',
          px: 3,
          py: 2.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 2,
          transition: 'all 0.3s ease',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: '16px',
              background: 'rgba(255, 255, 255, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              boxShadow: '0 8px 20px rgba(0, 0, 0, 0.2)',
              fontSize: 24,
            }}
          >
            ⏱️
          </Box>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800, color: 'white', letterSpacing: '-0.02em', mb: 0.5 }}>
              Schedule Management
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.9)', fontWeight: 500 }}>
              Configure availability, blocks, and exception rules
            </Typography>
          </Box>
        </Box>
        <Chip
          label="Admin Tools"
          sx={{
            bgcolor: 'rgba(255, 255, 255, 0.2)',
            color: 'white',
            fontWeight: 700,
            borderRadius: '12px',
            px: 1,
            height: 32,
            border: '1px solid rgba(255, 255, 255, 0.3)',
            backdropFilter: 'blur(10px)'
          }}
        />
      </Box>

      {/* Scrollable body */}
      <Box sx={{
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        overflowX: 'hidden',
        '&::-webkit-scrollbar': { display: 'none' },
        scrollbarWidth: 'none',
        msOverflowStyle: 'none'
      }}>
        {/* Main Dedicated Editor Container (unchanged) */}
        <Box sx={{
          p: 0,
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '24px',
          bgcolor: 'rgba(255, 255, 255, 0.8)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.5)',
          overflow: 'hidden',
          position: 'relative',
          boxShadow: '0 20px 50px rgba(0,0,0,0.05)',
        }}>
          {/* Editor Body */}
          <Box sx={{ p: 4, background: 'linear-gradient(180deg, rgba(255,255,255,0.5) 0%, rgba(248,250,252,0.5) 100%)' }}>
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
                    <CircularProgress />
                  </Box>
                ) : scheduleError ? (
                  <Alert severity="error">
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
        </Box>
      </Box>
    </Box>
  );
};

export default AdminScheduleManagement;
