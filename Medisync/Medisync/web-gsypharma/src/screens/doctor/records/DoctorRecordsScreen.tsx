import React, { lazy, Suspense, useMemo } from 'react';
import { Box, Button, useTheme, Typography, CircularProgress } from '@mui/material';
import { SaveOutlined, CheckCircleOutlined, AssignmentOutlined, AddCircleOutlined } from '@mui/icons-material';
import { useRecordsState } from './brain/useRecordsState';
import { HeaderSection } from './UI/HeaderSection';
import { PatientSelector } from './UI/PatientSelector';
import { getGlassStyle, getPanelStyle } from './UI/glassStyles';
import { ModernBackground } from './UI/ModernBackground';

/**
 * DoctorRecordsScreen — Performance-Optimized
 * 
 * Key optimizations:
 * 1. Lazy-load ConsultationSheet & HistoryAccordion (heavy components only
 *    needed after user interaction — not on initial paint)
 * 2. Removed reference to undefined `Alert` component (was causing runtime error)
 * 3. Memoized style calculations
 * 4. Suspense boundaries with lightweight fallbacks
 */

// Lazy-load heavy components — they contain complex forms, dialogs, calendars
const ConsultationSheet = lazy(() => 
  import('./UI/ConsultationSheet').then(m => ({ default: m.ConsultationSheet }))
);
const HistoryAccordion = lazy(() => 
  import('./UI/HistoryAccordion').then(m => ({ default: m.HistoryAccordion }))
);

// Lightweight loading fallback (no spinner — just a skeleton pulse)
const SectionLoader: React.FC = () => (
  <Box sx={{ 
    p: 4, 
    display: 'flex', 
    alignItems: 'center', 
    justifyContent: 'center',
    minHeight: 200,
    borderRadius: 4,
    bgcolor: 'rgba(255,255,255,0.02)',
  }}>
    <CircularProgress size={28} sx={{ opacity: 0.4 }} />
  </Box>
);

export const DoctorRecordsScreen: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const glassStyle = useMemo(() => getGlassStyle(isDark), [isDark]);
  const panelStyle = useMemo(() => getPanelStyle(isDark), [isDark]);
  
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

  if (error) {
     return (
        <Box sx={{ p: 4, height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: isDark ? '#0f172a' : '#f8fafc' }}>
           <Box sx={{ 
             p: 4, 
             borderRadius: 4, 
             bgcolor: '#ef4444', 
             color: '#fff', 
             fontWeight: 700, 
             maxWidth: 500,
             textAlign: 'center',
             boxShadow: '0 10px 30px rgba(239, 68, 68, 0.3)'
           }}>
             <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>Error</Typography>
             <Typography variant="body2">{error}</Typography>
           </Box>
        </Box>
     );
  }

  return (
    <Box sx={{ 
      p: 2, 
      height: '100vh', 
      display: 'flex', 
      flexDirection: 'column',
      position: 'relative',
      overflow: 'hidden',
      color: isDark ? '#f1f5f9' : '#0f172a'
    }}>
      <ModernBackground />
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
                    <Suspense fallback={<SectionLoader />}>
                      <HistoryAccordion 
                        history={history} 
                        onResumeCase={handleResumeCase} 
                        isDark={isDark} 
                      />
                    </Suspense>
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
                      
                      <Suspense fallback={<SectionLoader />}>
                        <ConsultationSheet 
                          form={form} 
                          updateForm={updateForm} 
                          isDark={isDark} 
                          patient={patient}
                          attachedFiles={attachedFiles}
                          onAttachFiles={handleAttachFiles}
                        />
                      </Suspense>
                      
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

                    {/* Side History Panel */}
                    <Box sx={{ position: 'sticky', top: 0 }}>
                       <Typography variant="subtitle2" sx={{ fontWeight: 900, mb: 2, textTransform: 'uppercase', letterSpacing: 1.2, color: 'primary.main' }}>
                         Case History
                       </Typography>
                       <Suspense fallback={<SectionLoader />}>
                         <HistoryAccordion 
                            history={history.filter(h => h.caseId === form.caseId)} 
                            onResumeCase={() => {}} 
                            isDark={isDark} 
                            compact={true}
                         />
                       </Suspense>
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
