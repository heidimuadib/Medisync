import React from 'react';
import { Box, Button, useTheme, Typography, Alert } from '@mui/material';
import { SaveOutlined, CheckCircleOutlined, AssignmentOutlined, AddCircleOutlined } from '@mui/icons-material';
import { useRecordsState } from './brain/useRecordsState';
import { HeaderSection } from './UI/HeaderSection';
import { PatientSelector } from './UI/PatientSelector';
import { ConsultationSheet } from './UI/ConsultationSheet';
import { HistoryAccordion } from './UI/HistoryAccordion';
import { getGlassStyle, getPanelStyle } from './UI/glassStyles';

export const DoctorRecordsScreen: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const glassStyle = getGlassStyle(isDark);
  const panelStyle = getPanelStyle(isDark);
  
  const { 
    patients,
    selectedId,
    setSelectedId,
    search,
    setSearch,
    patient, 
    history, 
    activeSession,
    setActiveSession,
    handleResumeCase,
    onStartNewThread,
    form,
    updateForm,
    status, 
    loading,
    error,
    handleSaveDraft, 
    handleComplete,
    attachedFiles,
    handleAttachFiles
  } = useRecordsState();

  // We remove the global loading overlay to prevent the "whole screen" loading the user described.
  // Component-level loading (like in PatientSelector) will handle the feedback.

  if (error) {
     return (
        <Box sx={{ p: 4, height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: isDark ? '#0f172a' : '#f8fafc' }}>
           <Alert severity="error" variant="filled" sx={{ borderRadius: 3, fontWeight: 700, px: 4, py: 2 }}>
              {error}
           </Alert>
        </Box>
     );
  }

  return (
    <Box sx={{ 
      p: 3, 
      height: '100vh', 
      display: 'flex', 
      flexDirection: 'column',
      bgcolor: isDark ? '#0f172a' : '#f8fafc',
      overflow: 'hidden'
    }}>
      <HeaderSection 
        patientName={patient.name} 
        referenceId={patient.id} 
        status={status} 
        isDark={isDark} 
      />

      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: '260px 1fr', 
        gap: 3, 
        flex: 1, 
        overflow: 'hidden',
        mt: 1 
      }}>
        {/* Left: Patient Queue Selector */}
        <Box sx={{ overflow: 'hidden' }}>
          <PatientSelector 
            patients={patients} 
            selectedId={selectedId} 
            onSelect={setSelectedId} 
            search={search}
            onSearchChange={setSearch}
            isDark={isDark} 
            loading={loading}
          />
        </Box>
        
        {/* Right: Unified Consultation Session Area */}
        <Box sx={{ 
          display: 'flex', 
          flexDirection: 'column', 
          gap: 3, 
          overflowY: 'auto', 
          pr: 1,
          '&::-webkit-scrollbar': { width: 6 },
          '&::-webkit-scrollbar-thumb': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.1)', borderRadius: 10 }
        }}>
          
          {patients.length === 0 ? (
             <Box sx={{ ...panelStyle, flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', p: 6 }}>
                <Box sx={{ width: 80, height: 80, borderRadius: '50%', bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 3 }}>
                   <AssignmentOutlined sx={{ fontSize: 40, color: 'text.secondary', opacity: 0.5 }} />
                </Box>
                <Typography variant="h5" sx={{ fontWeight: 800, mb: 1, fontFamily: '"Outfit", sans-serif' }}>No Patient Records Found</Typography>
                <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 350 }}>We couldn't find any patients matching your search or in the database.</Typography>
             </Box>
          ) : (
             <>
                {/* Case Selection/Navigation Area */}
                {!activeSession && (
                  <Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                       <Typography variant="h6" sx={{ fontWeight: 800 }}>Medical Cases & Threads</Typography>
                       <Button 
                         variant="contained" 
                         color="primary" 
                         startIcon={<AddCircleOutlined />}
                         onClick={onStartNewThread}
                         sx={{ fontWeight: 800, borderRadius: 2 }}
                       >
                         Start New Medical Thread
                       </Button>
                    </Box>
                    <HistoryAccordion 
                      history={history} 
                      onResumeCase={handleResumeCase} 
                      isDark={isDark} 
                    />
                  </Box>
                )}

                {activeSession && (
                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: 3, alignItems: 'start' }}>
                    {/* Main Clinical Form */}
                    <Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                         <Typography variant="h6" sx={{ fontWeight: 800 }}>Clinical Session</Typography>
                         <Button 
                           variant="outlined" 
                           color="error" 
                           onClick={() => setActiveSession(false)}
                           sx={{ fontWeight: 800, borderRadius: 2 }}
                         >
                           Exit Session
                         </Button>
                      </Box>
                      
                      <ConsultationSheet 
                        form={form} 
                        updateForm={updateForm} 
                        isDark={isDark} 
                        patient={patient}
                        attachedFiles={attachedFiles}
                        onAttachFiles={handleAttachFiles}
                      />
                      
                      {/* Action Footer */}
                      <Box sx={{ ...glassStyle, mt: 3, p: 3, display: 'flex', justifyContent: 'flex-end', gap: 2, mb: 4 }}>
                        <Button 
                          variant="outlined" 
                          color="inherit" 
                          onClick={handleSaveDraft}
                          startIcon={<SaveOutlined />}
                          sx={{ fontWeight: 700, borderRadius: 2, px: 3 }}
                        >
                          Save Draft
                        </Button>
                        <Button 
                          size="large"
                          variant="contained" 
                          color="primary" 
                          onClick={handleComplete}
                          startIcon={<CheckCircleOutlined />}
                          sx={{ fontWeight: 700, borderRadius: 2, px: 6 }}
                        >
                          Complete Consultation
                        </Button>
                      </Box>
                    </Box>

                    {/* Side History Panel (The "Mobile Folder" experience) */}
                    <Box sx={{ position: 'sticky', top: 0 }}>
                       <Typography variant="subtitle2" sx={{ fontWeight: 900, mb: 2, textTransform: 'uppercase', letterSpacing: 1.2, color: 'primary.main' }}>
                         Case History
                       </Typography>
                       <HistoryAccordion 
                          history={history.filter(h => h.caseId === form.caseId)} 
                          onResumeCase={() => {}} 
                          isDark={isDark} 
                          compact={true}
                       />
                       {form.caseId === null && (
                         <Box sx={{ ...panelStyle, p: 3, textAlign: 'center' }}>
                            <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                              New Thread: No past visits to show for this session.
                            </Typography>
                         </Box>
                       )}
                    </Box>
                  </Box>
                )}
             </>
          )}

          {/* Bottom Spacer */}
          <Box sx={{ height: 40 }} />
        </Box>
      </Box>
    </Box>
  );
};

