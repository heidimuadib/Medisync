import { pool } from '../../../config/database.js';

export const getDashboardStats = async () => {
  const patients = await pool.query('SELECT COUNT(*) FROM patients');
  const doctors = await pool.query('SELECT COUNT(*) FROM doctors');
  const appointmentsToday = await pool.query('SELECT COUNT(*) FROM appointments WHERE appointment_date = CURRENT_DATE');

  return {
    totalPatients: parseInt(patients.rows[0].count, 10),
    totalDoctors: parseInt(doctors.rows[0].count, 10),
    appointmentsToday: parseInt(appointmentsToday.rows[0].count, 10),
  };
};


