import React, { useState, useMemo } from 'react';
import { 
  format, 
  startOfDay, 
  endOfDay, 
  subDays, 
  startOfWeek, 
  endOfWeek, 
  subWeeks, 
  startOfMonth, 
  endOfMonth, 
  subMonths, 
  startOfYear, 
  endOfYear 
} from 'date-fns';
import { Box, Container, Grid, Typography, Paper, Stack, TextField, MenuItem, IconButton, Tooltip, InputAdornment, Fade, CircularProgress, Button, Divider } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import HistoryToggleOffIcon from '@mui/icons-material/HistoryToggleOff';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import FilterAltIcon from '@mui/icons-material/FilterAlt';

import { useAdminMedicalRecords, CreateRecordData, MedicalRecord } from '../logic/useAdminMedicalRecords';
import { useAdminDoctors } from '../../adminsharedqueueingandappointment/hooks/useAdminDoctors';
import PatientsList from '../UI/PatientsList';
import RecordsList from '../UI/RecordsList';
import RecordForm from '../UI/RecordForm';
import AuditRecordsTable from '../UI/AuditRecordsTable';
import AuditRecordDrawer from '../UI/AuditRecordDrawer';
import ConsultationPrintTemplate from '../UI/ConsultationPrintTemplate';
import { useAuth } from '../../../context/AuthContext';

