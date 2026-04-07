import { Router } from 'express';
import { getDashboardStats, getRecentUsers, getAllUsers, createUser, updateUser, deleteUser, getUserById, getDoctorAvailability, toggleDoctorAvailability, batchUpdateDoctorAvailability, getAllPatients, getAdminPatientMedicalRecords, getAllMedicalRecords, getMedicalCaseHistory, createAdminPatientMedicalRecord, updateAdminPatientMedicalRecord, deleteAdminPatientMedicalRecord, setUserActiveStatus, getReportData, updateWalkinPatient } from '../modules/admin/admin.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/dashboard/stats', protect, getDashboardStats);
router.get('/dashboard/recent-users', protect, getRecentUsers);

// User management routes
router.get('/users', protect, getAllUsers);
router.get('/users/:id', protect, getUserById);
router.post('/users', protect, createUser);
router.put('/users/:id', protect, updateUser);
router.delete('/users/:id', protect, deleteUser);
router.patch('/users/:id/active', protect, setUserActiveStatus);

// Patient management routes
router.get('/patients', protect, getAllPatients);
router.put('/patients/walkin/:id', protect, updateWalkinPatient);

// Medical records routes
router.get('/medical-records', protect, getAllMedicalRecords);
router.get('/medical-cases/:case_id/history', protect, getMedicalCaseHistory);
router.get('/medical-records/patients/:patientId/records', protect, getAdminPatientMedicalRecords);
router.post('/medical-records/patients/:patientId/records', protect, createAdminPatientMedicalRecord);
router.put('/medical-records/patients/:patientId/records/:recordId', protect, updateAdminPatientMedicalRecord);
router.delete('/medical-records/patients/:patientId/records/:recordId', protect, deleteAdminPatientMedicalRecord);

// Doctor availability management routes
router.get('/doctor-availability/:doctorId', protect, getDoctorAvailability);
router.post('/doctor-availability/:doctorId/toggle', protect, toggleDoctorAvailability);
router.post('/doctor-availability/:doctorId/batch', protect, batchUpdateDoctorAvailability);
router.get('/icd/search', protect, (req, res, next) => {
  // Use the controller from doctor module
  import('../modules/doctor/doctor.controller.js').then(m => m.searchICDCodes(req, res)).catch(next);
});

// Reports
router.get('/reports/data', protect, getReportData);

export default router;
