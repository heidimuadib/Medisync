import React, { useState, useCallback } from 'react';
import { Box, Typography, Accordion, AccordionSummary, AccordionDetails, Stack, Divider, IconButton, Button, Dialog, DialogTitle, DialogContent, DialogActions, Grid } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import HistoryIcon from '@mui/icons-material/History';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CloseIcon from '@mui/icons-material/Close';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import AssignmentIcon from '@mui/icons-material/Assignment';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import { type PastVisit, type MedicalCase } from '../brain/recordsTypes';
import { getPanelStyle } from './glassStyles';

interface Props {
  history: MedicalCase[];
  onResumeCase: (c: MedicalCase) => void;
  isDark: boolean;
  compact?: boolean; // For use inside ConsultationSheet
}

export const HistoryAccordion: React.FC<Props> = React.memo(({ history, onResumeCase, isDark, compact = false }) => {
  const panelStyle = getPanelStyle(isDark);
  const [selectedVisit, setSelectedVisit] = useState<PastVisit | null>(null);

  const handleClose = useCallback(() => setSelectedVisit(null), []);
  const handleSelectVisit = useCallback((visit: PastVisit) => setSelectedVisit(visit), []);

  if (history.length === 0 && !compact) {
    return (
      <Box sx={{ ...panelStyle, py: 6, textAlign: 'center', mb: 3 }}>
         <Typography variant="body1" color="text.secondary" sx={{ fontStyle: 'italic' }}>No previous medical threads found for this patient.</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ mb: compact ? 0 : 3 }}>
      <Stack spacing={2}>
         {history.map((medCase) => (
           <Accordion 
             key={medCase.caseId}
             defaultExpanded={compact}
             sx={{ 
               ...panelStyle, 
               p: 0, 
               overflow: 'hidden',
               '&:before': { display: 'none' },
               boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.2)' : '0 2px 10px rgba(0,0,0,0.05)',
               transition: 'transform 0.2s ease, box-shadow 0.2s ease',
               '&:hover': !compact ? { transform: 'translateY(-2px)' } : {}
             }}
           >
             <AccordionSummary 
               expandIcon={!compact ? <ExpandMoreIcon sx={{ color: 'primary.main' }} /> : null}
               onClick={(e) => {
                 if (!compact) {
                   // In main view, clicking header resumes case
                   e.stopPropagation();
                   onResumeCase(medCase);
                 }
               }}
               sx={{ 
                 px: 3, py: 1, 
                 cursor: 'pointer',
                 '& .MuiAccordionSummary-content': { alignItems: 'center', justifyContent: 'space-between' } 
               }}
             >
               <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                 <HistoryIcon sx={{ color: 'primary.main', fontSize: compact ? 20 : 24 }} />
                 <Box>
                   <Typography variant={compact ? "body2" : "subtitle1"} sx={{ fontWeight: 800 }}>{medCase.title}</Typography>
                   {!compact && (
                     <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                       {medCase.visits.length} clinical visits • Last visit: {new Date(medCase.lastVisitDate).toLocaleDateString()}
                     </Typography>
                   )}
                 </Box>
               </Box>
               
               {!compact && (
                 <Box 
                   sx={{ 
                     px: 2, 
                     py: 0.5, 
                     borderRadius: 2, 
                     bgcolor: 'primary.main', 
                     color: '#fff', 
                     fontSize: '0.8125rem', 
                     fontWeight: 800,
                     ml: 2,
                     transition: 'all 0.2s',
                     '&:hover': { bgcolor: 'primary.dark' }
                   }}
                 >
                   Open
                 </Box>
               )}
             </AccordionSummary>
             
             <AccordionDetails sx={{ px: compact ? 2 : 3, pb: 3, pt: 0 }}>
               {!compact && <Divider sx={{ mb: 2, opacity: 0.1 }} />}
               <Stack 
                 direction={compact ? "column" : "row"} 
                 spacing={2} 
                 sx={{ 
                   overflowX: compact ? 'visible' : 'auto', 
                   pb: 1, 
                   '&::-webkit-scrollbar': { height: 6 }, 
                   '&::-webkit-scrollbar-thumb': { bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)', borderRadius: 10 } 
                 }}
               >
                 {medCase.visits.map((visit) => (
                   <Box 
                     key={visit.id} 
                     onClick={() => handleSelectVisit(visit)}
                     sx={{ 
                       minWidth: compact ? '100%' : 280, 
                       p: 2, 
                       borderRadius: 2, 
                       cursor: 'pointer',
                       border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.1)'}`,
                       bgcolor: isDark ? 'rgba(15, 23, 42, 0.3)' : '#ffffff',
                       transition: 'border-color 0.15s ease, background-color 0.15s ease',
                       '&:hover': {
                         borderColor: 'primary.main',
                         bgcolor: isDark ? 'rgba(59, 130, 246, 0.05)' : 'rgba(59, 130, 246, 0.02)',
                         boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
                       }
                     }}
                   >
                     <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="caption" sx={{ fontWeight: 800, color: 'primary.main' }}>{new Date(visit.date).toLocaleDateString()}</Typography>
                        {compact && <ChevronRightIcon fontSize="small" sx={{ opacity: 0.5 }} />}
                     </Box>
                     <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.5 }}>{visit.diagnosis}</Typography>
                     {!compact && (
                       <>
                         <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>By {visit.doctor}</Typography>
                         <Typography variant="caption" color="text.secondary" sx={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', fontStyle: 'italic' }}>
                           "{visit.notes || 'No visit summary'}"
                         </Typography>
                       </>
                     )}
                   </Box>
                 ))}
               </Stack>
             </AccordionDetails>
           </Accordion>
         ))}
      </Stack>

      {/* VISIT DETAIL MODAL */}
      <Dialog 
        open={!!selectedVisit} 
        onClose={handleClose}
        maxWidth="md"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              borderRadius: 6,
              bgcolor: isDark ? '#0a0f1e' : '#ffffff', // Deeper, more solid background
              backgroundImage: 'none',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.8)',
              border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0,0,0,0.1)'}`,
              opacity: 1 // Force full opacity
            }
          }
        }}
      >
        {selectedVisit && (
          <>
            <DialogTitle sx={{ p: 4, pb: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography component="span" variant="h5" sx={{ fontWeight: 900, fontFamily: '"Outfit", sans-serif', display: 'block' }}>
                  Clinical Note
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 0.5 }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: 'primary.main', textTransform: 'uppercase', letterSpacing: 1.2 }}>
                    {new Date(selectedVisit.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </Typography>
                  <Box sx={{ width: 4, height: 4, borderRadius: '50%', bgcolor: 'text.secondary', opacity: 0.3 }} />
                  <Typography variant="caption" sx={{ fontWeight: 900, color: 'text.secondary' }}>
                    {selectedVisit.clinic || 'General Clinical Session'}
                  </Typography>
                </Box>
              </Box>
              <IconButton onClick={handleClose} sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }}>
                <CloseIcon />
              </IconButton>
            </DialogTitle>

            <DialogContent sx={{ p: 4, pt: 1 }}>
              <Box sx={{ mb: 4, p: 2.5, borderRadius: 3, bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}` }}>
                <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: 1, display: 'block', mb: 1 }}>
                  Chief Complaint / Reason for Visit
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 800, color: isDark ? '#fff' : 'text.primary' }}>
                  {selectedVisit.notes || 'No complaint documented.'}
                </Typography>
              </Box>

              <Grid container spacing={4}>
                {/* VITALS SECTION */}
                <Grid xs={12} md={4}>
                  <Box sx={{ p: 3, borderRadius: 4, bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}` }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, color: 'primary.main' }}>
                      <MonitorHeartIcon fontSize="small" />
                      <Typography variant="subtitle2" sx={{ fontWeight: 900, textTransform: 'uppercase' }}>Vitals Recorded</Typography>
                    </Box>
                    <Stack spacing={1.5}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>Weight / Height</Typography>
                        <Typography variant="caption" sx={{ fontWeight: 900 }}>{selectedVisit.vitals?.weight || '--'} kg / {selectedVisit.vitals?.height || '--'} cm</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>Blood Pressure</Typography>
                        <Typography variant="caption" sx={{ fontWeight: 900 }}>{selectedVisit.vitals?.bp?.includes('/') ? selectedVisit.vitals.bp : (selectedVisit.vitals?.bp || '--/--')} mmHg</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>Pulse / Temp</Typography>
                        <Typography variant="caption" sx={{ fontWeight: 900 }}>{selectedVisit.vitals?.hr || '--'} bpm / {selectedVisit.vitals?.temp || '--'} °C</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>O2 Saturation</Typography>
                        <Typography variant="caption" sx={{ fontWeight: 900 }}>{selectedVisit.vitals?.spo2 || '--'} %</Typography>
                      </Box>
                    </Stack>
                  </Box>
                </Grid>

                {/* SOAP NOTES */}
                <Grid xs={12} md={8}>
                  <Stack spacing={3}>
                    <Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, color: 'primary.main' }}>
                        <AssignmentIcon fontSize="small" />
                        <Typography variant="subtitle2" sx={{ fontWeight: 900, textTransform: 'uppercase' }}>SOAP Assessment</Typography>
                      </Box>
                      
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="body2" component="div">
                          <Box component="span" sx={{ fontWeight: 900, color: 'text.secondary', mr: 1 }}>Subjective:</Box>
                          {selectedVisit.soap?.s || 'No subjective notes recorded.'}
                        </Typography>
                      </Box>

                      <Box sx={{ mb: 2 }}>
                        <Typography variant="body2" component="div">
                          <Box component="span" sx={{ fontWeight: 900, color: 'text.secondary', mr: 1 }}>Objective:</Box>
                          {selectedVisit.soap?.o || 'No objective findings recorded.'}
                        </Typography>
                      </Box>

                      <Box sx={{ mb: 2, p: 2, borderRadius: 2, bgcolor: isDark ? 'rgba(59, 130, 246, 0.05)' : 'rgba(59, 130, 246, 0.03)', borderLeft: '4px solid #3b82f6' }}>
                        <Typography variant="body2" component="div">
                          <Box component="span" sx={{ fontWeight: 900, color: 'primary.main', mr: 1 }}>Diagnosis:</Box>
                          <Box component="span" sx={{ fontWeight: 800 }}>{selectedVisit.diagnosis}</Box>
                        </Typography>
                        {selectedVisit.soap?.a && <Typography variant="caption" sx={{ display: 'block', mt: 1, opacity: 0.8 }}>{selectedVisit.soap.a}</Typography>}
                      </Box>

                      <Box sx={{ mt: 3 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, color: 'success.main' }}>
                          <MyLocationIcon fontSize="small" />
                          <Typography variant="subtitle2" sx={{ fontWeight: 900, textTransform: 'uppercase' }}>Plan & Management</Typography>
                        </Box>
                        
                        <Stack spacing={2}>
                          {selectedVisit.soap?.planDiagnostics && (
                            <Box sx={{ p: 2, borderRadius: 2, bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}` }}>
                               <Typography variant="caption" sx={{ fontWeight: 800, color: 'success.main', display: 'block', mb: 0.5 }}>DIAGNOSTICS & TESTS</Typography>
                               <Typography variant="body2">{selectedVisit.soap.planDiagnostics}</Typography>
                            </Box>
                          )}
                          
                          {selectedVisit.soap?.planMedications && (
                            <Box sx={{ p: 2, borderRadius: 2, bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}` }}>
                               <Typography variant="caption" sx={{ fontWeight: 800, color: 'primary.main', display: 'block', mb: 0.5 }}>MEDICATION & RX</Typography>
                               <Typography variant="body2">{selectedVisit.soap.planMedications}</Typography>
                            </Box>
                          )}

                          {selectedVisit.soap?.planInstructions && (
                            <Box sx={{ p: 2, borderRadius: 2, bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}` }}>
                               <Typography variant="caption" sx={{ fontWeight: 800, color: 'warning.main', display: 'block', mb: 0.5 }}>SPECIAL INSTRUCTIONS</Typography>
                               <Typography variant="body2">{selectedVisit.soap.planInstructions}</Typography>
                            </Box>
                          )}

                          {selectedVisit.followUpDate && (
                            <Box sx={{ 
                              p: 2, 
                              borderRadius: 3, 
                              bgcolor: 'rgba(59, 130, 246, 0.05)', 
                              border: '1px dashed #3b82f6',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between'
                            }}>
                               <Typography variant="caption" sx={{ fontWeight: 900, color: 'primary.main', textTransform: 'uppercase' }}>Scheduled Follow-up</Typography>
                               <Typography variant="subtitle2" sx={{ fontWeight: 900 }}>{new Date(selectedVisit.followUpDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</Typography>
                            </Box>
                          )}

                          {selectedVisit.attachments && selectedVisit.attachments.length > 0 && (
                            <Box sx={{ mt: 3 }}>
                               <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, color: 'text.secondary' }}>
                                 <DescriptionOutlinedIcon fontSize="small" />
                                 <Typography variant="subtitle2" sx={{ fontWeight: 900, textTransform: 'uppercase' }}>Laboratory Results</Typography>
                               </Box>
                               <Stack direction="row" spacing={2} sx={{ overflowX: 'auto', pb: 1 }}>
                                 {selectedVisit.attachments.map((url, idx) => (
                                   <Box 
                                     key={idx}
                                     onClick={() => window.open(url, '_blank')}
                                     sx={{ 
                                       minWidth: 100,
                                       height: 100,
                                       borderRadius: 2.5,
                                       bgcolor: 'rgba(255,255,255,0.03)',
                                       border: '1px solid rgba(255,255,255,0.1)',
                                       display: 'flex',
                                       flexDirection: 'column',
                                       alignItems: 'center',
                                       justifyContent: 'center',
                                       cursor: 'pointer',
                                       gap: 1,
                                       transition: 'border-color 0.15s ease, background-color 0.15s ease',
                                       '&:hover': { bgcolor: 'rgba(255,255,255,0.08)', transform: 'translateY(-2px)', borderColor: 'primary.main' }
                                     }}
                                   >
                                      <DescriptionOutlinedIcon color="primary" />
                                      <Typography variant="caption" sx={{ fontWeight: 800 }}>Result {idx + 1}</Typography>
                                   </Box>
                                 ))}
                               </Stack>
                            </Box>
                          )}

                          {!(selectedVisit.soap?.planDiagnostics || selectedVisit.soap?.planMedications || selectedVisit.soap?.planInstructions || selectedVisit.followUpDate || (selectedVisit.attachments && selectedVisit.attachments.length > 0)) && (
                            <Typography variant="body2" sx={{ fontStyle: 'italic', color: 'text.secondary', pl: 1 }}>
                              No follow-up plan documented.
                            </Typography>
                          )}
                        </Stack>
                      </Box>
                    </Box>
                  </Stack>
                </Grid>
              </Grid>
            </DialogContent>

            <Divider sx={{ opacity: 0.1 }} />
            <DialogActions sx={{ p: 3, bgcolor: isDark ? 'rgba(0,0,0,0.2)' : '#f8fafc' }}>
              <Box sx={{ flex: 1, pl: 1 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>Attending Physician</Typography>
                <Typography variant="body2" sx={{ fontWeight: 900 }}>{selectedVisit.doctor}</Typography>
              </Box>
              <Button onClick={handleClose} variant="contained" sx={{ px: 4, borderRadius: 2, fontWeight: 800 }}>
                Close
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
});

HistoryAccordion.displayName = 'HistoryAccordion';
