import React from 'react';
import { Box, Container } from '@mui/material';
import { useAdminMedicalRecords, CreateRecordData } from '../logic/useAdminMedicalRecords';
import PatientsList from '../UI/PatientsList';
import RecordsList from '../UI/RecordsList';
import RecordForm from '../UI/RecordForm';

export default function AdminMedicalRecords() {
  const {
    patients,
    loadingPatients,
    rawRecords,
    records,
    loadingRecords,
    selectedPatientId,
    selectedPatient,
    isFormOpen,
    editingRecord,
    patientSearchTerm,
    recordSearchTerm,
    recordSortOrder,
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
  } = useAdminMedicalRecords();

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
      }}
    >
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          gap: { xs: 2.5, md: 0 },
          height: '100%',
          overflow: 'hidden',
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
            rawRecordsCount={rawRecords.length}
            selectedPatientName={selectedPatient ? `${selectedPatient.firstName} ${selectedPatient.lastName}` : undefined}
            selectedPatient={selectedPatient}
            onCreate={handleOpenCreate}
            onEdit={handleOpenEdit}
            onDelete={(r) => deleteRecordMutation.mutate({ patientId: r.patient_id, recordId: r.record_id })}
            onSearch={handleRecordSearch}
            searchTerm={recordSearchTerm}
            sortOrder={recordSortOrder}
            onSortChange={handleRecordSortChange}
            loading={loadingRecords}
          />
        </Box>
      </Box>

      <RecordForm
        open={isFormOpen}
        record={editingRecord}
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
    </Container>
  );
}



