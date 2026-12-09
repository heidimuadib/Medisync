import React, { lazy, Suspense } from 'react';
import { Box, Button, useTheme, Typography, CircularProgress, Snackbar, Alert } from '@mui/material';
import { SaveOutlined, CheckCircleOutlined, AssignmentOutlined, AddCircleOutlined } from '@mui/icons-material';
import { useRecordsState } from './brain/useRecordsState';
import { HeaderSection } from './UI/HeaderSection';
import { PatientSelector } from './UI/PatientSelector';

// Plain white surfaces (spec §3).
const surfaceSx = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '6px',
  boxShadow: 'none',
} as const;
const panelSx = { ...surfaceSx, padding: 3, position: 'relative' as const, overflow: 'hidden' as const };

/**
 * DoctorRecordsScreen — Performance-Optimized v2
 * 
 * Key optimizations:
 * 1. Lazy-load ConsultationSheet & HistoryAccordion (heavy components only
 *    needed after user interaction — not on initial paint)
 * 2. Fixed layout: sidebar stays pinned, only content area scrolls
 * 3. Uses calc(100vh - offset) to fill exactly the remaining viewport
 * 4. Suspense boundaries with lightweight fallbacks
 */

// Lazy-load heavy components — they contain complex forms, dialogs, calendars
const ConsultationSheet = lazy(() => 
  import('./UI/ConsultationSheet').then(m => ({ default: m.ConsultationSheet }))
);
const HistoryAccordion = lazy(() => 
  import('./UI/HistoryAccordion').then(m => ({ default: m.HistoryAccordion }))
);

// Lightweight loading fallback — plain text.
const SectionLoader: React.FC = () => (
  <Box sx={{
    p: 4,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 200,
    borderRadius: '6px',
    bgcolor: '#ffffff',
    border: '1px solid #e2e8f0',
  }}>
    <CircularProgress size={28} />
    <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 700 }}>
      Loading…
    </Typography>
  </Box>
);

const HistoryLoading: React.FC = () => (
  <Box sx={{ p: 4, display: 'flex', alignItems: 'center', gap: 2, borderRadius: '6px', bgcolor: '#ffffff', border: '1px solid #e2e8f0' }}>
    <CircularProgress size={28} />
    <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 700 }}>
      Loading history…
    </Typography>
  </Box>
);

