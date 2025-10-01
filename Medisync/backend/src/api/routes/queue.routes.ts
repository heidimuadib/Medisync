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
  debugQueueStatus,
  testQueueSystem,
  testDoctorInfo,
  testQueueStatusUpdate,
  testGlobalQueueUpdate,
  markCurrentPatientAsFinished,
  getPatientWalkInHistory,
  callNextPatientWithConfirm,
  patientConfirmAttendance
} from '../modules/queue/queue.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

// Test endpoints (no authentication required for debugging)
router.get('/test', testQueueSystem);
router.get('/test-doctor-info', testDoctorInfo);
router.post('/test-queue-status-update', testQueueStatusUpdate);
router.post('/test-global-update', testGlobalQueueUpdate);

// Doctor queue management routes
router.get('/doctor/:doctorId', protect, getDoctorQueue);
router.get('/doctor/:doctorId/walk-in', protect, getWalkInQueue);
router.get('/doctor/:doctorId/scheduled', protect, getScheduledQueue);
router.post('/doctor/:doctorId/next', protect, advanceQueue);
router.post('/doctor/:doctorId/call-with-confirm', protect, callNextPatientWithConfirm);
router.post('/doctor/:doctorId/finish', protect, markCurrentPatientAsFinished);
router.get('/doctor/:doctorId/stats', protect, getQueueStats);
router.get('/doctor/:doctorId/debug', protect, debugQueueStatus);

// Patient queue operations
router.post('/patient/walk-in', protect, addPatientToWalkInQueue);
router.post('/patient/leave', protect, removePatientFromQueue);
router.post('/patient/confirm', protect, patientConfirmAttendance);
router.get('/patient/status', protect, getPatientQueueStatus);
router.get('/patient/walk-in-history', protect, getPatientWalkInHistory);

export default router;