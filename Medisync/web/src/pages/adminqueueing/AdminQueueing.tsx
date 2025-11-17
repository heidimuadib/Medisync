import React, { useState, useMemo } from "react";
import QueueFilters from "./QueueFilters";
import QueueList from "./QueueList";
import ManualBookingDrawer from "../adminsharedqueueingandappointment/components/SharedManualDrawer";
import { Box, Container, Grid, Typography, Card, CardContent, CircularProgress, Fade } from "@mui/material";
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
            <Card
              sx={{
                backgroundColor: 'background.paper',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 2,
                boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                transition: 'all 0.2s',
                '&:hover': {
                  boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
                  borderColor: 'primary.main',
                },
              }}
            >
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="h4" sx={{ fontWeight: 600, mb: 0.5, color: 'text.primary' }}>
                      {stats.total}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total in Queue
                    </Typography>
                  </Box>
                  <PeopleIcon sx={{ fontSize: 40, color: 'primary.main', opacity: 0.7 }} />
                </Box>
              </CardContent>
            </Card>
          </Fade>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Fade in={true} timeout={400}>
            <Card
              sx={{
                backgroundColor: 'background.paper',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 2,
                boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                transition: 'all 0.2s',
                '&:hover': {
                  boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
                  borderColor: 'warning.main',
                },
              }}
            >
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="h4" sx={{ fontWeight: 600, mb: 0.5, color: 'text.primary' }}>
                      {stats.waiting}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Waiting
                    </Typography>
                  </Box>
                  <AccessTimeIcon sx={{ fontSize: 40, color: 'warning.main', opacity: 0.7 }} />
                </Box>
              </CardContent>
            </Card>
          </Fade>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Fade in={true} timeout={500}>
            <Card
              sx={{
                backgroundColor: 'background.paper',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 2,
                boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                transition: 'all 0.2s',
                '&:hover': {
                  boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
                  borderColor: 'info.main',
                },
              }}
            >
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="h4" sx={{ fontWeight: 600, mb: 0.5, color: 'text.primary' }}>
                      {stats.inProgress}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      In Progress
                    </Typography>
                  </Box>
                  <LocalHospitalIcon sx={{ fontSize: 40, color: 'info.main', opacity: 0.7 }} />
                </Box>
              </CardContent>
            </Card>
          </Fade>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Fade in={true} timeout={600}>
            <Card
              sx={{
                backgroundColor: 'background.paper',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 2,
                boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                transition: 'all 0.2s',
                '&:hover': {
                  boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
                  borderColor: 'success.main',
                },
              }}
            >
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="h4" sx={{ fontWeight: 600, mb: 0.5, color: 'text.primary' }}>
                      {stats.completed}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Completed
                    </Typography>
                  </Box>
                  <CheckCircleIcon sx={{ fontSize: 40, color: 'success.main', opacity: 0.7 }} />
                </Box>
              </CardContent>
            </Card>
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
