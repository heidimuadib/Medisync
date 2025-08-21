import { Router } from 'express';
import { protect } from '../middleware/auth.middleware';
import { 
  getDoctors, 
  getDoctorsWithConversations, 
  getPatientsWithConversations,
  getUserById 
} from '../controllers/users.controller';

const router = Router();

// Get all doctors
router.get('/doctors', protect, getDoctors);

// Get doctors with conversations for a specific user
router.get('/doctors/conversations', protect, getDoctorsWithConversations);

// Get patients with conversations for a specific user (doctor)
router.get('/patients/conversations', protect, getPatientsWithConversations);

// Get user by ID
router.get('/:id', protect, getUserById);

export default router;
