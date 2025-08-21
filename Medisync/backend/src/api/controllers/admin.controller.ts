import { Request, Response } from 'express';
import { pool } from '../../config/database';

export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const users = await pool.query('SELECT COUNT(*) as count FROM users');
    const doctors = await pool.query("SELECT COUNT(*) as count FROM users WHERE role = 'DOCTOR'");
    const patients = await pool.query("SELECT COUNT(*) as count FROM users WHERE role = 'PATIENT'");
    const appointments = await pool.query('SELECT COUNT(*) as count FROM appointments');
    const pendingAppointments = await pool.query("SELECT COUNT(*) as count FROM appointments WHERE status = 'SCHEDULED'");
    const todayAppointments = await pool.query("SELECT COUNT(*) as count FROM appointments WHERE DATE(appointment_date) = CURRENT_DATE");

    res.json({
      totalUsers: users.rows[0].count,
      totalDoctors: doctors.rows[0].count,
      totalPatients: patients.rows[0].count,
      totalAppointments: appointments.rows[0].count,
      pendingAppointments: pendingAppointments.rows[0].count,
      todayAppointments: todayAppointments.rows[0].count,
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getRecentUsers = async (req: Request, res: Response) => {
  try {
    const users = await pool.query('SELECT id, email, first_name, last_name, role, is_active FROM users ORDER BY created_at DESC LIMIT 5');
    res.json(users.rows);
  } catch (error) {
    console.error('Error fetching recent users:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
