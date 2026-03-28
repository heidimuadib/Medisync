import React, { useState } from 'react';
import { Box, Container } from '@mui/material';
import { useAdminMedicalRecords, CreateRecordData, MedicalRecord } from '../logic/useAdminMedicalRecords';
import PatientsList from '../UI/PatientsList';
import RecordsList from '../UI/RecordsList';
import RecordForm from '../UI/RecordForm';
import ConsultationPrintTemplate from '../UI/ConsultationPrintTemplate';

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

  const [printableRecord, setPrintableRecord] = useState<MedicalRecord | null>(null);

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
        background: '#f0f4f8', // Fallback
      }}
    >
      {/* Futuristic Animated Background */}
      <Box sx={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
        <Box sx={{
          position: 'absolute',
          top: '-20%',
          left: '-10%',
          width: '60%',
          height: '60%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(59,130,246,0.15) 0%, rgba(59,130,246,0) 70%)',
          filter: 'blur(60px)',
          animation: 'float 20s infinite ease-in-out',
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
          animation: 'float 25s infinite ease-in-out reverse',
        }} />
        <Box sx={{
          position: 'absolute',
          top: '40%',
          left: '40%',
          width: '40%',
          height: '40%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.1) 0%, rgba(139,92,246,0) 70%)',
          filter: 'blur(50px)',
          animation: 'pulse 15s infinite ease-in-out',
        }} />
      </Box>

      <style>
        {`
          @keyframes float {
            0%, 100% { transform: translate(0, 0); }
            50% { transform: translate(30px, 20px); }
          }
          @keyframes pulse {
            0%, 100% { transform: scale(1); opacity: 0.5; }
            50% { transform: scale(1.1); opacity: 0.8; }
          }
        `}
      </style>

      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          gap: { xs: 2.5, md: 3 }, // Increased gap for better separation
          height: '100%',
          overflow: 'hidden',
          zIndex: 1, // Ensure content is above background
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
            rawRecordsCount={rawRecords.length}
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

      <RecordForm
        open={isFormOpen}
        record={editingRecord}
        patientName={selectedPatient ? `${selectedPatient.firstName} ${selectedPatient.lastName}` : undefined}
        patientDob={selectedPatient?.dateOfBirth}
        pastRecords={rawRecords}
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

      {printableRecord && (
        <ConsultationPrintTemplate 
          record={printableRecord}
          patientName={selectedPatient ? `${selectedPatient.firstName} ${selectedPatient.lastName}` : undefined}
          patientAge={selectedPatient?.dateOfBirth ? calculateAge(selectedPatient.dateOfBirth) : undefined}
          doctorName={printableRecord.doctor_first_name ? `${printableRecord.doctor_first_name} ${printableRecord.doctor_last_name}` : undefined}
        />
      )}
    </Container>
  );
}



