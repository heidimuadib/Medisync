import React, { useState, useMemo } from "react";
import { startOfDay, endOfDay } from "date-fns";
import QueueFilters from "./QueueFilters";
import QueueList from "./QueueList";
import ManualBookingDrawer from "../adminsharedqueueingandappointment/components/SharedManualDrawer";
import { Box, Container, Grid, Typography, Paper, CircularProgress, Fade } from "@mui/material";
import { useAdminDoctors } from "../adminsharedqueueingandappointment/hooks/useAdminDoctors";
import { useAdminQueue } from "../adminsharedqueueingandappointment/hooks/useAdminQueue";
import PeopleIcon from "@mui/icons-material/People";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import NextPlanIcon from "@mui/icons-material/NextPlan";
import CancelIcon from "@mui/icons-material/Cancel";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import { useAuth } from "../../context/AuthContext";
export default function AdminQueueing() {
  const { user } = useAuth();
  const isSuperadmin = user?.role === 'SUPERADMIN' || user?.role === 'ADMIN';
  const [isManualDrawerOpen, setIsManualDrawerOpen] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");

  const { doctors: doctorsFromHook, isLoading: loadingDoctors } = useAdminDoctors();
  const doctors = doctorsFromHook ?? [];

  // Fetch queue data with filters
  const queueFilters = useMemo(() => {
    const today = new Date();
    return {
      status: selectedStatus !== "ALL" ? selectedStatus : undefined,
      doctorId: selectedDoctor !== "ALL" ? selectedDoctor : undefined,
      dateFrom: startOfDay(today).toISOString(),
      dateTo: endOfDay(today).toISOString(),
      doctorName: selectedDoctor !== "ALL" ? (
        (doctors.find(d => d.id === selectedDoctor)?.first_name || '') + ' ' + (doctors.find(d => d.id === selectedDoctor)?.last_name || '')
      ).trim() || undefined : undefined,
    };
  }, [selectedDoctor, selectedStatus, doctors]);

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
    const served = transformedQueue.filter(q => q.status === 'DONE').length;
    const inQueue = transformedQueue.filter(q => ['WAITING', 'ARRIVED', 'CALLING', 'SERVING'].includes(q.status)).length;
    const skipped = transformedQueue.filter(q => q.status === 'SKIPPED').length;
    const cancelled = transformedQueue.filter(q => q.status === 'CANCELLED').length;
    return { served, inQueue, skipped, cancelled };
  }, [transformedQueue]);

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Unified Compact Command Console */}
      <Paper sx={{
        p: 2.5,
        mb: 4,
        borderRadius: '24px',
        bgcolor: 'rgba(255, 255, 255, 0.6)',
        backdropFilter: 'blur(24px)',
        border: '1px solid rgba(255, 255, 255, 0.9)',
        boxShadow: '0 10px 40px rgba(0,0,0,0.03)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 2
      }}>
        {/* Title Section */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box>
            <Typography variant="h5" sx={{ 
              fontWeight: 900, 
              background: 'linear-gradient(135deg, #0f172a 0%, #334155 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.02em',
            }}>
              Queue Management
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#3b82f6', boxShadow: '0 0 10px rgba(59, 130, 246, 0.5)', animation: 'pulse 2s infinite' }} />
              Live Patient Floor
            </Typography>
          </Box>
        </Box>

        <Box sx={{ flex: 1 }} />

        {/* Filters & Actions Section */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              bgcolor: 'rgba(99, 102, 241, 0.08)',
              color: '#4f46e5',
              px: 2,
              py: '7px',
              borderRadius: '12px',
              border: '1px solid rgba(99, 102, 241, 0.2)',
            }}
          >
            <AccessTimeIcon sx={{ fontSize: 16 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 800, letterSpacing: '0.01em', fontSize: '0.75rem', textTransform: 'uppercase' }}>
              {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </Typography>
          </Box>

          <QueueFilters
            selectedDoctor={selectedDoctor}
            setSelectedDoctor={setSelectedDoctor}
            selectedStatus={selectedStatus}
            setSelectedStatus={setSelectedStatus}
            onAddQueue={() => setIsManualDrawerOpen(true)}
            loadingDoctors={loadingDoctors}
            doctors={doctors}
            isAdmin={isSuperadmin}
          />
        </Box>
      </Paper>

      {/* Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {[
          { label: 'Patients Served', value: stats.served, subtext: 'Served patients', bg: 'linear-gradient(135deg, #10b981 0%, #059669 50%, #047857 100%)', boxShadow: 'rgba(16, 185, 129, 0.4)', icon: <CheckCircleIcon sx={{ fontSize: 32 }} />, delay: 300 },
          { label: 'Currently in Queue', value: stats.inQueue, subtext: 'Waiting or serving', bg: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 50%, #0369a1 100%)', boxShadow: 'rgba(14, 165, 233, 0.4)', icon: <PeopleIcon sx={{ fontSize: 32 }} />, delay: 400 },
          { label: 'Skipped / NAWC', value: stats.skipped, subtext: 'Not around when called', bg: 'linear-gradient(135deg, #f59e0b 0%, #d97706 50%, #b45309 100%)', boxShadow: 'rgba(245, 158, 11, 0.4)', icon: <NextPlanIcon sx={{ fontSize: 32 }} />, delay: 500 },
          { label: 'Cancelled', value: stats.cancelled, subtext: 'Queue cancelled', bg: 'linear-gradient(135deg, #ef4444 0%, #dc2626 50%, #b91c1c 100%)', boxShadow: 'rgba(239, 68, 68, 0.4)', icon: <CancelIcon sx={{ fontSize: 32 }} />, delay: 600 }
        ].map((stat, idx) => (
          <Grid item xs={12} sm={6} md={3} key={idx}>
            <Fade in={true} timeout={stat.delay}>
              <Paper
                sx={{
                  p: 3,
                  borderRadius: 3,
                  background: stat.bg,
                  color: 'white',
                  boxShadow: `0 8px 32px ${stat.boxShadow}, 0 4px 16px ${stat.boxShadow.replace('0.4', '0.2')}`,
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
                    boxShadow: `0 12px 40px ${stat.boxShadow.replace('0.4', '0.5')}, 0 6px 20px ${stat.boxShadow.replace('0.4', '0.3')}`,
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
                    <Typography variant="body2" sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.875rem' }}>
                      {stat.label}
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
                      {stat.value}
                    </Typography>
                    <Typography variant="caption" sx={{ opacity: 0.85, fontSize: '0.75rem' }}>
                      {stat.subtext}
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
                    {stat.icon}
                  </Box>
                </Box>
              </Paper>
            </Fade>
          </Grid>
        ))}
      </Grid>

      {/* Queue List */}
      <Box>
        {loadingQueue ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress size={48} />
          </Box>
        ) : (
          <QueueList queue={transformedQueue} isAdmin={isSuperadmin} onAction={async (action, entry) => {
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
