import React from "react";
import { Box, Chip, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, IconButton, Tooltip, Fade, Avatar } from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import SkipNextIcon from "@mui/icons-material/SkipNext";
import ReplayIcon from "@mui/icons-material/Replay";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import PhoneIcon from "@mui/icons-material/Phone";
import DoneIcon from "@mui/icons-material/Done";
import PersonIcon from "@mui/icons-material/Person";
import InboxIcon from "@mui/icons-material/Inbox";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";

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
  onAction?: (action: 'markArrived' | 'callPatient' | 'skip' | 'recall' | 'startConsultation' | 'finishConsultation' | 'markAsDone' | 'removePatient', entry: QueueEntry) => Promise<void>;
  isAdmin?: boolean;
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
const statusLabels: Record<string, string> = {
  WAITING: "on queue",
  ARRIVED: "Arrived",
  CALLING: "Calling",
  SERVING: "In Consult",
  DONE: "Finished",
  CANCELLED: "Cancelled",
  SKIPPED: "NAWC",
};

export default function QueueList({ queue, onAction, isAdmin = false }: QueueListProps) {
  const handleAction = async (action: 'markArrived' | 'callPatient' | 'skip' | 'recall' | 'startConsultation' | 'finishConsultation' | 'markAsDone' | 'removePatient', entry: QueueEntry) => {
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
          { action: 'skip', icon: <SkipNextIcon fontSize="small" />, tooltip: 'Skip' },
          { action: 'removePatient', icon: <DeleteOutlineIcon fontSize="small" />, tooltip: 'Remove from Queue' }
        );
        break;
      case 'ARRIVED':
        actions.push(
          { action: 'callPatient', icon: <PhoneIcon fontSize="small" />, tooltip: 'Call Patient' },
          { action: 'skip', icon: <SkipNextIcon fontSize="small" />, tooltip: 'Skip' },
          { action: 'removePatient', icon: <DeleteOutlineIcon fontSize="small" />, tooltip: 'Remove from Queue' }
        );
        break;
      case 'CALLING':
        actions.push(
          { action: 'recall', icon: <ReplayIcon fontSize="small" />, tooltip: 'Recall' },
          { action: 'skip', icon: <SkipNextIcon fontSize="small" />, tooltip: 'Skip' },
          { action: 'startConsultation', icon: <PlayArrowIcon fontSize="small" />, tooltip: 'Start Consultation' },
          { action: 'removePatient', icon: <DeleteOutlineIcon fontSize="small" />, tooltip: 'Remove from Queue' }
        );
        break;
      case 'SERVING':
        actions.push(
          { action: 'finishConsultation', icon: <CheckCircleIcon fontSize="small" />, tooltip: 'Finish Consultation' },
          { action: 'markAsDone', icon: <DoneIcon fontSize="small" />, tooltip: 'Mark as Done' },
          { action: 'removePatient', icon: <DeleteOutlineIcon fontSize="small" />, tooltip: 'Remove from Queue' }
        );
        break;
      case 'SKIPPED':
        if (entry.wasArrivedBeforeSkip) {
          actions.push(
            { action: 'callPatient', icon: <PhoneIcon fontSize="small" />, tooltip: 'Call Patient' },
            { action: 'removePatient', icon: <DeleteOutlineIcon fontSize="small" />, tooltip: 'Remove from Queue' }
          );
        } else {
          actions.push(
            { action: 'markArrived', icon: <CheckCircleIcon fontSize="small" />, tooltip: 'Mark as Arrived' },
            { action: 'removePatient', icon: <DeleteOutlineIcon fontSize="small" />, tooltip: 'Remove from Queue' }
          );
        }
        break;
    }

    return actions;
  };
  return (
    <TableContainer
      component={Paper}
      sx={{
        borderRadius: '24px',
        boxShadow: "0 20px 50px rgba(0,0,0,0.05)",
        overflow: 'hidden',
        background: 'rgba(255, 255, 255, 0.8)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 255, 255, 0.5)'
      }}
    >
      <Table>
        <TableHead>
          <TableRow sx={{
            background: 'linear-gradient(180deg, rgba(248,250,252,0.8) 0%, rgba(241,245,249,0.8) 100%)',
            '& .MuiTableCell-head': {
              fontWeight: 700,
              fontSize: '0.875rem',
              color: '#475569',
              borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
              py: 2
            }
          }}>
            <TableCell>Queue No.</TableCell>
            <TableCell>Patient</TableCell>
            <TableCell>Type</TableCell>
            <TableCell>Doctor</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Arrival</TableCell>
            {!isAdmin && <TableCell sx={{ textAlign: "right" }}>Actions</TableCell>}
          </TableRow>
        </TableHead>
        <TableBody>
          {queue.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7}>
                <Box sx={{ textAlign: "center", py: 8 }}>
                  <Fade in={true} timeout={500}>
                    <Box>
                      <InboxIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2, opacity: 0.5 }} />
                      <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 500 }}>
                        No patients in queue right now
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                        Patients will appear here when added to the queue
                      </Typography>
                    </Box>
                  </Fade>
                </Box>
              </TableCell>
            </TableRow>
          ) : (
            queue.map((entry, index) => (
              <Fade in={true} timeout={300 + index * 50} key={entry.id}>
                <TableRow
                  hover
                  sx={{
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      transform: 'scale(1.01)',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                    },
                    '& .MuiTableCell-root': {
                      borderBottom: '1px solid rgba(0,0,0,0.08)',
                    }
                  }}
                >
                  <TableCell>
                    <Box sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 36,
                      height: 36,
                      borderRadius: 1.5,
                      backgroundColor: 'primary.main',
                      color: 'white',
                      fontWeight: 600,
                      fontSize: '0.875rem',
                    }}>
                      #{entry.queueNo}
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Avatar
                        sx={{
                          width: 40,
                          height: 40,
                          backgroundColor: 'primary.main',
                        }}
                      >
                        <PersonIcon />
                      </Avatar>
                      <Box>
                        <Typography fontWeight={600} sx={{ mb: 0.25 }}>
                          {entry.patientName}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
                          {entry.type === "SELF" ? "Primary Patient" : "Dependent"}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={entry.type}
                      size="small"
                      variant="outlined"
                      sx={{
                        fontWeight: 500,
                        fontSize: '0.75rem',
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      {entry.doctorName}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={statusLabels[entry.status] ?? entry.status.replace(/_/g, " ")}
                      color={statusColors[entry.status] ?? "default"}
                      size="small"
                      sx={{
                        fontWeight: 500,
                        fontSize: '0.75rem',
                        animation: entry.status === 'CALLING' ? 'pulse 2s infinite' : 'none',
                        '@keyframes pulse': {
                          '0%, 100%': { opacity: 1 },
                          '50%': { opacity: 0.6 },
                        },
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.85rem' }}>
                      {entry.arrivalTime}
                    </Typography>
                  </TableCell>
                  {!isAdmin && (
                    <TableCell align="right">
                      <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
                        {getActionsForStatus(entry).map((actionItem) => (
                          <Tooltip key={actionItem.action} title={actionItem.tooltip} arrow>
                            <IconButton
                              size="small"
                              onClick={() => handleAction(actionItem.action as any, entry)}
                              disabled={actionItem.disabled}
                              sx={{
                                transition: 'all 0.2s ease',
                                '&:hover': {
                                  transform: 'scale(1.1)',
                                },
                                ...(actionItem.action === 'skip' && {
                                  color: 'warning.main',
                                  '&:hover': { backgroundColor: 'warning.light', color: 'warning.dark' }
                                }),
                                ...((actionItem.action === 'finishConsultation' || actionItem.action === 'markAsDone') && {
                                  color: 'success.main',
                                  '&:hover': { backgroundColor: 'success.light', color: 'success.dark' }
                                }),
                                ...(actionItem.action === 'callPatient' && {
                                  color: 'primary.main',
                                  '&:hover': { backgroundColor: 'primary.light', color: 'primary.dark' }
                                }),
                                ...(actionItem.action === 'removePatient' && {
                                  color: 'error.main',
                                  '&:hover': { backgroundColor: 'error.light', color: 'error.dark' }
                                }),
                              }}
                            >
                              {actionItem.icon}
                            </IconButton>
                          </Tooltip>
                        ))}
                      </Box>
                    </TableCell>
                  )}
                </TableRow>
              </Fade>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
