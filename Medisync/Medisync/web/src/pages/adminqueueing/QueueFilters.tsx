import React from "react";
import { Box, Button, MenuItem, Typography, CircularProgress, TextField } from "@mui/material";

interface QueueFiltersProps {
  selectedDoctor: string;
  setSelectedDoctor: (value: string) => void;
  selectedStatus: string;
  setSelectedStatus: (value: string) => void;
  onAddQueue: () => void;
  loadingDoctors?: boolean;
  doctors?: { id: string; first_name: string; last_name: string }[];
  isAdmin?: boolean;
}

const statusLabels: Record<string, string> = {
  ALL: "All Statuses",
  WAITING: "on queue",
  ARRIVED: "Arrived",
  CALLING: "Calling",
  SERVING: "In Consult",
  DONE: "Finished",
  SKIPPED: "NAWC",
};

const statusOptions = ["ALL", "WAITING", "ARRIVED", "CALLING", "SERVING", "DONE", "SKIPPED"];

export default function QueueFilters({
  selectedDoctor,
  setSelectedDoctor,
  selectedStatus,
  setSelectedStatus,
  onAddQueue,
  loadingDoctors = false,
  doctors = [],
  isAdmin = false,
}: QueueFiltersProps) {
  const doctorOptions = [{ id: "ALL", label: "All Doctors" }, ...doctors.map((doc) => ({
    id: doc.id,
    label: `${doc.first_name} ${doc.last_name}`.trim(),
  }))];

  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, alignItems: "center", justifyContent: "flex-end" }}>
      <TextField
        select
        size="small"
        label="Doctor"
        value={selectedDoctor}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSelectedDoctor(e.target.value)}
        disabled={loadingDoctors}
        sx={{ minWidth: 160, '& .MuiOutlinedInput-root': { borderRadius: '12px', bgcolor: 'rgba(255, 255, 255, 0.6)' } }}
      >
        {doctorOptions.map((option) => (
          <MenuItem key={option.id} value={option.id}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>
        
      <TextField
        select
        size="small"
        label="Status"
        value={selectedStatus}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSelectedStatus(e.target.value)}
        sx={{ minWidth: 160, '& .MuiOutlinedInput-root': { borderRadius: '12px', bgcolor: 'rgba(255, 255, 255, 0.6)' } }}
      >
        {statusOptions.map((status) => (
          <MenuItem key={status} value={status}>
              {statusLabels[status] ?? status.replace(/_/g, " ")}
          </MenuItem>
        ))}
      </TextField>
        
      {!isAdmin && (
        <Button
          variant="contained"
          size="small"
          onClick={onAddQueue}
          disabled={loadingDoctors}
          sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700, height: 38, px: 2 }}
        >
          {loadingDoctors ? (
            <CircularProgress size={20} color="inherit" />
          ) : (
            "+ Add Queue"
          )}
        </Button>
      )}
    </Box>
  );
}
