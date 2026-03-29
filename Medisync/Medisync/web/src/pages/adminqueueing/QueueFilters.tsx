import React from "react";
import { Box, Button, FormControl, InputLabel, MenuItem, Select, Typography, CircularProgress, Paper } from "@mui/material";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import FilterListIcon from "@mui/icons-material/FilterList";

interface QueueFiltersProps {
  selectedDoctor: string;
  setSelectedDoctor: (value: string) => void;
  selectedStatus: string;
  setSelectedStatus: (value: string) => void;
  onAddQueue: () => void;
  loadingDoctors?: boolean;
  doctors?: { id: string; first_name: string; last_name: string }[];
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
}: QueueFiltersProps) {
  const doctorOptions = [{ id: "ALL", label: "All Doctors" }, ...doctors.map((doc) => ({
    id: doc.id,
    label: `${doc.first_name} ${doc.last_name}`.trim(),
  }))];

  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        borderRadius: 2,
        backgroundColor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center" }}>
        <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
          <FilterListIcon sx={{ color: 'primary.main', fontSize: 28 }} />
          <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary' }}>
        Queue Management
      </Typography>
        </Box>
        
        <FormControl 
          size="small" 
          sx={{ 
            minWidth: 180,
            backgroundColor: 'white',
            borderRadius: 2,
            '& .MuiOutlinedInput-root': {
              borderRadius: 2,
            }
          }} 
          disabled={loadingDoctors}
        >
        <InputLabel>Doctor</InputLabel>
        <Select
          value={selectedDoctor}
          label="Doctor"
          onChange={(e) => setSelectedDoctor(e.target.value)}
        >
          {doctorOptions.map((option) => (
            <MenuItem key={option.id} value={option.id}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
        
        <FormControl 
          size="small" 
          sx={{ 
            minWidth: 180,
            backgroundColor: 'white',
            borderRadius: 2,
            '& .MuiOutlinedInput-root': {
              borderRadius: 2,
            }
          }}
        >
        <InputLabel>Status</InputLabel>
        <Select
          value={selectedStatus}
          label="Status"
          onChange={(e) => setSelectedStatus(e.target.value)}
        >
          {statusOptions.map((status) => (
            <MenuItem key={status} value={status}>
                {statusLabels[status] ?? status.replace(/_/g, " ")}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
        
        <Button
          variant="contained"
          onClick={onAddQueue}
          disabled={loadingDoctors}
          startIcon={loadingDoctors ? <CircularProgress size={20} color="inherit" /> : <AddCircleIcon />}
          sx={{
            borderRadius: 2,
            px: 3,
            py: 1.5,
            fontWeight: 600,
            textTransform: 'none',
            transition: 'all 0.2s ease',
            '&:hover': {
              boxShadow: 4,
            },
          }}
        >
          {loadingDoctors ? "Loading..." : "Add to Queue"}
      </Button>
    </Box>
    </Paper>
  );
}
