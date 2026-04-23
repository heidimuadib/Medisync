import React, { useState } from 'react';
import {
  Box, useTheme, useMediaQuery, Drawer, IconButton,
  Typography, Alert, Snackbar, Slide, AppBar, Toolbar,
  Button, alpha,
  Stack
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import CloseIcon from '@mui/icons-material/Close';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import { useVitalsState, type VitalsPatient } from '../brain/useVitalsState';
import PatientListPanel from '../UI/PatientListPanel';
import VitalsInputPanel from '../UI/VitalsInputPanel';
import VitalsHistoryPanel from '../UI/VitalsHistoryPanel';

// ─── Static background ───────────────────────────────────────────────
const VitalsBackground: React.FC<{ isDark: boolean }> = React.memo(({ isDark }) => (
  <Box sx={{
    position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
    bgcolor: isDark ? '#060b16' : '#f0f4f8',
    backgroundImage: isDark
      ? 'radial-gradient(ellipse 70% 50% at 15% 25%, rgba(59,130,246,0.09) 0%, transparent 55%), radial-gradient(ellipse 50% 40% at 80% 70%, rgba(139,92,246,0.07) 0%, transparent 55%)'
      : 'radial-gradient(ellipse 70% 50% at 15% 25%, rgba(59,130,246,0.04) 0%, transparent 55%), radial-gradient(ellipse 50% 40% at 80% 70%, rgba(139,92,246,0.03) 0%, transparent 55%)',
  }} />
));

const SIDEBAR_WIDTH = 300;

// ─── Director ────────────────────────────────────────────────────────
const VitalsDirector: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [drawerOpen, setDrawerOpen] = useState(false);

  const {
    patients, selectedPatient, handleSelectPatient,
    searchQuery, setSearchQuery,
    patientsLoading, historyLoading, saving, toast,
    vitalsForm, bmi, bmiStatus,
    handleInputChange, handleSave, handleClear,
    history, historyFilter, setHistoryFilter,
  } = useVitalsState();

  const [showInput, setShowInput] = useState(true);

  const handlePatientSelect = (patient: VitalsPatient) => {
    handleSelectPatient(patient);
    if (isMobile) setDrawerOpen(false);
  };



  // ── Sidebar content (shared between permanent + drawer) ──────────
  const sidebarContent = (
    <PatientListPanel
      patients={patients}
      selectedId={selectedPatient?.id ?? null}
      onSelect={handlePatientSelect}
      search={searchQuery}
      onSearchChange={setSearchQuery}
      loading={patientsLoading}
      isDark={isDark}
    />
  );

  return (
    <Box sx={{
      position: 'relative',
      flex: 1,
      minHeight: 0,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      zIndex: 1,
    }}>
      <VitalsBackground isDark={isDark} />

      {/* ── Mobile AppBar ── */}
      {isMobile && (
        <AppBar position="static" elevation={0} sx={{
          bgcolor: isDark ? 'rgba(6,11,22,0.95)' : 'rgba(255,255,255,0.95)',
          borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'}`,
          backdropFilter: 'blur(12px)',
          flexShrink: 0,
        }}>
          <Toolbar sx={{ gap: 1.5 }}>
            <IconButton edge="start" onClick={() => setDrawerOpen(true)} sx={{ color: 'text.primary' }}>
              <MenuIcon />
            </IconButton>
            <MonitorHeartIcon sx={{ color: 'primary.main', fontSize: 22 }} />
            <Typography variant="h6" sx={{ fontWeight: 900, color: 'text.primary', flex: 1 }}>
              Vitals Entry
            </Typography>
            {selectedPatient && (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                  {selectedPatient?.name?.split(' ')[0]}
                </Typography>
                <IconButton
                  size="small"
                  onClick={() => setShowInput(!showInput)}
                  sx={{ color: 'primary.main', bgcolor: alpha(theme.palette.primary.main, 0.1) }}
                >
                  {showInput ? <KeyboardArrowUpIcon fontSize="small" /> : <KeyboardArrowDownIcon fontSize="small" />}
                </IconButton>
              </Stack>
            )}
          </Toolbar>
        </AppBar>
      )}

      {/* ── Main Layout ── */}
      <Box sx={{
        flex: 1,
        display: 'flex',
        overflow: 'hidden',
        position: 'relative',
        zIndex: 1,
      }}>
        {/* Desktop permanent sidebar */}
        {!isMobile && (
          <Box sx={{
            width: SIDEBAR_WIDTH,
            flexShrink: 0,
            height: '100%',
            borderRadius: '16px 0 0 16px',
            overflow: 'hidden',
            boxShadow: isDark
              ? '4px 0 24px rgba(0,0,0,0.4)'
              : '4px 0 24px rgba(0,0,0,0.06)',
          }}>
            {sidebarContent}
          </Box>
        )}

        {/* Mobile drawer */}
        {isMobile && (
          <Drawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            slotProps={{
              paper: {
                sx: {
                  width: '85vw', maxWidth: 320,
                  bgcolor: isDark ? '#0f172a' : '#fff',
                  backgroundImage: 'none',
                }
              }
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 2, borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'}` }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Patients</Typography>
              <IconButton onClick={() => setDrawerOpen(false)} size="small"><CloseIcon /></IconButton>
            </Box>
            <Box sx={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              {sidebarContent}
            </Box>
          </Drawer>
        )}

        {/* ── Right Panel: Input + History ── */}
        <Box sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          borderRadius: isMobile ? 0 : '0 16px 16px 0',
          bgcolor: isDark ? 'rgba(15,23,42,0.85)' : 'rgba(255,255,255,0.92)',
          backdropFilter: 'blur(20px)',
          boxShadow: isDark
            ? '0 8px 40px rgba(0,0,0,0.5)'
            : '0 8px 40px rgba(0,0,0,0.1)',
          border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.8)'}`,
        }}>
          {/* Desktop Header */}
          {!isMobile && (
            <Box sx={{
              px: 3, py: 2, flexShrink: 0,
              display: 'flex', alignItems: 'center', gap: 1.5,
              borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`,
            }}>
              <MonitorHeartIcon sx={{ color: 'primary.main', fontSize: 22 }} />
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 900, lineHeight: 1.2 }}>Vitals Entry</Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  GSY Pharma Clinical Operations
                </Typography>
              </Box>

              <Box sx={{ flex: 1 }} />

              {selectedPatient && (
                <Button
                  size="small"
                  onClick={() => setShowInput(!showInput)}
                  startIcon={showInput ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
                  sx={{
                    fontWeight: 800,
                    borderRadius: 2,
                    textTransform: 'none',
                    color: showInput ? 'text.secondary' : 'primary.main',
                    bgcolor: showInput ? 'transparent' : alpha(theme.palette.primary.main, 0.1),
                    '&:hover': {
                      bgcolor: showInput ? alpha(theme.palette.divider, 0.05) : alpha(theme.palette.primary.main, 0.15)
                    }
                  }}
                >
                  {showInput ? 'Hide Form' : 'Show Form'}
                </Button>
              )}
            </Box>
          )}

          {/* Single scrollable area for Input + History */}
          <Box sx={{
            flex: 1,
            overflowY: 'auto',
            '&::-webkit-scrollbar': { width: 4 },
            '&::-webkit-scrollbar-thumb': { bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)', borderRadius: 10 }
          }}>
            {showInput && (
              <Box sx={{
                borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`,
                bgcolor: isDark ? 'rgba(255,255,255,0.01)' : 'rgba(0,0,0,0.01)'
              }}>
                <VitalsInputPanel
                  patient={selectedPatient}
                  form={vitalsForm}
                  bmi={bmi}
                  bmiStatus={bmiStatus}
                  onChange={handleInputChange}
                  onSave={handleSave}
                  onClear={handleClear}
                  saving={saving}
                  isDark={isDark}
                />
              </Box>
            )}
            <VitalsHistoryPanel
              history={history}
              loading={historyLoading}
              filter={historyFilter}
              onFilterChange={setHistoryFilter}
              isDark={isDark}
            />
          </Box>
        </Box>
      </Box>

      {/* ── Toast Notification ── */}
      <Snackbar
        open={!!toast}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        slots={{ transition: Slide as any }}
        sx={{ zIndex: 9999 }}
      >
        <Alert
          severity={toast?.type || 'success'}
          variant="filled"
          sx={{
            borderRadius: 3, fontWeight: 700,
            boxShadow: '0 8px 32px rgba(0,0,0,0.25)',
            '& .MuiAlert-icon': { alignItems: 'center' }
          }}
        >
          {toast?.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default VitalsDirector;

