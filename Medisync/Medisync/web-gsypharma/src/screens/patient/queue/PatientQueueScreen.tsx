import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Avatar,
  CircularProgress,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  TextField,
} from '@mui/material';
import {
  Clock,
  Stethoscope,
  Users,
  ArrowLeft,
  X,
  Search
} from 'lucide-react';
import api from '../../../api';
import socket from '../../../socket';
import type { QueueItem } from '../../../modules/queueing/types/queue.types';
import { splitQueue } from '../../../modules/queueing/splitQueue';

// --- Types ---
type Doctor = {
  id: string; // the doctor's user_id
  doctorId: string; // the doctor's database id
  name: string;
  specialization: string;
  available: boolean;
  patientsInQueue: number;
  nowServingQueueNumber: string;
  roomInfo: string;
  upcomingQueue: string[];
};

type QueueStatus = 'WAITING' | 'ARRIVED' | 'CALLING' | 'SERVING';

type QueueState = {
  [x: string]: any;
  active: boolean;
  status: QueueStatus;
  queueNumber: string;
  patientsAhead: number;
  estimatedWaitMinutes: number;
  nowServing: string;
  queueId: string | null;
  patientId: string | null;
};

const STATUS_LABELS: Record<QueueStatus, string> = {
  WAITING: 'Waiting',
  ARRIVED: 'Checked in',
  CALLING: 'Being called',
  SERVING: 'In consultation',
};

