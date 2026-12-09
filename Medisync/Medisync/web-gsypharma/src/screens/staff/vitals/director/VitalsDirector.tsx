import React, { useState } from 'react';
import {
  Box, useTheme, useMediaQuery, Drawer, IconButton,
  Typography, Alert, Snackbar, Slide, AppBar, Toolbar,
  Button,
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

const SIDEBAR_WIDTH = 300;

/**
 * Vitals director (spec §4.18). Plain white layout — the old one had
 * radial-gradient background blobs (including purple), a glass right
 * panel with blur(20px), and a blurred mobile AppBar.
 */
const VitalsDirector: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [drawerOpen, setDrawerOpen] = useState(false);

  const {
    patients, selectedPatient, handleSelectPatient,
    searchQuery, setSearchQuery,
    patientsLoading, historyLoading, saving, toast, formError,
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
      background: '#ffffff',
    }}>
      {/* ── Mobile AppBar ── */}
      {isMobile && (
        <AppBar position="static" elevation={0} sx={{
          bgcolor: '#ffffff',
          borderBottom: '1px solid rgba(0,0,0,0.07)',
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
                  sx={{ color: 'primary.main', bgcolor: 'rgba(59,130,246,0.1)' }}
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
            overflow: 'hidden',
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
                  bgcolor: '#ffffff',
                  backgroundImage: 'none',
                }
              }
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 2, borderBottom: '1px solid rgba(0,0,0,0.07)' }}>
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
          bgcolor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: isMobile ? 0 : '6px',
        }}>
          {/* Desktop Header */}
          {!isMobile && (
            <Box sx={{
              px: 3, py: 2, flexShrink: 0,
              display: 'flex', alignItems: 'center', gap: 1.5,
              borderBottom: '1px solid rgba(0,0,0,0.06)',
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
                    borderRadius: '6px',
                    textTransform: 'none',
                    color: showInput ? 'text.secondary' : 'primary.main',
                    bgcolor: showInput ? 'transparent' : 'rgba(59,130,246,0.1)',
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
            '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(0,0,0,0.1)', borderRadius: 10 }
          }}>
            {showInput && (
              <Box sx={{
                borderBottom: '1px solid rgba(0,0,0,0.06)',
                bgcolor: 'rgba(0,0,0,0.01)'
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
                  error={formError}
                />
              </Box>
            )}
            <VitalsHistoryPanel
              history={history}
              loading={historyLoading}
              filter={historyFilter}
              onFilterChange={setHistoryFilter}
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
            borderRadius: '6px', fontWeight: 700,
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
