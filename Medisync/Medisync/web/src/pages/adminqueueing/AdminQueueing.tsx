import React, { useState, useMemo } from "react";
import QueueFilters from "./QueueFilters";
import QueueList from "./QueueList";
import ManualBookingDrawer from "../adminsharedqueueingandappointment/components/SharedManualDrawer";
import { Box, Container, Grid, Typography, Paper, CircularProgress, Fade } from "@mui/material";
import { useAdminDoctors } from "../adminsharedqueueingandappointment/hooks/useAdminDoctors";
import { useAdminQueue } from "../adminsharedqueueingandappointment/hooks/useAdminQueue";
import PeopleIcon from "@mui/icons-material/People";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";

export default function AdminQueueing() {
  const [isManualDrawerOpen, setIsManualDrawerOpen] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");

  const { doctors: doctorsFromHook, isLoading: loadingDoctors } = useAdminDoctors();
  const doctors = doctorsFromHook ?? [];

  // Fetch queue data with filters
  const queueFilters = useMemo(() => ({
    status: selectedStatus !== "ALL" ? selectedStatus : undefined,
    doctorId: selectedDoctor !== "ALL" ? selectedDoctor : undefined,
    doctorName: selectedDoctor !== "ALL" ? (
      (doctors.find(d => d.id === selectedDoctor)?.first_name || '') + ' ' + (doctors.find(d => d.id === selectedDoctor)?.last_name || '')
    ).trim() || undefined : undefined,
  }), [selectedDoctor, selectedStatus, doctors]);

  const { queue, isLoading: loadingQueue, refetch, skipQueue, startConsultation, finishConsultation, recallQueue, markArrived, callPatient, markAsNoShow } = useAdminQueue(queueFilters);

  // Transform queue data for QueueList component
  // Logic: skipped patients go right after the next active patient
  // Example: If A(1), B(2), C(3) and A is skipped -> B(2), A(1 skipped), C(3)
  const transformedQueue = useMemo(() => {
    const mapped = queue.map((entry) => ({
      id: entry.id,
      queueNo: entry.queueNumber,
      patientName: `${entry.patient.firstName} ${entry.patient.lastName}`.trim(),
      type: entry.patient.relationshipToUser === "SELF" ? "SELF" : "DEPENDENT",
      status: entry.status,
      doctorId: entry.doctor.id,
      doctorName: `${entry.doctor.firstName} ${entry.doctor.lastName}`.trim(),
      arrivalTime: entry.checkInTime ? new Date(entry.checkInTime).toLocaleString() : entry.createdAt ? new Date(entry.createdAt).toLocaleString() : "N/A",
      wasArrivedBeforeSkip: entry.wasArrivedBeforeSkip,
    }));

    // Sort all by queue number first
    const sorted = [...mapped].sort((a, b) => a.queueNo - b.queueNo);

    // Build result: insert skipped right after the next active patient
    const result: typeof mapped = [];
    const pendingSkipped: typeof mapped = [];

    for (let i = 0; i < sorted.length; i++) {
      const entry = sorted[i];

      if (entry.status === 'SKIPPED') {
        // Collect skipped entries
        pendingSkipped.push(entry);
      } else {
        // For each non-skipped entry, insert it and any skipped entries that should come after it
        result.push(entry);

        // Find skipped entries that should come right after this non-skipped entry
        // (skipped entries with queue number less than current entry)
        const skippedToInsert = pendingSkipped.filter(s => s.queueNo < entry.queueNo);

        if (skippedToInsert.length > 0) {
          // Sort by queue number and insert
          skippedToInsert.sort((a, b) => a.queueNo - b.queueNo);
          result.push(...skippedToInsert);
          // Remove from pending
          skippedToInsert.forEach(s => {
            const index = pendingSkipped.indexOf(s);
            if (index > -1) pendingSkipped.splice(index, 1);
          });
        }
      }
    }

    // Add any remaining skipped entries at the end
    if (pendingSkipped.length > 0) {
      pendingSkipped.sort((a, b) => a.queueNo - b.queueNo);
      result.push(...pendingSkipped);
    }

    return result;
  }, [queue]);

  // Calculate statistics
  const stats = useMemo(() => {
    const total = transformedQueue.length;
    const waiting = transformedQueue.filter(q => q.status === 'WAITING').length;
    const inProgress = transformedQueue.filter(q => ['ARRIVED', 'CALLING', 'SERVING'].includes(q.status)).length;
    const completed = transformedQueue.filter(q => q.status === 'DONE').length;
    return { total, waiting, inProgress, completed };
  }, [transformedQueue]);

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 800,
                background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                mb: 0.5,
                letterSpacing: '-0.02em',
              }}
            >
              Queue Management
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>
              Monitor and manage today's patient queue.
            </Typography>
          </Box>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              bgcolor: 'rgba(99, 102, 241, 0.08)',
              color: '#4f46e5',
              px: 2.5,
              py: 1,
              borderRadius: 3,
              border: '1px solid rgba(99, 102, 241, 0.2)',
              boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
            }}
          >
            <AccessTimeIcon sx={{ fontSize: 20 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, letterSpacing: '0.01em' }}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </Typography>
          </Box>
        </Box>

      <Box sx={{ mb: 4 }}>
        <QueueFilters
          selectedDoctor={selectedDoctor}
          setSelectedDoctor={setSelectedDoctor}
          selectedStatus={selectedStatus}
          setSelectedStatus={setSelectedStatus}
          onAddQueue={() => setIsManualDrawerOpen(true)}
          loadingDoctors={loadingDoctors}
          doctors={doctors}
        />
      </Box>

      {/* Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Fade in={true} timeout={300}>
            <Paper
              sx={{
                p: 3,
                borderRadius: 3,
                background: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 50%, #0369a1 100%)',
                color: 'white',
                boxShadow: '0 8px 32px rgba(14, 165, 233, 0.4), 0 4px 16px rgba(14, 165, 233, 0.2)',
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.3s ease',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background:
                    'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, transparent 50%, rgba(255, 255, 255, 0.05) 100%)',
                  pointerEvents: 'none',
                },
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow:
                    '0 12px 40px rgba(14, 165, 233, 0.5), 0 6px 20px rgba(14, 165, 233, 0.3)',
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  mb: 2,
                  position: 'relative',
                  zIndex: 1,
                }}
              >
                <Box>
                  <Typography
                    variant="body2"
                    sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.875rem' }}
                  >
                    Total on queue
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{
                      fontWeight: 900,
                      mb: 0.5,
                      fontSize: '2rem',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {stats.total}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.85, fontSize: '0.75rem' }}>
                    All queue entries
                  </Typography>
                </Box>
                <Box
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.25)',
                    borderRadius: 2,
                    p: 1.5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(10px)',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                  }}
                >
                  <PeopleIcon sx={{ fontSize: 32 }} />
                </Box>
              </Box>
            </Paper>
          </Fade>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Fade in={true} timeout={400}>
            <Paper
              sx={{
                p: 3,
                borderRadius: 3,
                background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 50%, #b45309 100%)',
                color: 'white',
                boxShadow: '0 8px 32px rgba(245, 158, 11, 0.4), 0 4px 16px rgba(245, 158, 11, 0.2)',
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.3s ease',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background:
                    'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, transparent 50%, rgba(255, 255, 255, 0.05) 100%)',
                  pointerEvents: 'none',
                },
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow:
                    '0 12px 40px rgba(245, 158, 11, 0.5), 0 6px 20px rgba(245, 158, 11, 0.3)',
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  mb: 2,
                  position: 'relative',
                  zIndex: 1,
                }}
              >
                <Box>
                  <Typography
                    variant="body2"
                    sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.875rem' }}
                  >
                    on queue
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{
                      fontWeight: 900,
                      mb: 0.5,
                      fontSize: '2rem',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {stats.waiting}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.85, fontSize: '0.75rem' }}>
                    Patients on queue
                  </Typography>
                </Box>
                <Box
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.25)',
                    borderRadius: 2,
                    p: 1.5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(10px)',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                  }}
                >
                  <AccessTimeIcon sx={{ fontSize: 32 }} />
                </Box>
              </Box>
            </Paper>
          </Fade>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Fade in={true} timeout={500}>
            <Paper
              sx={{
                p: 3,
                borderRadius: 3,
                background: 'linear-gradient(135deg, #14b8a6 0%, #0d9488 50%, #0f766e 100%)',
                color: 'white',
                boxShadow: '0 8px 32px rgba(20, 184, 166, 0.4), 0 4px 16px rgba(20, 184, 166, 0.2)',
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.3s ease',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background:
                    'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, transparent 50%, rgba(255, 255, 255, 0.05) 100%)',
                  pointerEvents: 'none',
                },
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow:
                    '0 12px 40px rgba(20, 184, 166, 0.5), 0 6px 20px rgba(20, 184, 166, 0.3)',
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  mb: 2,
                  position: 'relative',
                  zIndex: 1,
                }}
              >
                <Box>
                  <Typography
                    variant="body2"
                    sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.875rem' }}
                  >
                    In Progress
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{
                      fontWeight: 900,
                      mb: 0.5,
                      fontSize: '2rem',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {stats.inProgress}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.85, fontSize: '0.75rem' }}>
                    Currently serving
                  </Typography>
                </Box>
                <Box
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.25)',
                    borderRadius: 2,
                    p: 1.5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(10px)',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                  }}
                >
                  <LocalHospitalIcon sx={{ fontSize: 32 }} />
                </Box>
              </Box>
            </Paper>
          </Fade>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Fade in={true} timeout={600}>
            <Paper
              sx={{
                p: 3,
                borderRadius: 3,
                background: 'linear-gradient(135deg, #10b981 0%, #059669 50%, #047857 100%)',
                color: 'white',
                boxShadow: '0 8px 32px rgba(16, 185, 129, 0.4), 0 4px 16px rgba(16, 185, 129, 0.2)',
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.3s ease',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background:
                    'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, transparent 50%, rgba(255, 255, 255, 0.05) 100%)',
                  pointerEvents: 'none',
                },
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow:
                    '0 12px 40px rgba(16, 185, 129, 0.5), 0 6px 20px rgba(16, 185, 129, 0.3)',
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  mb: 2,
                  position: 'relative',
                  zIndex: 1,
                }}
              >
                <Box>
                  <Typography
                    variant="body2"
                    sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.875rem' }}
                  >
                    Completed
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{
                      fontWeight: 900,
                      mb: 0.5,
                      fontSize: '2rem',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {stats.completed}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.85, fontSize: '0.75rem' }}>
                    Served patients
                  </Typography>
                </Box>
                <Box
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.25)',
                    borderRadius: 2,
                    p: 1.5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(10px)',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                  }}
                >
                  <CheckCircleIcon sx={{ fontSize: 32 }} />
                </Box>
              </Box>
            </Paper>
          </Fade>
        </Grid>
      </Grid>

      {/* Queue List */}
      <Box>
        {loadingQueue ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress size={48} />
          </Box>
        ) : (
          <QueueList queue={transformedQueue} onAction={async (action, entry) => {
            try {
              switch (action) {
                case 'markArrived':
                  await markArrived(entry.id);
                  break;
                case 'callPatient':
                  await callPatient(entry.id);
                  break;
                case 'skip':
                  await skipQueue(entry.id);
                  break;
                case 'recall':
                  await recallQueue(entry.id);
                  break;
                case 'startConsultation':
                  await startConsultation({ queueId: entry.id, status: 'SERVING', queueType: 'walk-in' });
                  break;
                case 'finishConsultation':
                  await finishConsultation(entry.id);
                  break;
                case 'markAsDone':
                  // Mark as done is same as finish consultation
                  await finishConsultation(entry.id);
                  break;
                case 'removePatient':
                  if (window.confirm(`Are you sure you want to remove ${entry.patientName} from the queue?`)) {
                    await markAsNoShow(entry.id);
                  }
                  break;
              }
              await refetch(); // Refresh queue after action
            } catch (error) {
              console.error('Error performing queue action:', error);
            }
          }} />
        )}
      </Box>

      <ManualBookingDrawer
        open={isManualDrawerOpen}
        onClose={() => setIsManualDrawerOpen(false)}
        doctors={doctors}
        mode="queueing"
        onSuccess={() => {
          setIsManualDrawerOpen(false);
          refetch(); // Refresh queue data after adding
        }}
      />
    </Container>
  );
}
