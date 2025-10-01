import { Router } from 'express';
import { 
  getAllAppointments,
  getAllQueueData,
  updateAppointmentStatus,
  updateQueueStatus
} from '../modules/staff/staff.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

// Staff routes - staff can see all appointments and queues
router.get('/appointments', protect, getAllAppointments);
router.get('/queue', protect, getAllQueueData);
router.patch('/appointments/:id', protect, updateAppointmentStatus);
router.patch('/queue/:id', protect, updateQueueStatus);

export default router;
