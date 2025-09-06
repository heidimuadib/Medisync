import React from 'react';
import { Grid, Container, Paper } from '@mui/material';
import { useAdminMedicalRecords, CreateRecordData } from '../logic/useAdminMedicalRecords';
import PatientsList from '../UI/PatientsList';
import RecordsList from '../UI/RecordsList';
import RecordForm from '../UI/RecordForm';

export default function AdminMedicalRecords() {
  const {
    patients,
    loadingPatients,
    records,
    loadingRecords,
    selectedPatientId,
    isFormOpen,
    editingRecord,
    searchTerm,
    createRecordMutation,
    updateRecordMutation,
    deleteRecordMutation,
    setSearchTerm,
    handleSelectPatient,
    handleOpenCreate,
    handleOpenEdit,
    handleCloseForm,
  } = useAdminMedicalRecords();

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Grid container spacing={3}>
        <Grid item xs={12} md={4} lg={3}>
          <PatientsList
            patients={patients}
            selectedPatientId={selectedPatientId}
            searchTerm={searchTerm}
            onSearch={setSearchTerm}
            onSelect={handleSelectPatient}
          />
        </Grid>
        <Grid item xs={12} md={8} lg={9}>
          <RecordsList
            records={records}
            onCreate={handleOpenCreate}
            onEdit={handleOpenEdit}
            onDelete={(r) => deleteRecordMutation.mutate({ patientId: r.patient_id, recordId: r.id })}
          />
        </Grid>
      </Grid>

      <RecordForm
        open={isFormOpen}
        record={editingRecord}
        onClose={handleCloseForm}
        onSubmit={async (data) => {
          if (!selectedPatientId) return;
          if (editingRecord) {
            updateRecordMutation.mutate({ patientId: selectedPatientId, recordId: editingRecord.id, data });
          } else {
            if (data.title) {
              createRecordMutation.mutate({ patientId: selectedPatientId, data: data as CreateRecordData });
            }
          }
        }}
      />
    </Container>
  );
}