export const PatientQueueScreen: React.FC = () => {
  // --- State ---
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');

  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);
  const [isQueueJoined, setIsQueueJoined] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  const [queueData, setQueueData] = useState<QueueState>({
    active: false,
    status: 'WAITING',
    queueNumber: '',
    patientsAhead: 0,
    estimatedWaitMinutes: 0,
    nowServing: '',
    queueId: null,
    patientId: null,
  });

  const selectedDoctor = selectedDoctorId ? doctors.find(d => d.id === selectedDoctorId) || null : null;

  // --- Derived State for Filters ---
  const categories = ['All Categories', ...Array.from(new Set(doctors.map(d => d.specialization)))];

  const filteredDoctors = doctors.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.specialization.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All Categories' || doc.specialization === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // The selected doctor's queue, derived with the shared splitQueue so the
  // numbers here can never drift from the landing ticket / wall display:
  // shown exactly as the endpoint returns them, no prefixes.
  const previewItems: QueueItem[] = selectedDoctor
    ? [
        ...(selectedDoctor.nowServingQueueNumber
          ? [{ id: 'now-serving', queueNumber: selectedDoctor.nowServingQueueNumber, status: 'SERVING' as const }]
          : []),
        ...selectedDoctor.upcomingQueue.map((queueNumber, i) => ({
          id: `upcoming-${i}`,
          queueNumber,
          status: 'WAITING' as const,
        })),
      ]
    : [];
  const { serving: servingList, next: nextList, upcoming } = splitQueue(previewItems);
  const nowServing = servingList[0] ?? null;
  const nextInLine = nextList[0] ?? null;

  // --- Data Fetching ---
  const loadDoctors = async () => {
    try {
      const response = await api.get('/patient/doctors');
      const docs = response.data?.doctors || [];
      const formattedDocs: Doctor[] = docs.map((d: any) => ({
        id: d.userId, // use userId because `patient/walk-in` expects `doctorUserId`
        doctorId: d.id,
        name: `Dr. ${d.firstName} ${d.lastName}`,
        specialization: d.specialization || 'General',
        available: d.isAvailable,
        patientsInQueue: d.waitingCount || 0,
        // Empty until the doctor preview loads — never a 'None' placeholder.
        nowServingQueueNumber: '',
        roomInfo: `Room ${d.roomNumber || 'TBD'}`,
        upcomingQueue: []
      }));
      setDoctors(formattedDocs);
    } catch (err) {
      console.error('Failed to load doctors:', err);
    }
  };

  const loadQueueStatus = async () => {
    try {
      const resp = await api.get('/queue/patient/status');
      if (resp.data && resp.data.joined) {
        setQueueData({
          active: true,
          status: resp.data.status,
          queueNumber: resp.data.queueNumber,
          patientsAhead: resp.data.peopleAhead || 0,
          estimatedWaitMinutes: resp.data.etaMinutes || 0,
          nowServing: resp.data.nowServing || '',
          queueId: resp.data.id,
          patientId: resp.data.patientId,
        });
        setSelectedDoctorId(resp.data.doctorUserId);
        setIsQueueJoined(true);
      } else {
        setQueueData(prev => ({ ...prev, active: false }));
        setIsQueueJoined(false);
      }
    } catch (err) {
      console.error('Failed to load queue status', err);
    } finally {
      setLoading(false);
    }
  };

  const loadDoctorPreview = async (userId: string) => {
    try {
      const resp = await api.get(`/queue/doctor/${userId}/queue-for-patients`);
      if (resp.data) {
        setDoctors(prevs => prevs.map(doc => {
          if (doc.id === userId) {
            const upcomingCount = resp.data.queue ? resp.data.queue.length : 0;
            return {
              ...doc,
              patientsInQueue: upcomingCount,
              // Empty when no one is being served — never 'None'.
              nowServingQueueNumber: resp.data.nowServing || '',
              // Queue numbers verbatim as the endpoint returns them.
              upcomingQueue: resp.data.queue
                ? resp.data.queue
                  .filter((q: any) => q.status !== 'SERVING' && q.status !== 'SKIPPED')
                  .map((q: any) => q.queueNumber)
                : [],
            };
          }
          return doc;
        }));
      }
    } catch (err) {
      console.error('Failed to load doctor preview', err);
    }
  };

  const refreshAppData = async (overrideSelectedId?: string) => {
    await Promise.all([loadDoctors(), loadQueueStatus()]);
    // The previous calls might have caused a new render pass, so we rely on functional updates or optional parameters
    if (selectedDoctorId || overrideSelectedId) {
      loadDoctorPreview(overrideSelectedId || selectedDoctorId as string);
    }
  };

  useEffect(() => {
    // If selected doctor changes, fetch their preview
    if (selectedDoctorId) {
      loadDoctorPreview(selectedDoctorId);
    }
  }, [selectedDoctorId]);

  useEffect(() => {
    refreshAppData();
    socket.connect();

    const onHandleUpdate = () => refreshAppData();

    socket.on('queue:updated', onHandleUpdate);
    socket.on('queue:patient_updated', onHandleUpdate);
    socket.on('queue:global_update', onHandleUpdate);

    return () => {
      socket.off('queue:updated', onHandleUpdate);
      socket.off('queue:patient_updated', onHandleUpdate);
      socket.off('queue:global_update', onHandleUpdate);
      socket.disconnect();
    }
  }, []);

  // --- Handlers ---
  const handleSelectDoctor = async (doctor: Doctor) => {
    if (!doctor.available) return;

    // Optionally pre-fetch preview data to ensure accurate UI numbers immediately
    await loadDoctorPreview(doctor.id);

    setSelectedDoctorId(doctor.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenJoinModal = () => {
    setIsModalOpen(true);
  };

  const handleConfirmJoin = async () => {
    if (!selectedDoctor) return;

    setIsJoining(true);

    try {
      await api.post('/queue/patient/walk-in', {
        doctorUserId: selectedDoctor.id, // route maps user_id to internal doctor_id
        reasonForVisit: reason
      });
      // the socket automatically refreshes status via `queue:patient_updated`
      await refreshAppData();
      setIsModalOpen(false);
    } catch (err) {
      console.error('Failed to join queue', err);
    } finally {
      setIsJoining(false);
    }
  };

  const handleLeaveQueue = async () => {
    try {
      await api.post('/queue/patient/leave');
      setQueueData(prev => ({ ...prev, active: false }));
      setIsQueueJoined(false);
      setSelectedDoctorId(null);
      setReason('');
      setIsLeaveModalOpen(false);
      await refreshAppData();
    } catch (err) {
      console.error('Failed to leave queue', err);
    }
  };

  // --- Render Sections ---

  const renderDoctorSelection = () => {
    if (selectedDoctorId) return null;
    return (
      <Box>
        {/* Header Section */}
        <Box sx={{ mb: 4 }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 1 }}>
            <Typography variant="h4" sx={{
              fontWeight: 700,
              color: '#0f172a'
            }}>
              Consultation Queue
            </Typography>
            <Box sx={{
              display: 'flex', alignItems: 'center', gap: 1,
              px: 1.5, py: 0.5, borderRadius: '6px',
              bgcolor: '#eff6ff', border: '1px solid #bfdbfe'
            }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#3b82f6' }} />
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#3b82f6' }}>Live</Typography>
            </Box>
          </Stack>
          <Typography variant="body1" sx={{ color: 'text.secondary' }}>
            Check the queue and take your place in line.
          </Typography>
        </Box>

        {/* --- Search and Filters --- */}
        <Box sx={{ mb: 3, display: 'flex', gap: 2, flexDirection: { xs: 'column', md: 'row' } }}>
          <TextField
            placeholder="Search doctors by name or specialization..."
            variant="outlined"
            size="medium"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            slotProps={{
              input: {
                startAdornment: <Search size={20} style={{ color: '#94a3b8', marginRight: 8 }} />,
                sx: {
                  bgcolor: '#ffffff',
                  borderRadius: '6px',
                  fontWeight: 400,
                }
              }
            }}
            sx={{ flex: 1 }}
          />
          <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', pb: { xs: 1, md: 0 }, '&::-webkit-scrollbar': { display: 'none' }, alignItems: 'center' }}>
            {categories.map(cat => (
              <Button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                aria-pressed={selectedCategory === cat}
                sx={{
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  px: 2,
                  py: 1,
                  borderRadius: '6px',
                  textTransform: 'none',
                  whiteSpace: 'nowrap',
                  bgcolor: selectedCategory === cat ? '#3b82f6' : '#ffffff',
                  color: selectedCategory === cat ? '#fff' : '#0f172a',
                  border: `1px solid ${selectedCategory === cat ? '#3b82f6' : '#e2e8f0'}`,
                  boxShadow: 'none',
                }}
              >
                {cat}
              </Button>
            ))}
          </Stack>
        </Box>

        {/* Doctor List — a plain list, real data only */}
        {loading ? (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 4 }} role="status">
            <CircularProgress size={24} />
            <Typography>Loading doctors…</Typography>
          </Box>
        ) : filteredDoctors.length === 0 ? (
          <Box sx={{
            p: 6,
            textAlign: 'center',
            bgcolor: '#ffffff',
            borderRadius: '6px',
            border: '1px solid #e2e8f0'
          }}>
            <Typography variant="h6" sx={{ color: 'text.secondary', fontWeight: 400 }}>No doctors found matching your search.</Typography>
          </Box>
        ) : (
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {filteredDoctors.map((doc) => (
              <Box component="li" key={doc.id}>
                <Button
                  fullWidth
                  disabled={!doc.available}
                  onClick={() => handleSelectDoctor(doc)}
                  sx={{
                    display: 'flex',
                    justifyContent: 'flex-start',
                    alignItems: 'center',
                    gap: 2,
                    p: 2,
                    bgcolor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '6px',
                    textTransform: 'none',
                    textAlign: 'left',
                    color: '#0f172a',
                    boxShadow: 'none',
                    '&:hover': { bgcolor: '#f8fafc', boxShadow: 'none' },
                    '&:disabled': { opacity: 0.6, bgcolor: '#ffffff' },
                  }}
                >
                  <Avatar sx={{
                    width: 48, height: 48,
                    bgcolor: doc.available ? '#eff6ff' : '#f8fafc',
                    color: doc.available ? '#3b82f6' : 'text.disabled',
                  }}>
                    <Stethoscope size={24} />
                  </Avatar>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700, color: '#0f172a' }}>
                      {doc.name}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      {doc.specialization}
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: 'right' }}>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 0.5, justifyContent: 'flex-end' }}>
                      <Users size={14} /> {doc.patientsInQueue} waiting
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      {doc.available ? 'Available' : 'Offline'}
                    </Typography>
                  </Box>
                </Button>
              </Box>
            ))}
          </Box>
        )}
      </Box>
    );
  };

  const renderActiveTracker = () => {
    // Determine which doctor data to display (either confirmed queue or preview selected)
    const activeDocId = isQueueJoined ? queueData.doctor?.id : selectedDoctorId;
    const doc = doctors.find(d => d.id === activeDocId) || selectedDoctor;
    if (!doc) return null;
    if (!selectedDoctorId && !isQueueJoined) return null;

    return (
      <Box sx={{ maxWidth: 1200, mx: 'auto' }}>

        {/* Header Section for Tracker */}
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 700, color: '#0f172a', mb: 0.5 }}>{isQueueJoined ? 'Your ticket' : 'Secure your spot'}</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {isQueueJoined ? `Live updates for ${doc.name}` : `Reviewing ${doc.name}'s current queue.`}
            </Typography>
          </Box>
          <Button
            startIcon={<ArrowLeft size={18} />}
            onClick={() => setSelectedDoctorId(null)}
            variant="outlined"
            sx={{ borderRadius: '6px', fontWeight: 700, borderColor: '#e2e8f0', px: 3, color: '#0f172a', textTransform: 'none' }}
          >
            Back
          </Button>
        </Stack>

        {/* The patient's own ticket first */}
        {isQueueJoined && (
          <Box sx={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', p: 3, mb: 3 }}>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 0.5 }}>
              Your ticket number
            </Typography>
            <Typography
              sx={{
                fontWeight: 800,
                fontSize: '3rem',
                lineHeight: 1.1,
                color: '#3b82f6',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {queueData.queueNumber}
            </Typography>
            <Typography sx={{ fontWeight: 700, color: '#0f172a', mt: 1 }}>
              {doc.name} — {STATUS_LABELS[queueData.status] || 'Waiting'}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
              {queueData.patientsAhead} {queueData.patientsAhead === 1 ? 'patient' : 'patients'} ahead
              {queueData.estimatedWaitMinutes > 0 ? ` · Estimated wait ${queueData.estimatedWaitMinutes} min` : ''}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
              Stay nearby. Your number will be called when it is your turn.
            </Typography>
          </Box>
        )}

        {/* Now serving / next / upcoming for this doctor — numbers verbatim */}
        <Box sx={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', p: 3, mb: 3 }}>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 0.5 }}>
            Now serving
          </Typography>
          {nowServing ? (
            <Typography
              sx={{
                fontWeight: 800,
                fontSize: '2.5rem',
                lineHeight: 1.1,
                color: '#3b82f6',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {nowServing.queueNumber}
            </Typography>
          ) : (
            <Typography sx={{ fontWeight: 700, py: 1 }}>
              No one is being served right now
            </Typography>
          )}

          {nextInLine && (
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mt: 2, pt: 2, borderTop: '1px dashed #cbd5e1' }}>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Next
              </Typography>
              <Typography sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                {nextInLine.queueNumber}
              </Typography>
            </Box>
          )}
          {upcoming.length > 0 && (
            <Box sx={{ mt: 2, pt: 2, borderTop: '1px dashed #cbd5e1' }}>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 0.5 }}>
                Upcoming
              </Typography>
              <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                {upcoming.map((item) => (
                  <Box component="li" key={item.id}>
                    <Typography sx={{ fontVariantNumeric: 'tabular-nums' }}>
                      {item.queueNumber}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          )}
        </Box>

        {/* Wait summary when not yet joined */}
        {!isQueueJoined && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
            <Clock size={18} color="#475569" />
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {doc.patientsInQueue} {doc.patientsInQueue === 1 ? 'patient' : 'patients'} waiting for {doc.name}
            </Typography>
          </Box>
        )}

        {/* Action */}
        <Box sx={{ pt: 1 }}>
          {!isQueueJoined ? (
            <Button
              fullWidth variant="contained"
              onClick={handleOpenJoinModal}
              sx={{
                py: 2, fontWeight: 700, borderRadius: '6px', fontSize: '1.05rem',
                textTransform: 'none',
                bgcolor: '#3b82f6',
                boxShadow: 'none',
                '&:hover': { bgcolor: '#2563eb', boxShadow: 'none' }
              }}
            >
              Join Queue
            </Button>
          ) : (
            <Button
              fullWidth variant="text" color="error"
              onClick={() => setIsLeaveModalOpen(true)}
              sx={{ py: 1.5, fontWeight: 700, borderRadius: '6px', textTransform: 'none', '&:hover': { bgcolor: 'rgba(239,68,68,0.08)' } }}
            >
              Cancel / Leave Queue
            </Button>
          )}
        </Box>

        {/* --- Join Confirm Dialog --- */}
        <Dialog
          open={isModalOpen}
          onClose={() => !isJoining && setIsModalOpen(false)}
          slotProps={{
            paper: {
              sx: {
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '6px',
                boxShadow: 'none',
                width: '100%',
                maxWidth: 500
              }
            }
          }}
        >
          <DialogTitle sx={{ p: 3, pb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography component="span" variant="h5" sx={{ fontWeight: 700, color: '#0f172a' }}>
              Join {doc.name}&rsquo;s queue
            </Typography>
            <IconButton onClick={() => !isJoining && setIsModalOpen(false)} sx={{ color: 'text.secondary' }}>
              <X size={20} />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ px: 3, pb: 3 }}>
            <Typography variant="body1" sx={{ color: 'text.secondary', mb: 3 }}>
              You will be added to the queue for {doc.name}. You can leave at any time — leaving removes your place in line.
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Reason for visit"
              placeholder="e.g. Regular checkup, persistent cough, etc."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              slotProps={{
                input: {
                  sx: {
                    bgcolor: '#f8fafc',
                    borderRadius: '6px',
                  }
                }
              }}
            />
          </DialogContent>
          <DialogActions sx={{ p: 3, pt: 0, justifyContent: 'space-between' }}>
            <Button
              onClick={() => setIsModalOpen(false)}
              disabled={isJoining}
              sx={{ color: 'text.secondary', fontWeight: 700, px: 3, textTransform: 'none' }}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleConfirmJoin}
              disabled={isJoining}
              sx={{
                px: 4, py: 1.5, borderRadius: '6px', fontWeight: 700,
                textTransform: 'none',
                bgcolor: '#3b82f6', color: '#fff',
                boxShadow: 'none',
                '&:hover': { bgcolor: '#2563eb', boxShadow: 'none' }
              }}
            >
              {isJoining ? <CircularProgress size={20} color="inherit" /> : 'Confirm & Join'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* --- Leave Confirm Dialog --- */}
        <Dialog
          open={isLeaveModalOpen}
          onClose={() => setIsLeaveModalOpen(false)}
          slotProps={{
            paper: {
              sx: {
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '6px',
                boxShadow: 'none',
                width: '100%',
                maxWidth: 500
              }
            }
          }}
        >
          <DialogTitle sx={{ p: 3, pb: 1 }}>
            <Typography component="span" variant="h5" sx={{ fontWeight: 700, color: '#0f172a' }}>
              Leave {doc.name}&rsquo;s queue?
            </Typography>
          </DialogTitle>
          <DialogContent sx={{ px: 3, pb: 3 }}>
            <Typography variant="body1" sx={{ color: 'text.secondary' }}>
              You will lose your place in line and your ticket number will be cancelled.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ p: 3, pt: 0, justifyContent: 'space-between' }}>
            <Button
              onClick={() => setIsLeaveModalOpen(false)}
              sx={{ color: 'text.secondary', fontWeight: 700, px: 3, textTransform: 'none' }}
            >
              Stay in queue
            </Button>
            <Button
              variant="contained"
              color="error"
              onClick={handleLeaveQueue}
              sx={{ px: 4, py: 1.5, borderRadius: '6px', fontWeight: 700, textTransform: 'none', boxShadow: 'none' }}
            >
              Leave queue
            </Button>
          </DialogActions>
        </Dialog>

      </Box>
    );
  };

  return (
    <Box sx={{ pb: 10, pt: { xs: 2, md: 4 } }}>
      {renderDoctorSelection()}
      {renderActiveTracker()}
    </Box>
  );
};

export default PatientQueueScreen;
