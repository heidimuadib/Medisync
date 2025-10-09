import { Router } from 'express';
import { 
  getAllAppointments,
  getAllQueueData,
  updateAppointmentStatus,
  updateQueueStatus,
  addPatientToQueue,
  callPatient,
  recallPatient,
  markAsDone,
  markAsNoShow,
  markAsArrived
} from '../modules/staff/staff.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

// Staff routes - staff can see all appointments and queues
router.get('/appointments', protect, getAllAppointments);
router.get('/queue', protect, getAllQueueData);
router.post('/queue/add-patient', protect, addPatientToQueue);

// Queue management actions
router.post('/queue/:queueEntryId/call', protect, callPatient);
router.post('/queue/:queueEntryId/recall', protect, recallPatient);
router.post('/queue/:queueEntryId/mark-arrived', protect, markAsArrived);
router.post('/queue/:queueEntryId/mark-done', protect, markAsDone);
router.post('/queue/:queueEntryId/mark-no-show', protect, markAsNoShow);

router.patch('/appointments/:id', protect, updateAppointmentStatus);
router.patch('/queue/:id', protect, updateQueueStatus);

export default router;
