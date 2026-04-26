import { Router } from 'express';
import {
  getDoctorAppointments,
  getDoctorQueue,
  updateAppointmentStatus,
  getAppointmentsWithFilters,
  getAppointmentStats,
  getTodaysAppointments,
  getUpcomingAppointments,
  addAppointmentNotes,
  startConsultation,
  endConsultation,
  markNoShow,
  cancelAppointment,
  searchAppointments,
  getDoctorAvailability,
  toggleDoctorAvailability,
  getPatientMedicalRecords,
  addPatientMedicalRecord,
  updatePatientMedicalRecord,
  getAllPatients,
  getPatientById,
  getPatientAppointments,
  startServingPatient,
  markPatientAsDone,
  searchICDCodes
} from '../modules/doctor/doctor.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { medicalRecordUpload } from '../middleware/upload.middleware.js';
import { getPatientVitalsHistoryForStaff } from '../modules/staff/staff.controller.js';

const router = Router();

// Appointment routes
router.get('/appointments', protect, getAppointmentsWithFilters);
router.get('/appointments/stats', protect, getAppointmentStats);
router.get('/appointments/today', protect, getTodaysAppointments);
router.get('/appointments/upcoming', protect, getUpcomingAppointments);
router.get('/appointments/search', protect, searchAppointments);
router.patch('/appointments/:id/status', protect, updateAppointmentStatus);
router.patch('/appointments/:id/notes', protect, addAppointmentNotes);
router.post('/appointments/:id/start-consultation', protect, startConsultation);
router.post('/appointments/:id/end-consultation', protect, endConsultation);
router.post('/appointments/:id/no-show', protect, markNoShow);
router.post('/appointments/:id/cancel', protect, cancelAppointment);

// Queue routes
router.get('/queue', protect, getDoctorQueue);
router.post('/queue/:queueEntryId/start-serving', protect, startServingPatient);
router.post('/queue/:queueEntryId/mark-done', protect, markPatientAsDone);

// Availability routes
router.get('/availability', protect, getDoctorAvailability);
router.post('/availability/toggle', protect, toggleDoctorAvailability);

// Patient management routes (doctor access)
router.get('/patients', protect, getAllPatients);
router.get('/patients/:patientId', protect, getPatientById);
router.get('/patients/:patientId/medical-records', protect, getPatientMedicalRecords);
router.get('/patients/:patientId/appointments', protect, getPatientAppointments);
router.post('/patients/:patientId/medical-records', protect, medicalRecordUpload.array('attachments', 10), addPatientMedicalRecord);
router.put('/patients/:patientId/medical-records/:recordId', protect, medicalRecordUpload.array('attachments', 10), updatePatientMedicalRecord);
router.get('/patients/:patientId/vitals', protect, getPatientVitalsHistoryForStaff);

// ICD Search
router.get('/icd/search', protect, searchICDCodes);
router.get('/appointments/legacy', protect, getDoctorAppointments);

export default router;
