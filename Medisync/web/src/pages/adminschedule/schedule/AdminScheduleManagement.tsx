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
    <Box sx={{ p: 3, bgcolor: 'linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)', minHeight: '100vh', display: 'flex', flexDirection: 'column', gap: 2 }}>
      {/* Header (modern aesthetic) */}
      <Box sx={{
        position: 'sticky', top: 0, zIndex: 1,
        bgcolor: 'rgba(255,255,255,0.92)', borderRadius: 3, boxShadow: 3,
        border: '1px solid #e2e8f0',
        backdropFilter: 'blur(6px)',
        overflow: 'hidden',
      }}>
        <Box sx={{ p: 3, pt: 2.25, pb: 2 }}>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#0f172a', mb: 0.25, letterSpacing: '-0.01em' }}>Schedule Management</Typography>
          <Typography variant="body1" sx={{ color: '#475569' }}>Manage doctor schedules, availability blocks, and exceptions</Typography>
        </Box>
      </Box>

      {/* Main Dedicated Editor Container (unchanged) */}
      <Box sx={{
        p: 0,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 4,
        bgcolor: 'white',
        border: '1px solid #e2e8f0',
        overflow: 'hidden',
        position: 'relative',
        boxShadow: '0 12px 40px rgba(2,6,23,0.05)',
      }}>
        {/* Editor Body */}
        <Box sx={{ p: 3, background: 'linear-gradient(180deg, #ffffff 0%, #fbfdff 100%)' }}>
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
                doctors,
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
                    doctors,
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
  );
};

export default AdminScheduleManagement;
