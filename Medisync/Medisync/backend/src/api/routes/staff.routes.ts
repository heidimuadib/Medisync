import { Router } from 'express';
import { 
  getAllAppointments,
  getAllPatientsForStaff,
  getAllQueueData,
  updateAppointmentStatus,
  rescheduleAppointmentByStaff,
  createAppointmentByStaff,
  addPatientToQueue,
  markPatientAsArrived,
  callPatient,
  recallPatient,
  markPatientAsNoShow,
  skipPatient,
  startConsultation,
  rejoinQueue,
  createPatientVitalsByStaff,
  getLatestPatientVitalsForStaff,
  getPatientVitalsHistoryForStaff
} from '../modules/staff/staff.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

// Staff routes - staff can see patient lists, appointments, and queues
router.get('/patients', protect, getAllPatientsForStaff);
router.get('/appointments', protect, getAllAppointments);
router.get('/queue', protect, getAllQueueData);
router.post('/appointments', protect, createAppointmentByStaff);
router.post('/queue/add-patient', protect, addPatientToQueue);

// Queue management actions
router.post('/queue/:queueEntryId/mark-arrived', protect, markPatientAsArrived);
router.post('/queue/:queueEntryId/call', protect, callPatient);
router.post('/queue/:queueEntryId/recall', protect, recallPatient);
router.post('/queue/:queueEntryId/mark-no-show', protect, markPatientAsNoShow);
router.post('/queue/:queueEntryId/skip', protect, skipPatient);
router.post('/queue/:queueEntryId/start-consultation', protect, startConsultation);
router.post('/queue/:queueEntryId/rejoin', protect, rejoinQueue);
router.patch('/appointments/:id', protect, updateAppointmentStatus);
router.patch('/appointments/:id/reschedule', protect, rescheduleAppointmentByStaff);

// Patient vitals (staff)
router.post('/patients/:patientId/vitals', protect, createPatientVitalsByStaff);
router.get('/patients/:patientId/vitals/latest', protect, getLatestPatientVitalsForStaff);
router.get('/patients/:patientId/vitals', protect, getPatientVitalsHistoryForStaff);

export default router;
