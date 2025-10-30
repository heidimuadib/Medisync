import { Request, Response } from 'express';
import { pool } from '../../../config/database';
import * as adminService from '../admin/admin.service';
import bcrypt from 'bcryptjs';

export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    // --- Status filter variables ---
    const { doctorId, month, year, gender } = req.query as { doctorId?: string, month?: string, year?: string, gender?: string };
    console.log('Dashboard stats request params:', { doctorId, month, year, gender });
    
    let parsedMonth: number | null = null;
    if (month) {
      let m = parseInt(month);
      if (m >= 0 && m <= 11) m += 1; // if frontend accidentally sent 0-based, shift to 1-based
      if (m >= 1 && m <= 12) parsedMonth = m;
    }
    const parsedYear = year ? parseInt(year) : null;
    
    // Helper to build dynamic WHERE clauses for stats
    function buildWhere(base = '1=1', offset = 0) {
      let where = base;
      let params = [];
      let i = offset + 1;
      if (doctorId) {
        where += ` AND doctor_id = $${i++}`;
        params.push(doctorId);
      }
      if (parsedMonth !== null) {
        where += ` AND EXTRACT(MONTH FROM appointment_date) = $${i++}`;
        params.push(parsedMonth);
      }
      if (parsedYear !== null) {
        where += ` AND EXTRACT(YEAR FROM appointment_date) = $${i++}`;
        params.push(parsedYear);
      }
      return { where, params };
    }
    
    // Filtered appointment stat queries
    const { where: appWhere, params: appParams } = buildWhere();
    const appointments = await pool.query(`SELECT COUNT(*) as count FROM appointments WHERE ${appWhere}`, appParams);
    const pendingAppointments = await pool.query(`SELECT COUNT(*) as count FROM appointments WHERE status = 'PENDING' AND ${appWhere}`, appParams);
    const completedAppointments = await pool.query(`SELECT COUNT(*) as count FROM appointments WHERE status = 'COMPLETED' AND ${appWhere}`, appParams);

    // todayAppointments: Only today, also filter doctor
    let todayWhere = 'DATE(appointment_date) = CURRENT_DATE';
    let todayParams = [];
    let ti = 1;
    if (doctorId) {
      todayWhere += ` AND doctor_id = $${ti++}`;
      todayParams.push(doctorId);
    }
    if (parsedMonth !== null) {
      todayWhere += ` AND EXTRACT(MONTH FROM appointment_date) = $${ti++}`;
      todayParams.push(parsedMonth);
    }
    if (parsedYear !== null) {
      todayWhere += ` AND EXTRACT(YEAR FROM appointment_date) = $${ti++}`;
      todayParams.push(parsedYear);
    }
    const todayAppointments = await pool.query(`SELECT COUNT(*) as count FROM appointments WHERE ${todayWhere}`, todayParams);

    // thisWeekAppointments
    let weekWhere = `appointment_date >= DATE_TRUNC('week', CURRENT_DATE) AND appointment_date < DATE_TRUNC('week', CURRENT_DATE) + INTERVAL '1 week'`;
    let weekParams = [];
    let wi = 1;
    if (doctorId) {
      weekWhere += ` AND doctor_id = $${wi++}`;
      weekParams.push(doctorId);
    }
    if (parsedMonth !== null) {
      weekWhere += ` AND EXTRACT(MONTH FROM appointment_date) = $${wi++}`;
      weekParams.push(parsedMonth);
    }
    if (parsedYear !== null) {
      weekWhere += ` AND EXTRACT(YEAR FROM appointment_date) = $${wi++}`;
      weekParams.push(parsedYear);
    }
    const thisWeekAppointments = await pool.query(`SELECT COUNT(*) as count FROM appointments WHERE ${weekWhere}`, weekParams);

    // thisMonthAppointments
    let monthWhere = `appointment_date >= DATE_TRUNC('month', CURRENT_DATE) AND appointment_date < DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month'`;
    let mi = 1;
    let monthParams = [];
    if (doctorId) {
      monthWhere += ` AND doctor_id = $${mi++}`;
      monthParams.push(doctorId);
    }
    if (parsedMonth !== null) {
      monthWhere += ` AND EXTRACT(MONTH FROM appointment_date) = $${mi++}`;
      monthParams.push(parsedMonth);
    }
    if (parsedYear !== null) {
      monthWhere += ` AND EXTRACT(YEAR FROM appointment_date) = $${mi++}`;
      monthParams.push(parsedYear);
    }
    const thisMonthAppointments = await pool.query(`SELECT COUNT(*) as count FROM appointments WHERE ${monthWhere}`, monthParams);
    
    // Base appointment status SQL with dynamic filters
    let statusSql = `SELECT status, COUNT(*) as count FROM appointments WHERE 1=1`;
    const statusParams: any[] = [];
    if (doctorId) {
      statusSql += ` AND doctor_id = $${statusParams.length+1}`;
      statusParams.push(doctorId);
    }
    if (parsedMonth) {
      statusSql += ` AND EXTRACT(MONTH FROM appointment_date) = $${statusParams.length+1}`;
      statusParams.push(parsedMonth);
    }
    if (parsedYear) {
      statusSql += ` AND EXTRACT(YEAR FROM appointment_date) = $${statusParams.length+1}`;
      statusParams.push(parsedYear);
    }
    statusSql += ` GROUP BY status`;
    
    const statusResult = await pool.query(statusSql, statusParams);
    // All possible statuses (for completeness)
    const allStatuses = ['PENDING','APPROVED','IN_PROGRESS','REJECTED','CANCELLED','RESCHEDULED','NO_SHOW','COMPLETED'];
    const statusSummary = Object.fromEntries(allStatuses.map(s => [s, 0]));
    statusResult.rows.forEach(row => {
      statusSummary[row.status] = parseInt(row.count);
    });
    
    // User counts: filter by gender only for patients; otherwise, count all active users
    let users;
    let patients;
    let doctors;
    if (gender) {
      // Total Users (filtered for patients by gender, plus ALL other users)
      users = await pool.query(`
        SELECT COUNT(*) as count FROM users u
        LEFT JOIN patients p ON u.id = p.user_id
        WHERE u.is_active = true AND (p.gender = $1 OR p.gender IS NULL)
      `, [gender]);
      // Patients (filtered by gender only)
      patients = await pool.query(`
        SELECT COUNT(*) as count FROM users u
        LEFT JOIN patients p ON u.id = p.user_id
        WHERE u.role = 'PATIENT' AND u.is_active = true AND p.gender = $1
      `, [gender]);
    } else {
      // No gender filter: count all
      users = await pool.query(`SELECT COUNT(*) as count FROM users WHERE is_active = true`);
      patients = await pool.query(`SELECT COUNT(*) as count FROM users WHERE role = 'PATIENT' AND is_active = true`);
    }
    // Doctors: DO NOT filter by gender
    doctors = await pool.query(`SELECT COUNT(*) as count FROM users WHERE role = 'DOCTOR' AND is_active = true`);
    
    // Queue statistics with filters
    let queueStatsQuery = `
      SELECT 
        COUNT(*) as total_served,
        COUNT(CASE WHEN status = 'CANCELLED' THEN 1 END) as cancelled,
        AVG(EXTRACT(EPOCH FROM (consultation_end_time - check_in_time))/60) as avg_waiting_time_minutes
      FROM queue q
      LEFT JOIN doctors d ON q.doctor_id = d.id
      WHERE 1=1
    `;
    
    let queueStatsParams: any[] = [];
    let queueParamCount = 1;

    // Apply month/year filters
    if (parsedMonth !== null) {
      queueStatsQuery += ` AND EXTRACT(MONTH FROM q.queue_date) = $${queueParamCount}`;
      queueStatsParams.push(parsedMonth);
      queueParamCount++;
    }
    if (parsedYear !== null) {
      queueStatsQuery += ` AND EXTRACT(YEAR FROM q.queue_date) = $${queueParamCount}`;
      queueStatsParams.push(parsedYear);
      queueParamCount++;
    }
    
    // Apply doctor filter
    if (doctorId) {
      queueStatsQuery += ` AND d.user_id = $${queueParamCount}`;
      queueStatsParams.push(doctorId);
      queueParamCount++;
    }
    
    queueStatsQuery += ` AND q.status = 'DONE'`;

    const queueStats = await pool.query(queueStatsQuery, queueStatsParams);

    // Peak queue day with filters
    let peakQueueQuery = `
      SELECT 
        q.queue_date,
        COUNT(*) as patient_count
      FROM queue q
      LEFT JOIN doctors d ON q.doctor_id = d.id
      WHERE 1=1
    `;
    
    let peakQueueParams: any[] = [];
    let peakParamCount = 1;

    // Apply month/year filters
    if (parsedMonth !== null) {
      peakQueueQuery += ` AND EXTRACT(MONTH FROM q.queue_date) = $${peakParamCount}`;
      peakQueueParams.push(parsedMonth);
      peakParamCount++;
    }
    if (parsedYear !== null) {
      peakQueueQuery += ` AND EXTRACT(YEAR FROM q.queue_date) = $${peakParamCount}`;
      peakQueueParams.push(parsedYear);
      peakParamCount++;
    }
    
    // Apply doctor filter
    if (doctorId) {
      peakQueueQuery += ` AND d.user_id = $${peakParamCount}`;
      peakQueueParams.push(doctorId);
      peakParamCount++;
    }
    
    peakQueueQuery += ` GROUP BY q.queue_date ORDER BY patient_count DESC LIMIT 1`;

    const peakQueueDay = await pool.query(peakQueueQuery, peakQueueParams);

    // --- New: Additional Computed Metrics ---
    // Approval Rate calculation
    const approved = statusSummary['APPROVED'] ?? 0;
    const rejected = statusSummary['REJECTED'] ?? 0;
    const pending = statusSummary['PENDING'] ?? 0;
    const approvalRate = (approved + rejected + pending) > 0
      ? ((approved/(approved+rejected+pending))*100) : null;

    // Average lead time (in days)
    let avgLeadTime = null;
    if (appointments.rows[0].count > 0) {
      const leadTimeResult = await pool.query(
        `SELECT AVG(EXTRACT(EPOCH FROM (appointment_date::timestamp - created_at))/86400) as avg_lead_time FROM appointments WHERE ${appWhere}`,
        appParams
      );
      avgLeadTime = parseFloat(leadTimeResult.rows[0].avg_lead_time) || 0;
    }

    // Trend: Appointments per day in filter month
    let trend: Array<{ date: string; count: number }> = [];
    if (parsedMonth && parsedYear) {
      const dailies = await pool.query(
        `SELECT appointment_date::date as date, COUNT(*) as count FROM appointments WHERE ${appWhere} GROUP BY appointment_date ORDER BY date`,
        appParams
      );
      trend = dailies.rows.map(row => ({ date: row.date, count: parseInt(row.count) }));
    }

    // ---
    res.json({
      totalUsers: parseInt(users.rows[0].count),
      totalDoctors: parseInt(doctors.rows[0].count),
      totalPatients: parseInt(patients.rows[0].count),
      totalAppointments: parseInt(appointments.rows[0].count),
      pendingAppointments: parseInt(pendingAppointments.rows[0].count),
      todayAppointments: parseInt(todayAppointments.rows[0].count),
      completedAppointments: parseInt(completedAppointments.rows[0].count),
      thisWeekAppointments: parseInt(thisWeekAppointments.rows[0].count),
      thisMonthAppointments: parseInt(thisMonthAppointments.rows[0].count),
      appointmentsByStatus: statusSummary,
      queueStats: {
        servedPatients: parseInt(queueStats.rows[0].total_served || 0),
        cancelled: parseInt(queueStats.rows[0].cancelled || 0),
        avgWaitingTime: Math.round(parseFloat(queueStats.rows[0].avg_waiting_time_minutes || 0)),
        peakQueueDay: peakQueueDay.rows[0] ? {
          date: peakQueueDay.rows[0].queue_date,
          count: parseInt(peakQueueDay.rows[0].patient_count)
        } : null
      },
      approvalRate,
      avgLeadTime,
      trend,
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getRecentUsers = async (req: Request, res: Response) => {
  try {
    const users = await pool.query(`
      SELECT 
        u.id, 
        u.email, 
        u.role, 
        u.is_active,
        u.created_at,
        COALESCE(
          CASE 
            WHEN u.role = 'DOCTOR' THEN d.first_name || ' ' || d.last_name
            WHEN u.role = 'PATIENT' THEN p.first_name || ' ' || p.last_name
            WHEN u.role = 'STAFF' THEN s.first_name || ' ' || s.last_name
            ELSE u.email
          END, 
          u.email
        ) as full_name
      FROM users u
      LEFT JOIN doctors d ON u.id = d.user_id
      LEFT JOIN patients p ON u.id = p.user_id
      LEFT JOIN staff s ON u.id = s.user_id
      WHERE u.is_active = true
      ORDER BY u.created_at DESC 
      LIMIT 5
    `);
    
    const formattedUsers = users.rows.map(user => ({
      id: user.id,
      email: user.email,
      first_name: user.full_name.split(' ')[0] || '',
      last_name: user.full_name.split(' ').slice(1).join(' ') || '',
      role: user.role,
      is_active: user.is_active
    }));
    
    res.json(formattedUsers);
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
        u.role, 
        u.created_at,
        u.updated_at,
        COALESCE(
          CASE 
            WHEN u.role = 'DOCTOR' THEN d.first_name || ' ' || d.last_name
            WHEN u.role = 'PATIENT' THEN p.first_name || ' ' || p.last_name
            WHEN u.role = 'STAFF' THEN s.first_name || ' ' || s.last_name
            ELSE u.email
          END, 
          u.email
        ) as full_name
      FROM users u
      LEFT JOIN doctors d ON u.id = d.user_id
      LEFT JOIN patients p ON u.id = p.user_id
      LEFT JOIN staff s ON u.id = s.user_id
    `;

    const values: any[] = [];
    let paramCount = 0;

    if (role && typeof role === 'string') {
      query += ` WHERE u.role = $${++paramCount}`;
      values.push(role.toUpperCase());
    }

    query += ` ORDER BY u.created_at DESC`;

    const result = await pool.query(query, values);
    
    // Format the response to match the expected frontend structure
    const formattedUsers = result.rows.map(user => ({
      id: user.id,
      email: user.email,
      first_name: user.full_name.split(' ')[0] || '',
      last_name: user.full_name.split(' ').slice(1).join(' ') || '',
      role: user.role,
      created_at: user.created_at,
      updated_at: user.updated_at
    }));
    
    res.json(formattedUsers);
  } catch (error) {
    console.error('Error fetching all users:', error);
    res.status(500).json({ message: 'Failed to fetch users' });
  }
};

export const createUser = async (req: Request, res: Response) => {
  try {
    const {
      email,
      password,
      first_name,
      middle_name,
      last_name,
      role,
      // common optional
      phone,
      gender,
      date_of_birth,
      address,
      // doctor-specific optional
      specialization,
      license_number,
      clinic,
      fee,
      bio,
      education,
    } = req.body;
    
    const saltRounds = 10;
    const password_hash = await bcrypt.hash(password, saltRounds);
    
    // Start a transaction
    const client = await pool.connect();
    let createdUserId: string | null = null;
    try {
      await client.query('BEGIN');
      
      // Insert user
      const userQuery = `
        INSERT INTO users (email, password_hash, role, is_active)
        VALUES ($1, $2, $3, true)
        RETURNING id, email, role, created_at, updated_at
      `;
      const userResult = await client.query(userQuery, [email, password_hash, role]);
      const user = userResult.rows[0];
      createdUserId = user.id;
      
      // Insert into role-specific table (minimal columns to avoid schema mismatches)
      if (role === 'DOCTOR') {
        // Insert minimal required columns to satisfy NOT NULL constraints (e.g., specialization)
        await client.query(
          `INSERT INTO doctors (user_id, first_name, last_name, specialization, license_number, clinic)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            user.id,
            first_name,
            last_name,
            specialization ?? '',
            license_number ?? '',
            clinic ?? ''
          ]
        );
      } else if (role === 'PATIENT') {
        await client.query(
          'INSERT INTO patients (user_id, first_name, last_name) VALUES ($1, $2, $3)',
          [user.id, first_name, last_name]
        );
      } else if (role === 'STAFF') {
        await client.query(
          'INSERT INTO staff (user_id, first_name, last_name) VALUES ($1, $2, $3)',
          [user.id, first_name, last_name]
        );
      }
      
      await client.query('COMMIT');
      
      // Return formatted user data
      const formattedUser = {
        id: user.id,
        email: user.email,
        first_name: first_name,
        last_name: last_name,
        role: user.role,
        created_at: user.created_at,
        updated_at: user.updated_at
      };
      
      res.status(201).json(formattedUser);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    // Best-effort optional enrichment updates (outside main transaction). If columns don't exist, ignore.
    try {
      if (!createdUserId) {
        return;
      }
      if (role === 'DOCTOR') {
        const sets: string[] = [];
        const values: any[] = [];
        let i = 1;
        const add = (col: string, val: any) => {
          if (val !== undefined && val !== '') { sets.push(`${col} = $${i++}`); values.push(val); }
        };
        add('middle_name', middle_name ?? null);
        add('phone_number', phone ?? null);
        add('gender', gender ?? null);
        add('date_of_birth', date_of_birth ?? null);
        add('address', address ?? null);
        add('specialization', specialization ?? null);
        add('license_number', license_number ?? null);
        add('clinic', clinic ?? null);
        add('consultation_fee', fee ?? null);
        add('bio', bio ?? null);
        add('education', education ?? null);
        if (sets.length) {
          const sql = `UPDATE doctors SET ${sets.join(', ')} WHERE user_id = $${values.length + 1}`;
          await pool.query(sql, [...values, createdUserId]);
        }
      } else if (role === 'PATIENT') {
        const sets: string[] = [];
        const values: any[] = [];
        let i = 1;
        const add = (col: string, val: any) => {
          if (val !== undefined && val !== '') { sets.push(`${col} = $${i++}`); values.push(val); }
        };
        add('middle_name', middle_name ?? null);
        add('phone_number', phone ?? null);
        add('gender', gender ?? null);
        add('date_of_birth', date_of_birth ?? null);
        add('address', address ?? null);
        if (sets.length) {
          const sql = `UPDATE patients SET ${sets.join(', ')} WHERE user_id = $${values.length + 1}`;
          await pool.query(sql, [...values, createdUserId]);
        }
      } else if (role === 'STAFF') {
        const sets: string[] = [];
        const values: any[] = [];
        let i = 1;
        const add = (col: string, val: any) => {
          if (val !== undefined && val !== '') { sets.push(`${col} = $${i++}`); values.push(val); }
        };
        add('middle_name', middle_name ?? null);
        add('phone_number', phone ?? null);
        add('gender', gender ?? null);
        add('date_of_birth', date_of_birth ?? null);
        add('address', address ?? null);
        if (sets.length) {
          const sql = `UPDATE staff SET ${sets.join(', ')} WHERE user_id = $${values.length + 1}`;
          await pool.query(sql, [...values, createdUserId]);
        }
      }
    } catch (enrichErr) {
      console.warn('Optional profile enrichment failed (non-fatal):', enrichErr);
    }
  } catch (error) {
    const err: any = error;
    if (err && err.code === '23505') {
      // Unique violation (likely email)
      console.error('Error creating user - duplicate key:', err.detail || err.message);
      return res.status(409).json({ message: 'Email already exists' });
    }
    console.error('Error creating user:', err && err.message ? err.message : err);
    res.status(500).json({ message: 'Failed to create user' });
  }
};

