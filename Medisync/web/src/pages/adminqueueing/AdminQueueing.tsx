import React, { useState, useMemo } from "react";
import QueueFilters from "./QueueFilters";
import QueueList from "./QueueList";
import ManualBookingDrawer from "../adminsharedqueueingandappointment/components/SharedManualDrawer";
import { Box, Container } from "@mui/material";
import { useAdminDoctors } from "../adminsharedqueueingandappointment/hooks/useAdminDoctors";
import { useAdminQueue } from "../adminsharedqueueingandappointment/hooks/useAdminQueue";

export default function AdminQueueing() {
  const [isManualDrawerOpen, setIsManualDrawerOpen] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");

  const { doctors: doctorsFromHook, isLoading: loadingDoctors } = useAdminDoctors();
  const doctors = doctorsFromHook ?? [];

  // Fetch queue data with filters
  const queueFilters = useMemo(() => ({
    status: selectedStatus !== "ALL" ? selectedStatus : undefined,
    doctorName: selectedDoctor !== "ALL" ? doctors.find(d => d.id === selectedDoctor)?.first_name + " " + doctors.find(d => d.id === selectedDoctor)?.last_name : undefined,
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

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 3 }}>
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
      <Box>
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
