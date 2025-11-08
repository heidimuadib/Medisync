import React from "react";
import { Box, Chip, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, IconButton, Tooltip } from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import SkipNextIcon from "@mui/icons-material/SkipNext";
import ReplayIcon from "@mui/icons-material/Replay";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import PhoneIcon from "@mui/icons-material/Phone";
import DoneIcon from "@mui/icons-material/Done";

interface QueueEntry {
  id: string;
  queueNo: number;
  patientName: string;
  type: string;
  status: string;
  doctorId: string;
  doctorName: string;
  arrivalTime: string;
  wasArrivedBeforeSkip?: boolean; // For SKIPPED status logic
}

interface QueueListProps {
  queue: QueueEntry[];
  onAction?: (action: 'markArrived' | 'callPatient' | 'skip' | 'recall' | 'startConsultation' | 'finishConsultation' | 'markAsDone', entry: QueueEntry) => Promise<void>;
}

const statusColors: Record<string, "default" | "primary" | "success" | "warning" | "error" | "info"> = {
  WAITING: "warning",
  ARRIVED: "info",
  CALLING: "primary",
  SERVING: "success",
  DONE: "default",
  CANCELLED: "error",
  SKIPPED: "warning",
};

export default function QueueList({ queue, onAction }: QueueListProps) {
  const handleAction = async (action: 'markArrived' | 'callPatient' | 'skip' | 'recall' | 'startConsultation' | 'finishConsultation' | 'markAsDone', entry: QueueEntry) => {
    if (onAction) {
      await onAction(action, entry);
    }
  };

  // Get available actions based on status (matching mobile logic)
  const getActionsForStatus = (entry: QueueEntry) => {
    const actions: Array<{ action: string; icon: React.ReactNode; tooltip: string; disabled?: boolean }> = [];

    switch (entry.status) {
      case 'WAITING':
        actions.push(
          { action: 'markArrived', icon: <CheckCircleIcon fontSize="small" />, tooltip: 'Mark as Arrived' },
          { action: 'skip', icon: <SkipNextIcon fontSize="small" />, tooltip: 'Skip' }
        );
        break;
      case 'ARRIVED':
        actions.push(
          { action: 'callPatient', icon: <PhoneIcon fontSize="small" />, tooltip: 'Call Patient' },
          { action: 'skip', icon: <SkipNextIcon fontSize="small" />, tooltip: 'Skip' }
        );
        break;
      case 'CALLING':
        actions.push(
          { action: 'recall', icon: <ReplayIcon fontSize="small" />, tooltip: 'Recall' },
          { action: 'skip', icon: <SkipNextIcon fontSize="small" />, tooltip: 'Skip' },
          { action: 'startConsultation', icon: <PlayArrowIcon fontSize="small" />, tooltip: 'Start Consultation' }
        );
        break;
      case 'SERVING':
        actions.push(
          { action: 'finishConsultation', icon: <CheckCircleIcon fontSize="small" />, tooltip: 'Finish Consultation' },
          { action: 'markAsDone', icon: <DoneIcon fontSize="small" />, tooltip: 'Mark as Done' }
        );
        break;
      case 'SKIPPED':
        if (entry.wasArrivedBeforeSkip) {
          actions.push(
            { action: 'callPatient', icon: <PhoneIcon fontSize="small" />, tooltip: 'Call Patient' }
          );
        } else {
          actions.push(
            { action: 'markArrived', icon: <CheckCircleIcon fontSize="small" />, tooltip: 'Mark as Arrived' }
          );
        }
        break;
    }

    return actions;
  };
  return (
    <TableContainer component={Paper} sx={{ borderRadius: 3, boxShadow: "0 12px 40px rgba(59,130,246,0.08)" }}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 700 }}>Queue No.</TableCell>
            <TableCell sx={{ fontWeight: 700 }}>Patient</TableCell>
            <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
            <TableCell sx={{ fontWeight: 700 }}>Doctor</TableCell>
            <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
            <TableCell sx={{ fontWeight: 700 }}>Arrival</TableCell>
            <TableCell sx={{ fontWeight: 700, textAlign: "right" }}>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {queue.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7}>
                <Box sx={{ textAlign: "center", py: 4 }}>
                  <Typography color="text.secondary">No patients in queue right now.</Typography>
                </Box>
              </TableCell>
            </TableRow>
          ) : (
            queue.map((entry) => (
              <TableRow key={entry.id} hover>
                <TableCell>#{entry.queueNo}</TableCell>
                <TableCell>
                  <Box>
                    <Typography fontWeight={600}>{entry.patientName}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {entry.type === "SELF" ? "Primary" : "Dependent"}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell>{entry.type}</TableCell>
                <TableCell>{entry.doctorName}</TableCell>
                <TableCell>
                  <Chip
                    label={entry.status.replace(/_/g, " ")}
                    color={statusColors[entry.status] ?? "default"}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  <Typography variant="body2">{entry.arrivalTime}</Typography>
                </TableCell>
                <TableCell align="right">
                  {getActionsForStatus(entry).map((actionItem) => (
                    <Tooltip key={actionItem.action} title={actionItem.tooltip}>
                      <IconButton
                        size="small"
                        onClick={() => handleAction(actionItem.action as any, entry)}
                        disabled={actionItem.disabled}
                        color={actionItem.action === 'skip' ? 'warning' : actionItem.action === 'finishConsultation' || actionItem.action === 'markAsDone' ? 'success' : 'default'}
                      >
                        {actionItem.icon}
                      </IconButton>
                    </Tooltip>
                  ))}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
