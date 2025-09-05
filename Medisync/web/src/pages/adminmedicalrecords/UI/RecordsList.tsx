import React from 'react';
import { Paper, Box, Typography, IconButton, Tooltip, List, ListItem, ListItemText, Divider } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { MedicalRecord } from '../logic/useAdminMedicalRecords';

export default function RecordsList({
  records,
  onCreate,
  onEdit,
  onDelete,
}: {
  records: MedicalRecord[];
  onCreate: () => void;
  onEdit: (r: MedicalRecord) => void;
  onDelete: (r: MedicalRecord) => void;
}) {
  return (
    <Paper sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>Medical Records</Typography>
        <Tooltip title="Add Record">
          <IconButton color="primary" onClick={onCreate}>
            <AddIcon />
          </IconButton>
        </Tooltip>
      </Box>
      <Divider sx={{ mb: 1 }} />
      <Box sx={{ overflowY: 'auto' }}>
        <List>
          {records.map((r) => (
            <ListItem key={r.id} secondaryAction={
              <Box>
                <Tooltip title="Edit">
                  <IconButton size="small" onClick={() => onEdit(r)}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton size="small" color="error" onClick={() => onDelete(r)}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            }>
              <ListItemText primary={r.title} secondary={new Date(r.updated_at).toLocaleString()} />
            </ListItem>
          ))}
          {records.length === 0 && (
            <Typography variant="body2" sx={{ color: '#64748b', px: 2, py: 1 }}>No records found</Typography>
          )}
        </List>
      </Box>
    </Paper>
  );
}



