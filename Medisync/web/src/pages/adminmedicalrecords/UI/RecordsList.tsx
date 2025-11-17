import React from 'react';
import {
  Paper,
  Box,
  Typography,
  IconButton,
  Tooltip,
  List,
  Divider,
  Stack,
  Chip,
  Button,
  TextField,
  InputAdornment,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import DescriptionIcon from '@mui/icons-material/Description';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import HistoryToggleOffIcon from '@mui/icons-material/HistoryToggleOff';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import { format } from 'date-fns';
import { MedicalRecord, SortOrder, AdminPatientSummary } from '../logic/useAdminMedicalRecords';
import { getAMRPatientRelationshipLabel, getAMRPrimaryEmail } from '../utils/patientDisplay';

type RecordsListProps = {
  records: MedicalRecord[];
  rawRecordsCount: number;
  selectedPatientName?: string;
  selectedPatient?: AdminPatientSummary | null;
  onCreate: () => void;
  onEdit: (r: MedicalRecord) => void;
  onDelete: (r: MedicalRecord) => void;
  onSearch: (query: string) => void;
  searchTerm: string;
  sortOrder: SortOrder;
  onSortChange: (order: SortOrder) => void;
  loading?: boolean;
};

function formatRecordDate(record: MedicalRecord) {
  const dateSource = record.visit_date || record.updated_at || record.created_at;
  try {
    return format(new Date(dateSource), 'MMM d, yyyy • h:mm a');
  } catch (error) {
    return new Date(dateSource).toLocaleString();
  }
}

function RecordListItem({
  record,
  onEdit,
  onDelete,
}: {
  record: MedicalRecord;
  onEdit: (r: MedicalRecord) => void;
  onDelete: (r: MedicalRecord) => void;
}) {
  return (
    <Box
      sx={{
        p: 2,
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
        mb: 1.5,
        bgcolor: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        transition: (theme) => theme.transitions.create(['box-shadow', 'transform'], { duration: 120 }),
        '&:hover': {
          boxShadow: (theme) => theme.shadows[3],
          transform: 'translateY(-1px)',
        },
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
        <Stack spacing={0.5}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <Chip
              size="small"
              color="primary"
              icon={<DescriptionIcon fontSize="small" />}
              label={record.chief_complaint || 'Medical Record'}
              sx={{ fontWeight: 600 }}
            />
            <Tooltip title="Encounter timestamp">
              <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: 'text.secondary' }}>
                <HistoryToggleOffIcon fontSize="small" />
                <Typography variant="caption">{formatRecordDate(record)}</Typography>
              </Stack>
            </Tooltip>
          </Stack>
          {record.diagnosis || record.treatment_prescription || record.lab_requests || record.notes ? (
            <Stack spacing={0.5}>
              {record.diagnosis && (
                <Typography variant="body2" sx={{ color: 'text.secondary', maxWidth: 580 }}>
                  <strong>Diagnosis:</strong> {record.diagnosis}
                </Typography>
              )}
              {record.treatment_prescription && (
                <Typography variant="body2" sx={{ color: 'text.secondary', maxWidth: 580 }}>
                  <strong>Treatment:</strong> {record.treatment_prescription}
                </Typography>
              )}
              {record.lab_requests && (
                <Typography variant="body2" sx={{ color: 'text.secondary', maxWidth: 580 }}>
                  <strong>Lab Requests:</strong> {record.lab_requests}
                </Typography>
              )}
              {record.notes && (
                <Typography variant="body2" sx={{ color: 'text.secondary', maxWidth: 580 }}>
                  <strong>Notes:</strong> {record.notes}
                </Typography>
              )}
            </Stack>
          ) : (
            <Typography variant="body2" sx={{ color: 'text.disabled', fontStyle: 'italic' }}>
              No medical details recorded
            </Typography>
          )}
        </Stack>
        <Stack direction="row" spacing={1}>
          <Tooltip title="Edit">
            <IconButton size="small" onClick={() => onEdit(record)}>
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton size="small" color="error" onClick={() => onDelete(record)}>
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      <Stack direction="row" spacing={1} alignItems="center" sx={{ color: 'text.secondary' }}>
        <CalendarTodayIcon fontSize="small" />
        <Typography variant="caption">Created {format(new Date(record.created_at), 'MMM d, yyyy')}</Typography>
        {record.updated_at !== record.created_at ? (
          <Typography variant="caption">• Updated {format(new Date(record.updated_at), 'MMM d, yyyy')}</Typography>
        ) : null}
      </Stack>
    </Box>
  );
}

export default function RecordsList({
  records,
  rawRecordsCount,
  selectedPatientName,
  selectedPatient,
  onCreate,
  onEdit,
  onDelete,
  onSearch,
  searchTerm,
  sortOrder,
  onSortChange,
  loading = false,
}: RecordsListProps) {
  const showEmptyState = !loading && records.length === 0 && Boolean(selectedPatientName);
  const disableActions = !selectedPatientName;

  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 3,
        border: '1px solid',
        borderColor: 'divider',
        backgroundColor: '#f8fafc',
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
        <Stack spacing={0.5}>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            {selectedPatientName ? `${selectedPatientName}'s Medical Records` : 'Medical Records'}
          </Typography>
          {selectedPatient ? (
            (() => {
              const rel = getAMRPatientRelationshipLabel(selectedPatient!);
              const primaryEmail = getAMRPrimaryEmail(selectedPatient!);
              return (
                <>
                  {rel ? (
                    <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                      {rel}
                    </Typography>
                  ) : null}
                  {selectedPatient!.relationshipToUser && selectedPatient!.relationshipToUser !== 'SELF' && primaryEmail ? (
                    <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                      Primary Email: {primaryEmail}
                    </Typography>
                  ) : null}
                </>
              );
            })()
          ) : null}
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {selectedPatientName
              ? loading
                ? 'Loading timeline…'
                : `${rawRecordsCount} total record${rawRecordsCount === 1 ? '' : 's'} found`
              : 'Select a patient to review their record timeline.'}
          </Typography>
        </Stack>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Tooltip title="Sort order">
            <Chip
              label={sortOrder === 'desc' ? 'Newest first' : 'Oldest first'}
              onClick={() => !disableActions && onSortChange(sortOrder === 'desc' ? 'asc' : 'desc')}
              icon={<HistoryToggleOffIcon fontSize="small" />}
              clickable
              variant="outlined"
              size="small"
              disabled={disableActions}
            />
          </Tooltip>
          <Button variant="contained" startIcon={<AddIcon />} onClick={onCreate} disabled={disableActions}>
            Add record
          </Button>
        </Stack>
      </Stack>

      <Divider sx={{ mb: 2 }} />

      <Stack spacing={1.5} sx={{ mb: 2 }}>
        <TextField
          placeholder={disableActions ? 'Select a patient to search records…' : 'Search records by complaint, diagnosis, treatment…'}
          value={searchTerm}
          onChange={(event) => onSearch(event.target.value)}
          size="small"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
            endAdornment: searchTerm ? (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => onSearch('')}>
                  <ClearIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ) : undefined,
          }}
          disabled={disableActions}
        />
      </Stack>

      {disableActions ? (
        <Stack spacing={2} alignItems="center" justifyContent="center" sx={{ flex: 1, py: 8, textAlign: 'center' }}>
          <InfoOutlinedIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
          <Typography variant="h6">Choose a patient</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', maxWidth: 360 }}>
            Select a patient from the list to view their medical record history and manage documentation.
          </Typography>
        </Stack>
      ) : showEmptyState ? (
        <Stack spacing={2.5} alignItems="center" justifyContent="center" sx={{ flex: 1, py: 8 }}>
          <InfoOutlinedIcon sx={{ fontSize: 48, color: 'primary.main' }} />
          <Stack spacing={1} alignItems="center">
            <Typography variant="h6">No records match your filters</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', maxWidth: 360, textAlign: 'center' }}>
              {searchTerm
                ? 'Try broadening your search keywords or reset the filters to view all records.'
                : 'Add a new record to kickstart this patient’s timeline.'}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1.5}>
            <Button variant="outlined" onClick={() => onSearch('')}>Clear search</Button>
            <Button variant="contained" startIcon={<AddIcon />} onClick={onCreate}>
              Create record
            </Button>
          </Stack>
        </Stack>
      ) : (
        <Box sx={{ flex: 1, overflowY: 'auto' }}>
          <List sx={{ pt: 0 }}>
            {records.map((record) => (
              <RecordListItem key={record.record_id} record={record} onEdit={onEdit} onDelete={onDelete} />
            ))}
          </List>
        </Box>
      )}
    </Paper>
  );
}



