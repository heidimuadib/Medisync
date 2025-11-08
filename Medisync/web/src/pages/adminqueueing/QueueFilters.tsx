import React from "react";
import { Box, Button, FormControl, InputLabel, MenuItem, Select, Typography, CircularProgress } from "@mui/material";

interface QueueFiltersProps {
  selectedDoctor: string;
  setSelectedDoctor: (value: string) => void;
  selectedStatus: string;
  setSelectedStatus: (value: string) => void;
  onAddQueue: () => void;
  loadingDoctors?: boolean;
  doctors?: { id: string; first_name: string; last_name: string }[];
}

const statusOptions = ["ALL", "WAITING", "IN_PROGRESS", "SERVED", "SKIPPED"];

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
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center" }}>
      <Typography variant="h5" sx={{ flexGrow: 1, fontWeight: 700 }}>
        Queue Management
      </Typography>
      <FormControl size="small" sx={{ minWidth: 160 }} disabled={loadingDoctors}>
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
      <FormControl size="small" sx={{ minWidth: 160 }}>
        <InputLabel>Status</InputLabel>
        <Select
          value={selectedStatus}
          label="Status"
          onChange={(e) => setSelectedStatus(e.target.value)}
        >
          {statusOptions.map((status) => (
            <MenuItem key={status} value={status}>
              {status === "ALL" ? "All Statuses" : status.replace("_", " ")}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <Button variant="contained" onClick={onAddQueue} disabled={loadingDoctors}>
        {loadingDoctors ? <CircularProgress size={20} color="inherit" /> : "Add to Queue"}
      </Button>
    </Box>
  );
}