export const DoctorRecordsScreen: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  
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
    handleAttachFiles,
    loadMorePatients,
    hasMore,
    historyLoading,
    toast,
    setToast
  } = useRecordsState();

  if (error) {
     return (
        <Box sx={{ p: 4, height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#f8fafc' }}>
           <Box sx={{
             p: 4,
             borderRadius: '6px',
             bgcolor: '#ffffff',
             border: '1px solid #ef4444',
             color: '#0f172a',
             fontWeight: 700,
             maxWidth: 500,
             textAlign: 'center',
             boxShadow: 'none'
           }}>
             <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>Error</Typography>
             <Typography variant="body2">{error}</Typography>
           </Box>
        </Box>
     );
  }

  return (
    <Box sx={{ 
      display: 'flex', 
      flexDirection: 'column',
      position: 'relative',
      flex: 1,
      minHeight: 0,
      overflow: 'hidden',
      color: '#0f172a',
      boxSizing: 'border-box',
    }}>
      {/* Header — compact, non-scrolling */}
      <Box sx={{ flexShrink: 0 }}>
        <HeaderSection 
          patientName={patient.name} 
          referenceId={patient.id} 
          status={status} 
          isDark={isDark} 
        />
      </Box>

      {/* Main Grid: Sidebar (fixed) + Content (scrollable) */}
      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: { xs: '1fr', md: '260px 1fr' }, 
        gap: 3, 
        flex: 1, 
        overflow: 'hidden',
        minHeight: 0, // Critical: allows flex child to shrink below content size
      }}>
        {/* Left: Patient Sidebar — NEVER scrolls with content */}
        <Box sx={{ 
          overflow: 'hidden', 
          display: { xs: 'none', md: 'block' },
          height: '100%', // Fill the grid cell
        }}>
          <PatientSelector 
            patients={patients} 
            selectedId={selectedId} 
            onSelect={setSelectedId} 
            search={search}
            onSearchChange={setSearch}
            isDark={isDark} 
            loading={loading}
            onLoadMore={loadMorePatients}
            hasMore={hasMore}
          />
        </Box>
        
        {/* Right: Content Area — THIS is the only thing that scrolls */}
        <Box sx={{ 
          display: 'flex', 
          flexDirection: 'column', 
          gap: 3, 
          overflowY: 'auto', 
          overflowX: 'hidden',
          pr: 1,
          minHeight: 0, // Critical: enables scroll containment
          '&::-webkit-scrollbar': { width: 6 },
          '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(15,23,42,0.1)', borderRadius: 10 }
        }}>
          
          {patients.length === 0 ? (
             <Box sx={{ ...panelSx, flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', p: 6 }}>
                <Box sx={{ width: 80, height: 80, borderRadius: '50%', bgcolor: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 3 }}>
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
                     <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                        <Typography variant="h6" sx={{ fontWeight: 800 }}>Medical Cases & Threads</Typography>
                        <Button 
                          variant="contained" 
                          color="primary" 
                          startIcon={<AddCircleOutlined />}
                          onClick={onStartNewThread}
                          sx={{ fontWeight: 800, borderRadius: '6px' }}
                        >
                          Start New Medical Thread
                        </Button>
                     </Box>
                     
                     {historyLoading ? (
                       <HistoryLoading />
                     ) : (
                       <Suspense fallback={<SectionLoader />}>
                         <HistoryAccordion 
                           history={history} 
                           onResumeCase={handleResumeCase} 
                           isDark={isDark} 
                         />
                       </Suspense>
                     )}
                   </Box>
                 )}

                {activeSession && (
                  <Box sx={{ 
                    display: 'grid', 
                    gridTemplateColumns: { xs: '1fr', lg: '1fr 350px' }, 
                    gap: 3, 
                    alignItems: 'start' 
                  }}>
                    {/* Main Clinical Form */}
                    <Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                         <Typography variant="h6" sx={{ fontWeight: 800 }}>Clinical Session</Typography>
                         <Button 
                           variant="outlined" 
                           color="error" 
                           onClick={() => setActiveSession(false)}
                           sx={{ fontWeight: 800, borderRadius: '6px' }}
                         >
                           Exit Session
                         </Button>
                      </Box>
                      
                      {historyLoading ? (
                        <HistoryLoading />
                      ) : (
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
                      )}
                      
                      {/* Action Footer */}
                      <Box sx={{
                        ...surfaceSx,
                        mt: 3,
                        p: 3,
                        display: 'flex',
                        justifyContent: 'flex-end',
                        gap: 2,
                        mb: 4,
                        position: 'sticky',
                        bottom: 0,
                        zIndex: 10,
                      }}>
                        <Button
                          variant="outlined"
                          color="inherit"
                          onClick={handleSaveDraft}
                          startIcon={<SaveOutlined />}
                          sx={{ fontWeight: 700, borderRadius: '6px', px: 3 }}
                        >
                          Save Draft
                        </Button>
                        <Button
                          size="large"
                          variant="contained"
                          color="primary"
                          onClick={handleComplete}
                          startIcon={<CheckCircleOutlined />}
                          sx={{ fontWeight: 700, borderRadius: '6px', px: 6 }}
                        >
                          Complete Consultation
                        </Button>
                      </Box>
                    </Box>

                    {/* Side History Panel — sticky within scroll context */}
                    <Box sx={{ 
                      position: 'sticky', 
                      top: 0,
                      display: { xs: 'none', lg: 'block' },
                    }}>
                       <Typography variant="subtitle2" sx={{ fontWeight: 900, mb: 2, color: 'text.secondary' }}>
                         Case history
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
                         <Box sx={{ ...panelSx, p: 3, textAlign: 'center' }}>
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
        </Box>
      </Box>

      {/* Modern Toast Notification */}
      <Snackbar 
        open={toast?.open || false} 
        autoHideDuration={4000} 
        onClose={() => setToast(prev => prev ? { ...prev, open: false } : null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert 
          onClose={() => setToast(prev => prev ? { ...prev, open: false } : null)} 
          severity={toast?.severity || 'success'} 
          variant="filled"
          sx={{
            width: '100%',
            borderRadius: '6px',
            boxShadow: 'none',
            fontWeight: 800,
            alignItems: 'center'
          }}
        >
          {toast?.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};