export const updateUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { email, first_name, last_name, role } = req.body;
    
    // Start a transaction
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      
      // Update user table
      const userQuery = `
        UPDATE users 
        SET email = $1, role = $2, updated_at = NOW()
        WHERE id = $3
        RETURNING id, email, role, created_at, updated_at
      `;
      const userResult = await client.query(userQuery, [email, role, id]);
      
      if (userResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ message: 'User not found' });
      }
      
      const user = userResult.rows[0];
      
      // Update role-specific table
      if (role === 'DOCTOR') {
        await client.query(
          'UPDATE doctors SET first_name = $1, last_name = $2 WHERE user_id = $3',
          [first_name, last_name, id]
        );
      } else if (role === 'PATIENT') {
        // For patients, only update if the fields are currently NULL (preserve existing data)
        await client.query(
          'UPDATE patients SET first_name = COALESCE(first_name, $1), last_name = COALESCE(last_name, $2) WHERE user_id = $3',
          [first_name, last_name, id]
        );
      } else if (role === 'STAFF') {
        await client.query(
          'UPDATE staff SET first_name = $1, last_name = $2 WHERE user_id = $3',
          [first_name, last_name, id]
        );
      }
      
      await client.query('COMMIT');
      
      // Return formatted user data
      const formattedUser = {
        id: user.id,
        email: user.email,
        first_name: first_name,
        last_name: last_name,
        role: user.role,
        created_at: user.created_at,
        updated_at: user.updated_at
      };
      
      res.json(formattedUser);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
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
        u.role, 
        u.created_at,
        u.updated_at,
        COALESCE(
          CASE 
            WHEN u.role = 'DOCTOR' THEN d.first_name || ' ' || d.last_name
            WHEN u.role = 'PATIENT' THEN p.first_name || ' ' || p.last_name
            WHEN u.role = 'STAFF' THEN s.first_name || ' ' || s.last_name
            ELSE u.email
          END, 
          u.email
        ) as full_name
      FROM users u
      LEFT JOIN doctors d ON u.id = d.user_id
      LEFT JOIN patients p ON u.id = p.user_id
      LEFT JOIN staff s ON u.id = s.user_id
      WHERE u.id = $1
    `;
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    const user = result.rows[0];
    
    // Format the response to match the expected frontend structure
    const formattedUser = {
      id: user.id,
      email: user.email,
      first_name: user.full_name.split(' ')[0] || '',
      last_name: user.full_name.split(' ').slice(1).join(' ') || '',
      role: user.role,
      created_at: user.created_at,
      updated_at: user.updated_at
    };
    
    res.json(formattedUser);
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


