import { Router } from 'express';
import { 
  getDoctorQueue, 
  advanceQueue, 
  getWalkInQueue, 
  getScheduledQueue,
  addPatientToWalkInQueue,
  removePatientFromQueue,
  getPatientQueueStatus,
  getQueueStats,
  testQueueSystem,
  testDoctorInfo,
  markCurrentPatientAsFinished,
  getPatientWalkInHistory,
  callNextPatientWithConfirm,
  patientConfirmAttendance
} from '../controllers/queue.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

// Test endpoints (no authentication required for debugging)
router.get('/test', testQueueSystem);
router.get('/test-doctor-info', testDoctorInfo);

// Doctor queue management routes
router.get('/doctor/:doctorId', protect, getDoctorQueue);
router.get('/doctor/:doctorId/walk-in', protect, getWalkInQueue);
router.get('/doctor/:doctorId/scheduled', protect, getScheduledQueue);
router.post('/doctor/:doctorId/next', protect, advanceQueue);
router.post('/doctor/:doctorId/call-with-confirm', protect, callNextPatientWithConfirm);
router.post('/doctor/:doctorId/finish', protect, markCurrentPatientAsFinished);
router.get('/doctor/:doctorId/stats', protect, getQueueStats);

// Patient queue operations
router.post('/patient/walk-in', protect, addPatientToWalkInQueue);
router.post('/patient/leave', protect, removePatientFromQueue);
router.post('/patient/confirm', protect, patientConfirmAttendance);
router.get('/patient/status', protect, getPatientQueueStatus);
router.get('/patient/walk-in-history', protect, getPatientWalkInHistory);

export default router;