export default function AdminMedicalRecords() {
  const { user } = useAuth();
  const isSuperadmin = user?.role === 'SUPERADMIN' || user?.role === 'ADMIN';

  const {
    patients,
    loadingPatients,
    records,
    loadingRecords,
    allRecords,
    loadingAllRecords,
    selectedPatientId,
    selectedPatient,
    isFormOpen,
    editingRecord,
    patientSearchTerm,
    recordSearchTerm,
    recordSortOrder,
    auditDoctorId,
    setAuditDoctorId,
    auditDateFrom,
    setAuditDateFrom,
    auditDateTo,
    setAuditDateTo,
    createRecordMutation,
    updateRecordMutation,
    deleteRecordMutation,
    setPatientSearchTerm,
    handleRecordSearch,
    handleRecordSortChange,
    handleClearSelection,
    handleSelectPatient,
    handleOpenCreate,
    handleOpenEdit,
    handleCloseForm,
    fetchCaseHistory,
  } = useAdminMedicalRecords();

  const { doctors = [] } = useAdminDoctors();
  const [printableRecord, setPrintableRecord] = useState<MedicalRecord | null>(null);
  const [selectedAuditRecord, setSelectedAuditRecord] = useState<MedicalRecord | null>(null);
  const [isAuditDrawerOpen, setIsAuditDrawerOpen] = useState(false);
  const [timePeriod, setTimePeriod] = useState('CUSTOM');

  const handleTimePeriodChange = (period: string) => {
    setTimePeriod(period);
    if (period === 'CUSTOM') return;

    const now = new Date();
    let from: Date;
    let to: Date;

    switch (period) {
      case 'TODAY':
        from = startOfDay(now);
        to = endOfDay(now);
        break;
      case 'YESTERDAY':
        from = startOfDay(subDays(now, 1));
        to = endOfDay(subDays(now, 1));
        break;
      case 'THIS_WEEK':
        from = startOfWeek(now);
        to = endOfWeek(now);
        break;
      case 'LAST_WEEK':
        from = startOfWeek(subWeeks(now, 1));
        to = endOfWeek(subWeeks(now, 1));
        break;
      case 'THIS_MONTH':
        from = startOfMonth(now);
        to = endOfMonth(now);
        break;
      case 'LAST_MONTH':
        from = startOfMonth(subMonths(now, 1));
        to = endOfMonth(subMonths(now, 1));
        break;
      case 'THIS_YEAR':
        from = startOfYear(now);
        to = endOfYear(now);
        break;
      default:
        return;
    }

    setAuditDateFrom(format(from, 'yyyy-MM-dd'));
    setAuditDateTo(format(to, 'yyyy-MM-dd'));
  };

  const calculateAge = (dob?: string) => {
    if (!dob) return undefined;
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const handlePrint = (record: MedicalRecord) => {
    setPrintableRecord(record);
    setTimeout(() => {
      window.print();
    }, 500);
  };

  const handleViewAuditDetail = (record: MedicalRecord) => {
    setSelectedAuditRecord(record);
    setIsAuditDrawerOpen(true);
  };

  return (
    <Container
      maxWidth="xl"
      disableGutters
      sx={{
        py: 3,
        px: { xs: 2, lg: 3 },
        height: '100%',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
        overflow: 'hidden',
        position: 'relative',
        background: '#f8fafc',
        fontFamily: "'Outfit', 'Inter', sans-serif",
      }}
    >
      {/* Dynamic Background Effects */}
      <Box sx={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0, background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)' }}>
        <style>{`
          @keyframes bgShift {
            0% { transform: translateY(0); }
            100% { transform: translateY(-32px); }
          }
          @keyframes pulseBg {
            0% { transform: scale(1); opacity: 0.5; }
            100% { transform: scale(1.1); opacity: 0.8; }
          }
        `}</style>
        <Box sx={{
          position: 'absolute', top: 0, left: 0, width: '100%', height: '120%', /* extra height for animation */
          opacity: 0.2,
          backgroundImage: 'radial-gradient(#94a3b8 1px, transparent 1px)',
          backgroundSize: '32px 32px',
          animation: 'bgShift 60s linear infinite',
        }} />
        <Box sx={{
          position: 'absolute',
          top: '-20%',
          left: '-10%',
          width: '60%',
          height: '60%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(59,130,246,0.15) 0%, rgba(59,130,246,0) 70%)',
          filter: 'blur(60px)',
          animation: 'pulseBg 10s ease-in-out infinite alternate',
        }} />
        <Box sx={{
          position: 'absolute',
          bottom: '-20%',
          right: '-10%',
          width: '60%',
          height: '60%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(14,165,233,0.15) 0%, rgba(14,165,233,0) 70%)',
          filter: 'blur(60px)',
          animation: 'pulseBg 12s ease-in-out infinite alternate-reverse',
        }} />
      </Box>

      {!isSuperadmin && (
        <Box sx={{ 
          position: 'sticky', 
          top: 0, 
          zIndex: 1000, 
          mb: 4, 
          pt: 1, 
          pb: 1,
          transition: 'all 0.3s ease'
        }}>
          <Paper sx={{
            p: { xs: 2.5, md: 3 },
            borderRadius: '24px',
            bgcolor: 'rgba(255, 255, 255, 0.8)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.6)',
            boxShadow: '0 4px 24px -1px rgba(0, 0, 0, 0.05)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 900, color: '#0f172a', letterSpacing: '-0.03em', mb: 0.5, fontFamily: "'Outfit', 'Inter', sans-serif" }}>
                Medical Records Center
              </Typography>
              <Typography variant="subtitle2" sx={{ color: '#64748b', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#10b981', boxShadow: '0 0 12px #10b981' }} />
                Manage and review patient clinical history and encounters.
              </Typography>
            </Box>
          </Paper>
        </Box>
      )}

      {/* SUPERADMIN UI: UNIFIED AUDIT CONSOLE */}
      {isSuperadmin ? (
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, position: 'relative', zIndex: 1, overflow: 'hidden' }}>
          
          <Paper sx={{
            p: { xs: 3, md: 4 },
            borderRadius: '28px',
            bgcolor: 'rgba(255, 255, 255, 0.85)',
            backdropFilter: 'blur(24px)',
            border: '1px solid rgba(255, 255, 255, 0.6)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.06)',
            position: 'sticky',
            top: 0,
            zIndex: 1000,
          }}>
            {/* Console Header Info */}
            <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Box>
                <Typography variant="h4" sx={{ fontWeight: 900, color: '#0f172a', letterSpacing: '-0.03em', mb: 0.5, fontFamily: "'Outfit', 'Inter', sans-serif" }}>
                  Medical Records Audit Console
                </Typography>
                <Typography variant="subtitle2" sx={{ color: '#64748b', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#10b981', boxShadow: '0 0 12px #10b981' }} />
                  Unified administrative monitoring and oversight of clinical record activity.
                </Typography>
              </Box>
            </Box>

            <Divider sx={{ mb: 4, opacity: 0.6 }} />

            {/* Audit Filter Row */}
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', lg: 'row' }, alignItems: 'center', gap: 3 }}>
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ color: '#64748b', minWidth: 140 }}>
                <FilterAltIcon fontSize="small" />
                <Typography variant="body2" sx={{ fontWeight: 900, letterSpacing: '0.05em', fontFamily: "'Outfit', 'Inter', sans-serif" }}>AUDIT FILTERS</Typography>
              </Stack>

              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} sm={3}>
                  <TextField
                    fullWidth
                    placeholder="Search Patient or Doctor..."
                    value={recordSearchTerm}
                    onChange={(e) => handleRecordSearch(e.target.value)}
                    size="small"
                    InputProps={{
                      startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" sx={{ color: '#94a3b8' }} /></InputAdornment>,
                      sx: { borderRadius: '12px', bgcolor: 'white', '& .MuiOutlinedInput-root': { fontFamily: "'Outfit', 'Inter', sans-serif" } }
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={2.5}>
                  <TextField
                    select
                    fullWidth
                    size="small"
                    label="Filter by Doctor"
                    value={auditDoctorId}
                    onChange={(e) => setAuditDoctorId(e.target.value)}
                    InputProps={{ sx: { borderRadius: '12px', bgcolor: 'white' } }}
                  >
                    <MenuItem value="ALL">All Doctors</MenuItem>
                    {doctors.map((d: any) => (
                      <MenuItem key={d.id} value={d.id}>Dr. {d.first_name} {d.last_name}</MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={2}>
                  <TextField
                    select
                    fullWidth
                    size="small"
                    label="Time Period"
                    value={timePeriod}
                    onChange={(e) => handleTimePeriodChange(e.target.value)}
                    InputProps={{ sx: { borderRadius: '12px', bgcolor: 'white' } }}
                  >
                    <MenuItem value="CUSTOM">Custom Range</MenuItem>
                    <MenuItem value="TODAY">Today</MenuItem>
                    <MenuItem value="YESTERDAY">Yesterday</MenuItem>
                    <MenuItem value="THIS_WEEK">This Week</MenuItem>
                    <MenuItem value="LAST_WEEK">Last Week</MenuItem>
                    <MenuItem value="THIS_MONTH">This Month</MenuItem>
                    <MenuItem value="LAST_MONTH">Last Month</MenuItem>
                    <MenuItem value="THIS_YEAR">This Year</MenuItem>
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={4.5}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <TextField
                      type="date"
                      size="small"
                      label="From"
                      value={auditDateFrom || ''}
                      onChange={(e) => {
                        setAuditDateFrom(e.target.value);
                        setTimePeriod('CUSTOM');
                      }}
                      InputLabelProps={{ shrink: true }}
                      InputProps={{ sx: { borderRadius: '12px', bgcolor: 'white' } }}
                    />
                    <TextField
                      type="date"
                      size="small"
                      label="To"
                      value={auditDateTo || ''}
                      onChange={(e) => {
                        setAuditDateTo(e.target.value);
                        setTimePeriod('CUSTOM');
                      }}
                      InputLabelProps={{ shrink: true }}
                      InputProps={{ sx: { borderRadius: '12px', bgcolor: 'white' } }}
                    />
                    {(auditDoctorId !== 'ALL' || auditDateFrom || auditDateTo || recordSearchTerm) && (
                      <Tooltip title="Clear Filters">
                        <IconButton onClick={() => {
                          setAuditDoctorId('ALL');
                          setAuditDateFrom(null);
                          setAuditDateTo(null);
                          setTimePeriod('CUSTOM');
                          handleRecordSearch('');
                        }} sx={{ color: '#ef4444' }}>
                          <CloseIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Stack>
                </Grid>
              </Grid>
            </Box>
          </Paper>

          {/* Audit Results Table */}
          <Box sx={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <AuditRecordsTable 
              records={allRecords} 
              onView={handleViewAuditDetail}
              loading={loadingAllRecords}
            />
          </Box>

          {/* Audit Detail Drawer */}
          <AuditRecordDrawer 
            open={isAuditDrawerOpen} 
            onClose={() => setIsAuditDrawerOpen(false)} 
            record={selectedAuditRecord} 
            fetchCaseHistory={fetchCaseHistory}
          />
        </Box>
      ) : (
        /* DOCTOR/STAFF UI: PATIENT LIST + TIMELINE (ORIGINAL WORKFLOW) */
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            gap: 3,
            height: '100%',
            overflow: 'hidden',
            zIndex: 1,
            position: 'relative',
          }}
        >
          <Box
            sx={{
              flexShrink: 0,
              width: { xs: '100%', md: 380, lg: 420 },
              display: 'flex',
              flexDirection: 'column',
              height: '100%',
              minHeight: 0,
              overflow: 'hidden',
            }}
          >
            <PatientsList
              patients={patients}
              selectedPatientId={selectedPatientId}
              searchTerm={patientSearchTerm}
              onSearch={setPatientSearchTerm}
              onSelect={handleSelectPatient}
              onClearSelection={handleClearSelection}
              loading={loadingPatients}
            />
          </Box>
          <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
            <RecordsList
              records={records}
              rawRecordsCount={records.length}
              selectedPatientName={selectedPatient ? `${selectedPatient.firstName} ${selectedPatient.lastName}` : undefined}
              selectedPatient={selectedPatient}
              onCreate={handleOpenCreate}
              onEdit={handleOpenEdit}
              onDelete={(r) => deleteRecordMutation.mutate({ patientId: r.patient_id, recordId: r.record_id })}
              onPrint={handlePrint}
              onSearch={handleRecordSearch}
              searchTerm={recordSearchTerm}
              sortOrder={recordSortOrder}
              onSortChange={handleRecordSortChange}
              loading={loadingRecords}
            />
          </Box>
        </Box>
      )}

      {/* Read-Only Forms and Components for Non-Audit Views */}
      {!isSuperadmin && (
        <RecordForm
          open={isFormOpen}
          record={editingRecord}
          patientName={selectedPatient ? `${selectedPatient.firstName} ${selectedPatient.lastName}` : undefined}
          patientDob={selectedPatient?.dateOfBirth}
          onClose={handleCloseForm}
          onSubmit={async (data) => {
            if (!selectedPatientId) return;
            if (editingRecord) {
              updateRecordMutation.mutate({ patientId: selectedPatientId, recordId: editingRecord.record_id, data });
            } else {
              createRecordMutation.mutate({ patientId: selectedPatientId, data: data as CreateRecordData });
            }
          }}
        />
      )}

      {printableRecord && (
        <ConsultationPrintTemplate 
          record={printableRecord}
          patientName={selectedPatient ? `${selectedPatient.firstName} ${selectedPatient.lastName}` : undefined}
          patientAge={selectedPatient?.dateOfBirth ? calculateAge(selectedPatient.dateOfBirth) : undefined}
        />
      )}
    </Container>
  );
}




