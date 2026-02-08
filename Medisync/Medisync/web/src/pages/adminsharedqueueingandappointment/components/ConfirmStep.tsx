import React from 'react';
import { Box, Typography, Alert } from '@mui/material';
import { AdminDoctorSummary } from '../../adminappointments/logic/useAdminAppointments';
import { AddressValue } from '../../adminuser/Ui/PhilippineAddressSelector';

interface ConfirmStepProps {
  patientEmail: string;
  target: 'SELF' | 'DEPENDENT';
  emailExists: boolean;
  existingPatient: any;
  primaryFirstName: string;
  primaryLastName: string;
  primaryPhone: string;
  primaryAddressParts: AddressValue;
  createNewDependent: boolean;
  existingDependents: any[];
  selectedDependentId: string;
  dependentFirstName: string;
  dependentLastName: string;
  dependentRelationship: string;
  dependentAddressParts: AddressValue;
  dependentAutoAddress: string;
  doctors: AdminDoctorSummary[];
  doctorId: string;
  appointmentDate: string;
  reasonForVisit: string;
}

export default function ConfirmStep({
  patientEmail,
  target,
  emailExists,
  existingPatient,
  primaryFirstName,
  primaryLastName,
  primaryPhone,
  primaryAddressParts,
  createNewDependent,
  existingDependents,
  selectedDependentId,
  dependentFirstName,
  dependentLastName,
  dependentRelationship,
  dependentAddressParts,
  dependentAutoAddress,
  doctors,
  doctorId,
  appointmentDate,
  reasonForVisit,
}: ConfirmStepProps) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
        Review Appointment Details
      </Typography>
      <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
        <Typography variant="body2" sx={{ mb: 1 }}>
          <strong>Patient Email:</strong> {patientEmail}
        </Typography>
        <Typography variant="body2" sx={{ mb: 1 }}>
          <strong>Appointment For:</strong> {target === 'SELF' ? 'Self' : 'Dependent'}
        </Typography>
        {target === 'SELF' ? (
          <>
            <Typography variant="body2" sx={{ mb: 1 }}>
              <strong>Patient Name:</strong> {emailExists && existingPatient ? 
                `${existingPatient.first_name || existingPatient.firstName || ''} ${existingPatient.last_name || existingPatient.lastName || ''}`.trim() || 'N/A' :
                `${primaryFirstName} ${primaryLastName}`.trim() || 'N/A'}
            </Typography>
            {emailExists && existingPatient ? (
              <>
                {(existingPatient.phone_number || existingPatient.phone) && (
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    <strong>Phone:</strong> {existingPatient.phone_number || existingPatient.phone}
                  </Typography>
                )}
                {existingPatient.address && (
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    <strong>Address:</strong> {existingPatient.address}
                  </Typography>
                )}
              </>
            ) : (
              <>
                {primaryPhone && (
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    <strong>Phone:</strong> {primaryPhone}
                  </Typography>
                )}
                {primaryAddressParts.addressString && (
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    <strong>Address:</strong> {primaryAddressParts.addressString}
                  </Typography>
                )}
              </>
            )}
          </>
        ) : (
          <>
            {emailExists && existingPatient ? (
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Primary User:</strong> {`${existingPatient.first_name || existingPatient.firstName || ''} ${existingPatient.last_name || existingPatient.lastName || ''}`.trim() || 'N/A'}
              </Typography>
            ) : (
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Primary User:</strong> {`${primaryFirstName} ${primaryLastName}`.trim() || 'N/A'}
              </Typography>
            )}
            {!createNewDependent && existingDependents.length > 0 && selectedDependentId ? (
              <>
                {(() => {
                  const dep = existingDependents.find((d) => String(d.id) === String(selectedDependentId));
                  if (!dep) return null;
                  return (
                    <>
                      <Typography variant="body2" sx={{ mb: 1 }}>
                        <strong>Dependent:</strong> {`${dep.first_name || dep.firstName || ''} ${dep.last_name || dep.lastName || ''}`.trim() || 'N/A'} ({dep.relationship_to_user || dep.relationship || 'DEPENDENT'})
                      </Typography>
                      {dep.address && (
                        <Typography variant="body2" sx={{ mb: 1 }}>
                          <strong>Dependent Address:</strong> {dep.address}
                        </Typography>
                      )}
                    </>
                  );
                })()}
              </>
            ) : (
              <>
                <Typography variant="body2" sx={{ mb: 1 }}>
                  <strong>Dependent:</strong> {`${dependentFirstName || ''} ${dependentLastName || ''}`.trim() || 'N/A'} ({dependentRelationship || 'N/A'})
                </Typography>
                {(dependentAddressParts.addressString || dependentAutoAddress) && (
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    <strong>Dependent Address:</strong> {dependentAddressParts.addressString || dependentAutoAddress}
                  </Typography>
                )}
                {(!dependentFirstName || !dependentLastName || !dependentRelationship || dependentRelationship === 'N/A') && (
                  <Alert severity="warning" sx={{ mt: 1 }}>
                    Please go back and fill in the dependent's first name, last name, and relationship.
                  </Alert>
                )}
              </>
            )}
          </>
        )}
        <Typography variant="body2" sx={{ mb: 1 }}>
          <strong>Doctor:</strong> {doctors.find((d) => d.id === doctorId)?.first_name} {doctors.find((d) => d.id === doctorId)?.last_name}
        </Typography>
        <Typography variant="body2" sx={{ mb: 1 }}>
          <strong>Date:</strong> {new Date(appointmentDate).toLocaleDateString()}
        </Typography>
        {reasonForVisit && (
          <Typography variant="body2">
            <strong>Reason:</strong> {reasonForVisit}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

