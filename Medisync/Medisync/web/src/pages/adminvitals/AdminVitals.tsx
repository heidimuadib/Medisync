import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  TextField,
  Typography,
  Chip,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

import {
  AdminPatientVital,
  AdminVitalsPatient,
  AdminVitalsPayload,
  createAdminPatientVitals,
  fetchAdminPatientVitalsHistory,
  fetchAdminVitalsPatients,
} from '../../services/adminVitals.service';
import PatientListPanel from './components/PatientListPanel';
import VitalsHistoryPanel from './components/VitalsHistoryPanel';
import { getPatientDisplayName, normalizePatient } from './utils';

export default function AdminVitals() {
  const [patients, setPatients] = useState<AdminVitalsPatient[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [patientsError, setPatientsError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);

  const [vitals, setVitals] = useState<AdminPatientVital[]>([]);
  const [loadingVitals, setLoadingVitals] = useState(false);
  const [vitalsError, setVitalsError] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const selectedPatient = useMemo(
    () => patients.find((patient) => patient.id === selectedPatientId),
    [patients, selectedPatientId]
  );

  const loadPatients = useCallback(async (search?: string) => {
    setLoadingPatients(true);
    setPatientsError(null);
    try {
      const response = await fetchAdminVitalsPatients(search);
      const list = (response.patients ?? []).map(normalizePatient);

      const selfByUserId = new Map<string, AdminVitalsPatient>();
      const selfByEmail = new Map<string, AdminVitalsPatient>();

      for (const p of list) {
        if (p.relationship_to_user === 'SELF') {
          if (p.user_id) selfByUserId.set(String(p.user_id), p);
          if (p.email) selfByEmail.set(String(p.email).toLowerCase(), p);
        }
      }

      const enriched = list.map((p) => {
        if (p.relationship_to_user && p.relationship_to_user !== 'SELF') {
          const hasPrimary = Boolean((p.primary_first_name && p.primary_first_name.trim()) || (p.primary_last_name && p.primary_last_name.trim()));
          if (!hasPrimary) {
            let primary: AdminVitalsPatient | undefined;
            if (p.user_id && selfByUserId.has(String(p.user_id))) {
              primary = selfByUserId.get(String(p.user_id));
            } else if (p.email && selfByEmail.has(String(p.email).toLowerCase())) {
              primary = selfByEmail.get(String(p.email).toLowerCase());
            }
            if (primary) {
              return {
                ...p,
                primary_first_name: primary.first_name || p.primary_first_name || null,
                primary_last_name: primary.last_name || p.primary_last_name || null,
                primary_email: primary.email || (p as any).primary_email || null,
              } as AdminVitalsPatient;
            }
          }
        }
        return p;
      });

      setPatients(enriched);
      setSelectedPatientId((prev) => {
        if (prev && enriched.some((patient) => patient.id === prev)) {
          return prev;
        }
        return enriched.length > 0 ? enriched[0].id : null;
      });
    } catch (error: any) {
      console.error('Failed to load patients', error);
      setPatientsError(error?.response?.data?.message || error?.message || 'Failed to load patients');
      setPatients([]);
      setSelectedPatientId(null);
    } finally {
      setLoadingPatients(false);
    }
  }, []);

  useEffect(() => {
    loadPatients('');
  }, [loadPatients]);

  useEffect(() => {
    const handle = setTimeout(() => {
      loadPatients(searchTerm.trim());
    }, 300);
    return () => clearTimeout(handle);
  }, [searchTerm, loadPatients]);

  const loadVitals = useCallback(async (patientId: string | null) => {
    if (!patientId) {
      setVitals([]);
      return;
    }
    setLoadingVitals(true);
    setVitalsError(null);
    try {
      const response = await fetchAdminPatientVitalsHistory(patientId);
      setVitals(response.vitals ?? []);
    } catch (error: any) {
      console.error('Failed to load vitals', error);
      setVitalsError(error?.response?.data?.message || error?.message || 'Failed to load vitals');
      setVitals([]);
    } finally {
      setLoadingVitals(false);
    }
  }, []);

  useEffect(() => {
    loadVitals(selectedPatientId);
  }, [selectedPatientId, loadVitals]);

  useEffect(() => {
    loadVitals(selectedPatientId);
  }, [selectedPatientId, loadVitals]);

  return (
    <Container
      maxWidth="xl"
      disableGutters
      sx={{
        py: 3,
        px: { xs: 2, lg: 3 },
        height: '100%',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
        overflow: 'hidden',
        position: 'relative',
        background: '#f0f4f8', // Fallback
      }}
    >
      {/* Futuristic Animated Background */}
      <Box sx={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
        <Box sx={{
          position: 'absolute',
          top: '-20%',
          left: '-10%',
          width: '60%',
          height: '60%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(59,130,246,0.15) 0%, rgba(59,130,246,0) 70%)',
          filter: 'blur(60px)',
          animation: 'float 20s infinite ease-in-out',
        }} />
        <Box sx={{
          position: 'absolute',
          bottom: '-20%',
          right: '-10%',
          width: '60%',
          height: '60%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(14,165,233,0.15) 0%, rgba(14,165,233,0) 70%)',
          filter: 'blur(60px)',
          animation: 'float 25s infinite ease-in-out reverse',
        }} />
        <Box sx={{
          position: 'absolute',
          top: '40%',
          left: '40%',
          width: '40%',
          height: '40%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.1) 0%, rgba(139,92,246,0) 70%)',
          filter: 'blur(50px)',
          animation: 'pulse 15s infinite ease-in-out',
        }} />
      </Box>

      <style>
        {`
          @keyframes float {
            0%, 100% { transform: translate(0, 0); }
            50% { transform: translate(30px, 20px); }
          }
          @keyframes pulse {
            0%, 100% { transform: scale(1); opacity: 0.5; }
            50% { transform: scale(1.1); opacity: 0.8; }
          }
        `}
      </style>

      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          gap: { xs: 2.5, md: 3 },
          height: '100%',
          overflow: 'hidden',
          zIndex: 1,
          position: 'relative',
        }}
      >
        <Box
          sx={{
            flexShrink: 0,
            width: { xs: '100%', md: 380, lg: 420 },
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            minHeight: 0,
            overflow: 'hidden',
          }}
        >
          <PatientListPanel
            patients={patients}
            selectedPatientId={selectedPatientId}
            onSelect={setSelectedPatientId}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            loading={loadingPatients}
          />
          {patientsError ? (
            <Alert severity="error" sx={{ mt: 2 }}>{patientsError}</Alert>
          ) : null}
        </Box>
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
          <VitalsHistoryPanel
            patient={selectedPatient}
            vitals={vitals}
            loading={loadingVitals}
            error={vitalsError}
            onRefresh={() => loadVitals(selectedPatientId)}
          />
        </Box>
      </Box>

      {feedback ? (
        <Box sx={{ mt: 3 }}>
          <Alert severity={feedback.type} onClose={() => setFeedback(null)}>
            {feedback.message}
          </Alert>
        </Box>
      ) : null}
    </Container>
  );
}
