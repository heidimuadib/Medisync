import { Request, Response } from 'express';
import { pool } from '../../config/database';
import * as adminService from '../services/admin.service';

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

export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const { role } = req.query as { role?: string };
    let query = `
      SELECT 
        u.id, 
        u.email, 
        u.first_name, 
        u.last_name, 
        u.role, 
        u.created_at,
        u.updated_at
      FROM users u
    `;

    const values: any[] = [];

    if (role && typeof role === 'string') {
      query += ` WHERE u.role = $1`;
      values.push(role.toUpperCase());
    }

    query += ` ORDER BY u.created_at DESC`;

    const result = await pool.query(query, values);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching all users:', error);
    res.status(500).json({ message: 'Failed to fetch users' });
  }
};

export const createUser = async (req: Request, res: Response) => {
  try {
    const { email, password, first_name, last_name, role } = req.body;
    
    // Hash password
    const bcrypt = require('bcrypt');
    const saltRounds = 10;
    const password_hash = await bcrypt.hash(password, saltRounds);
    
    // Create user
    const userQuery = `
      INSERT INTO users (email, password_hash, first_name, last_name, role, is_active)
      VALUES ($1, $2, $3, $4, $5, true)
      RETURNING id, email, first_name, last_name, role, created_at, updated_at
    `;
    const userResult = await pool.query(userQuery, [email, password_hash, first_name, last_name, role]);
    const user = userResult.rows[0];
    
    res.status(201).json(user);
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ message: 'Failed to create user' });
  }
};

export const updateUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { email, first_name, last_name, role } = req.body;
    
    const query = `
      UPDATE users 
      SET email = $1, first_name = $2, last_name = $3, role = $4, updated_at = NOW()
      WHERE id = $5
      RETURNING id, email, first_name, last_name, role, created_at, updated_at
    `;
    const result = await pool.query(query, [email, first_name, last_name, role, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ message: 'Failed to update user' });
  }
};

export const getUserById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const query = `
      SELECT 
        u.id, 
        u.email, 
        u.first_name, 
        u.last_name, 
        u.role, 
        u.created_at,
        u.updated_at
      FROM users u
      WHERE u.id = $1
    `;
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ message: 'Failed to fetch user' });
  }
};

export const deleteUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const query = 'DELETE FROM users WHERE id = $1';
    const result = await pool.query(query, [id]);
    
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ message: 'Failed to delete user' });
  }
};

// Get doctor availability for a given month (admin version)
export const getDoctorAvailability = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const { month } = req.query as { month?: string };
    
    if (!month) {
      return res.status(400).json({ message: 'Month parameter is required (YYYY-MM format)' });
    }

    const availability = await adminService.getDoctorAvailability(doctorId, month);
    res.status(200).json({ availability });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch doctor availability', error: error.message });
  }
};

// Toggle doctor availability for a specific date (admin version)
export const toggleDoctorAvailability = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const { date } = req.body as { date?: string };
    
    if (!date) {
      return res.status(400).json({ message: 'Date is required (YYYY-MM-DD format)' });
    }

    const result = await adminService.toggleDoctorAvailability(doctorId, date);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to toggle doctor availability', error: error.message });
  }
};

// Batch update doctor availability (admin version)
export const batchUpdateDoctorAvailability = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const { changes } = req.body as { changes: { date: string, isAvailable: boolean | null, startTime?: string, endTime?: string, reason?: string }[] };
    console.log('[BATCH] doctorId:', doctorId, 'changes:', changes);
    if (!Array.isArray(changes)) {
      return res.status(400).json({ message: 'Changes array is required' });
    }
    const results = await adminService.batchUpdateDoctorAvailability(doctorId, changes);
    console.log('[BATCH] results:', results);
    res.status(200).json({ results });
  } catch (error: any) {
    console.error('[BATCH] error:', error);
    res.status(500).json({ message: 'Failed to batch update doctor availability', error: error.message });
  }
};
