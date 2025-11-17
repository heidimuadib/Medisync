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
        bgcolor: 'linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      {/* Header (compact + modern) */}
      <Box
        sx={{
          position: 'sticky',
          top: 16,
          zIndex: 10,
          borderRadius: 2,
          border: '1px solid #e5e7eb',
          boxShadow: '0 6px 18px rgba(15,23,42,0.08)',
          backdropFilter: 'blur(12px)',
          background: 'rgba(255,255,255,0.9)',
          px: 2.5,
          py: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1.5,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 1.5,
              background: 'linear-gradient(135deg, #38bdf8 0%, #0ea5e9 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              boxShadow: '0 6px 20px rgba(14,165,233,0.25)',
              fontSize: 22,
              fontWeight: 700,
            }}
          >
            ⏱️
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#0f172a', letterSpacing: '-0.01em', lineHeight: 1.2 }}>
              Schedule Management
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              Configure availability, blocks, and exception rules
            </Typography>
          </Box>
        </Box>
        <Chip
          label="Admin tools"
          sx={{
            bgcolor: 'rgba(14,165,233,0.12)',
            color: '#0369a1',
            fontWeight: 600,
            letterSpacing: '0.05em',
          }}
        />
      </Box>

      {/* Scrollable body */}
      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden' }}>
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
    </Box>
  );
};

export default AdminScheduleManagement;
