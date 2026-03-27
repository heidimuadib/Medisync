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
  Grid,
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
  onPrint?: (r: MedicalRecord) => void;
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
  onPrint,
}: {
  record: MedicalRecord;
  onEdit: (r: MedicalRecord) => void;
  onDelete: (r: MedicalRecord) => void;
  onPrint: (r: MedicalRecord) => void;
}) {
  const hasSoap = record.subjective || record.objective || record.assessment;
  const hasPlan = record.plan_diagnostics || record.plan_medications || record.plan_instructions || record.plan_notes;

  return (
    <Box
      sx={{
        p: 3,
        borderRadius: '24px',
        border: '1px solid rgba(255, 255, 255, 0.6)',
        mb: 0,
        bgcolor: 'rgba(255, 255, 255, 0.5)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        position: 'relative',
        overflow: 'hidden',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.02)',
        '&:hover': {
          boxShadow: '0 20px 40px -5px rgba(0, 0, 0, 0.05)',
          transform: 'translateY(-4px) scale(1.005)',
          borderColor: 'rgba(59, 130, 246, 0.4)',
          bgcolor: 'rgba(255, 255, 255, 0.8)',
          '& .action-buttons': { opacity: 1, transform: 'translateY(0)' }
        },
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
        <Stack spacing={1.5} sx={{ width: '100%' }}>
          <Stack direction="row" alignItems="center" spacing={1.5} flexWrap="wrap" gap={1}>
            <Chip
              size="small"
              icon={<DescriptionIcon style={{ fontSize: 16 }} />}
              label={record.chief_complaint || 'Medical Record'}
              sx={{
                fontWeight: 700,
                height: 32,
                px: 1,
                bgcolor: 'rgba(59, 130, 246, 0.1)',
                color: '#2563eb',
                border: '1px solid rgba(59, 130, 246, 0.2)',
                backdropFilter: 'blur(4px)',
                '& .MuiChip-icon': { color: '#2563eb' }
              }}
            />
            <Tooltip title="Encounter timestamp">
              <Stack direction="row" spacing={0.5} alignItems="center" sx={{
                color: '#64748b',
                bgcolor: 'rgba(255, 255, 255, 0.6)',
                px: 1.5,
                py: 0.5,
                borderRadius: '20px',
                border: '1px solid rgba(226, 232, 240, 0.6)'
              }}>
                <HistoryToggleOffIcon style={{ fontSize: 14 }} />
                <Typography variant="caption" fontWeight={600}>{formatRecordDate(record)}</Typography>
              </Stack>
            </Tooltip>
          </Stack>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            {/* SOAP Section */}
            {hasSoap && (
              <Box sx={{ p: 2, borderRadius: '16px', bgcolor: 'rgba(59, 130, 246, 0.03)', border: '1px solid rgba(59, 130, 246, 0.1)' }}>
                <Typography variant="caption" sx={{ color: '#3b82f6', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', mb: 1 }}>
                  Clinical Analysis (SOAP)
                </Typography>
                <Grid container spacing={2}>
                   {record.subjective && (
                     <Grid item xs={12}>
                        <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700 }}>SUBJECTIVE: </Typography>
                        <Typography variant="body2" component="span" sx={{ color: '#1e293b' }}>{record.subjective}</Typography>
                     </Grid>
                   )}
                   {record.objective && (
                     <Grid item xs={12}>
                        <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700 }}>OBJECTIVE: </Typography>
                        <Typography variant="body2" component="span" sx={{ color: '#1e293b' }}>{record.objective}</Typography>
                     </Grid>
                   )}
                   {record.assessment && (
                     <Grid item xs={12}>
                        <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700 }}>ASSESSMENT: </Typography>
                        <Typography variant="body2" component="span" sx={{ color: '#1e293b', fontWeight: 600 }}>{record.assessment}</Typography>
                     </Grid>
                   )}
                </Grid>
              </Box>
            )}

            {/* ICD Codes & Legacy Diagnosis */}
            {(record.diagnosis || (record.diagnosis_icd_codes && record.diagnosis_icd_codes.length > 0)) && (
              <Box sx={{ p: 2, borderRadius: '16px', bgcolor: 'rgba(255, 255, 255, 0.5)', border: '1px solid rgba(226, 232, 240, 0.8)' }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', mb: 1 }}>
                  Final Diagnosis
                </Typography>
                {record.diagnosis && <Typography variant="body1" sx={{ color: '#1e293b', fontWeight: 600, mb: 1 }}>{record.diagnosis}</Typography>}
                <Stack direction="row" spacing={1} flexWrap="wrap" gap={0.5}>
                  {record.diagnosis_icd_codes?.map((code, i) => (
                    <Chip key={i} label={code} size="small" sx={{ bgcolor: '#f1f5f9', fontWeight: 600, fontSize: '0.7rem' }} />
                  ))}
                </Stack>
              </Box>
            )}

            {/* Plan Section */}
            {hasPlan && (
              <Box sx={{ p: 2, borderRadius: '16px', bgcolor: 'rgba(16, 185, 129, 0.03)', border: '1px solid rgba(16, 185, 129, 0.1)' }}>
                <Typography variant="caption" sx={{ color: '#10b981', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', mb: 1 }}>
                  Treatment Plan
                </Typography>
                <Grid container spacing={2}>
                  {record.plan_medications && (
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" sx={{ color: '#059669', fontWeight: 700, display: 'block' }}>MEDICATIONS</Typography>
                      <Typography variant="body2" sx={{ color: '#1e293b' }}>{record.plan_medications}</Typography>
                    </Grid>
                  )}
                  {record.plan_diagnostics && (
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" sx={{ color: '#059669', fontWeight: 700, display: 'block' }}>DIAGNOSTICS</Typography>
                      <Typography variant="body2" sx={{ color: '#1e293b' }}>{record.plan_diagnostics}</Typography>
                    </Grid>
                  )}
                </Grid>
              </Box>
            )}

            {record.attachment_urls && record.attachment_urls.length > 0 && (
              <Box sx={{ mt: 1 }}>
                 <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700, display: 'block', mb: 0.5 }}>ATTACHMENTS</Typography>
                 <Stack direction="row" spacing={1}>
                    {record.attachment_urls.map((url, i) => (
                      <Button 
                        key={i} 
                        variant="outlined" 
                        size="small" 
                        href={url} 
                        target="_blank"
                        sx={{ fontSize: '0.7rem', textTransform: 'none', bgcolor: '#f1f5f9' }}
                      >
                        View Attachment {i+1}
                      </Button>
                    ))}
                 </Stack>
              </Box>
            )}
          </Box>
        </Stack>

        <Stack
          className="action-buttons"
          direction="column"
          spacing={1}
          sx={{
            opacity: { xs: 1, md: 0.6 },
            transform: { xs: 'none', md: 'translateY(10px)' },
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
          }}
        >
          <Tooltip title="Edit">
            <IconButton
              size="small"
              onClick={() => onEdit(record)}
              sx={{
                bgcolor: 'white',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                boxShadow: '0 2px 5px rgba(0,0,0,0.05)',
                '&:hover': { bgcolor: '#3b82f6', borderColor: '#3b82f6', color: 'white' }
              }}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Print Consultation">
            <IconButton
              size="small"
              onClick={() => onPrint(record)}
              sx={{
                bgcolor: 'white',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                color: '#64748b',
                boxShadow: '0 2px 5px rgba(0,0,0,0.05)',
                '&:hover': { bgcolor: '#1e293b', borderColor: '#1e293b', color: 'white' }
              }}
            >
              <HistoryToggleOffIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton
              size="small"
              onClick={() => onDelete(record)}
              sx={{
                bgcolor: 'white',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                color: '#ef4444',
                boxShadow: '0 2px 5px rgba(0,0,0,0.05)',
                '&:hover': { bgcolor: '#ef4444', borderColor: '#ef4444', color: 'white' }
              }}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>


      <Divider sx={{ borderColor: 'rgba(0, 0, 0, 0.04)' }} />

      <Stack direction="row" spacing={1} alignItems="center" sx={{ color: '#94a3b8' }}>
        <CalendarTodayIcon style={{ fontSize: 14 }} />
        <Typography variant="caption" fontWeight={600}>Created {format(new Date(record.created_at), 'MMM d, yyyy')}</Typography>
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
  onPrint,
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
        borderRadius: '32px',
        border: '1px solid rgba(255, 255, 255, 0.4)',
        background: 'rgba(255, 255, 255, 0.3)',
        backdropFilter: 'blur(24px)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.05)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 3, zIndex: 2 }}>
        <Stack spacing={0.5}>
          <Typography variant="h5" sx={{ fontWeight: 800, letterSpacing: '-0.02em', color: '#0f172a' }}>
            {selectedPatientName ? `${selectedPatientName}'s Records` : 'Medical Records'}
          </Typography>
          {selectedPatient ? (
            <Stack direction="row" spacing={1} alignItems="center">
              {(() => {
                const rel = getAMRPatientRelationshipLabel(selectedPatient!);
                const primaryEmail = getAMRPrimaryEmail(selectedPatient!);
                return (
                  <>
                    {rel && (
                      <Chip
                        label={rel}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          bgcolor: 'rgba(59, 130, 246, 0.1)',
                          color: '#3b82f6',
                          borderRadius: '6px',
                          border: '1px solid rgba(59, 130, 246, 0.2)'
                        }}
                      />
                    )}
                    {selectedPatient!.relationshipToUser && selectedPatient!.relationshipToUser !== 'SELF' && primaryEmail && (
                      <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 500 }}>
                        Primary: {primaryEmail}
                      </Typography>
                    )}
                  </>
                );
              })()}
            </Stack>
          ) : null}
          <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>
            {selectedPatientName
              ? loading
                ? 'Loading timeline…'
                : `${rawRecordsCount} record${rawRecordsCount === 1 ? '' : 's'} found`
              : 'Select a patient to view timeline.'}
          </Typography>
        </Stack>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Tooltip title="Sort order">
            <IconButton
              onClick={() => !disableActions && onSortChange(sortOrder === 'desc' ? 'asc' : 'desc')}
              disabled={disableActions}
              sx={{
                bgcolor: 'rgba(255, 255, 255, 0.5)',
                backdropFilter: 'blur(4px)',
                border: '1px solid rgba(255, 255, 255, 0.6)',
                borderRadius: '12px',
                transition: 'all 0.2s',
                '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.8)', borderColor: '#cbd5e1' }
              }}
            >
              <HistoryToggleOffIcon fontSize="small" sx={{ color: '#64748b', transform: sortOrder === 'asc' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
            </IconButton>
          </Tooltip>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={onCreate}
            disabled={disableActions}
            sx={{
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
              textTransform: 'none',
              fontWeight: 700,
              px: 3,
              py: 1,
              border: '1px solid rgba(255, 255, 255, 0.2)',
              '&:hover': {
                boxShadow: '0 8px 20px rgba(59, 130, 246, 0.4)',
                transform: 'translateY(-1px)'
              }
            }}
          >
            Add Record
          </Button>
        </Stack>
      </Stack>

      <Divider sx={{ mb: 3, borderColor: 'rgba(255, 255, 255, 0.4)' }} />

      <Stack spacing={1.5} sx={{ mb: 3, zIndex: 2 }}>
        <TextField
          placeholder={disableActions ? 'Select a patient to search records…' : 'Search records...'}
          value={searchTerm}
          onChange={(event) => onSearch(event.target.value)}
          size="small"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" sx={{ color: '#94a3b8' }} />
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
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: '20px',
              bgcolor: 'rgba(255, 255, 255, 0.5)',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
              border: '1px solid rgba(255,255,255,0.6)',
              transition: 'all 0.3s ease',
              '& fieldset': { border: 'none' },
              '&:hover': {
                bgcolor: 'rgba(255, 255, 255, 0.7)',
                boxShadow: '0 6px 16px rgba(0,0,0,0.06)',
              },
              '&.Mui-focused': {
                bgcolor: 'rgba(255, 255, 255, 0.9)',
                boxShadow: '0 0 0 2px rgba(59, 130, 246, 0.5)',
              },
            }
          }}
        />
      </Stack>

      {disableActions ? (
        <Stack spacing={2} alignItems="center" justifyContent="center" sx={{ flex: 1, py: 8, textAlign: 'center', opacity: 0.7 }}>
          <Box sx={{
            width: 80,
            height: 80,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, rgba(241, 245, 249, 0.8) 0%, rgba(241, 245, 249, 0.4) 100%)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 1,
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.05)',
            border: '1px solid rgba(255, 255, 255, 0.6)'
          }}>
            <InfoOutlinedIcon sx={{ fontSize: 40, color: '#94a3b8' }} />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b' }}>Choose a patient</Typography>
          <Typography variant="body2" sx={{ color: '#64748b', maxWidth: 360 }}>
            Select a patient from the list to view their medical record history.
          </Typography>
        </Stack>
      ) : showEmptyState ? (
        <Stack spacing={2.5} alignItems="center" justifyContent="center" sx={{ flex: 1, py: 8 }}>
          <Box sx={{
            width: 80,
            height: 80,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.2) 0%, rgba(59, 130, 246, 0.05) 100%)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 1,
            boxShadow: '0 8px 32px rgba(59, 130, 246, 0.1)',
            border: '1px solid rgba(59, 130, 246, 0.2)'
          }}>
            <InfoOutlinedIcon sx={{ fontSize: 40, color: '#3b82f6' }} />
          </Box>
          <Stack spacing={1} alignItems="center">
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b' }}>No records found</Typography>
            <Typography variant="body2" sx={{ color: '#64748b', maxWidth: 360, textAlign: 'center' }}>
              {searchTerm
                ? 'Try broadening your search keywords.'
                : 'Add a new record to start the timeline.'}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1.5}>
            <Button
              variant="outlined"
              onClick={() => onSearch('')}
              sx={{
                borderRadius: '12px',
                textTransform: 'none',
                fontWeight: 600,
                borderColor: 'rgba(203, 213, 225, 0.8)',
                color: '#64748b',
                bgcolor: 'rgba(255, 255, 255, 0.5)',
                backdropFilter: 'blur(4px)'
              }}
            >
              Clear search
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={onCreate}
              sx={{
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
                textTransform: 'none',
                fontWeight: 600
              }}
            >
              Create record
            </Button>
          </Stack>
        </Stack>
      ) : (
        <Box sx={{
          flex: 1,
          overflowY: 'auto',
          pr: 1,
          mx: -1,
          px: 1,
          zIndex: 2,
          '&::-webkit-scrollbar': { display: 'none' },
          scrollbarWidth: 'none',
          msOverflowStyle: 'none'
        }}>
          <List sx={{ pt: 0, display: 'flex', flexDirection: 'column', gap: 2.5, pb: 2 }}>
            {records.map((record) => (
              <RecordListItem key={record.record_id} record={record} onEdit={onEdit} onDelete={onDelete} onPrint={onPrint || (() => {})} />
            ))}
          </List>
        </Box>
      )}
    </Paper>
  );
}



