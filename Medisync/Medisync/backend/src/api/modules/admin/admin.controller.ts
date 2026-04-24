import { Request, Response } from 'express';
import { pool } from '../../../config/database.js';
import * as adminService from '../admin/admin.service.js';
import bcrypt from 'bcryptjs';
import path from 'path';

export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    // --- Status filter variables ---
    const { doctorId, month, year, gender } = req.query as { doctorId?: string, month?: string, year?: string, gender?: string };
    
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
    let registeredPatients;
    let doctors;
    if (gender) {
      // Total Users (filtered for patients by gender, plus ALL other users)
      users = await pool.query(`
        SELECT COUNT(*) as count FROM users u
        LEFT JOIN patients p ON u.id = p.user_id
        WHERE u.is_active = true AND (p.gender = $1 OR p.gender IS NULL)
      `, [gender]);
      // Registered Patients (filtered by gender only)
      registeredPatients = await pool.query(`
        SELECT COUNT(*) as count FROM users u
        LEFT JOIN patients p ON u.id = p.user_id
        WHERE u.role = 'PATIENT' AND u.is_active = true AND p.gender = $1
      `, [gender]);
    } else {
      // No gender filter: count all
      users = await pool.query(`SELECT COUNT(*) as count FROM users WHERE is_active = true`);
      registeredPatients = await pool.query(`SELECT COUNT(*) as count FROM users WHERE role = 'PATIENT' AND is_active = true`);
    }
    // Doctors: DO NOT filter by gender
    doctors = await pool.query(`SELECT COUNT(*) as count FROM users WHERE role = 'DOCTOR' AND is_active = true`);

    const staff = await pool.query(`SELECT COUNT(*) as count FROM users WHERE role = 'STAFF' AND is_active = true`);
    
    // Medical Records and Vitals
    const totalMedicalRecords = await pool.query(`SELECT COUNT(*) as count FROM medical_records`);
    const todayMedicalRecords = await pool.query(`SELECT COUNT(*) as count FROM medical_records WHERE DATE(created_at) = CURRENT_DATE`);
    const todayVitals = await pool.query(`SELECT COUNT(*) as count FROM patient_vitals WHERE DATE(created_at) = CURRENT_DATE`);

    // Total Patients (including dependents/walk-ins - absolute count of patients table)
    const totalPatients = await pool.query(`SELECT COUNT(*) as count FROM patients`);
    
    // Patients with Records (distinct patient_id in medical_records)
    const patientsWithRecords = await pool.query(`SELECT COUNT(DISTINCT patient_id) as count FROM medical_records`);

    // Range-based User counts
    const todayUsers = await pool.query(`SELECT COUNT(*) as count FROM users WHERE is_active = true AND DATE(created_at) = CURRENT_DATE`);
    const thisWeekUsers = await pool.query(`SELECT COUNT(*) as count FROM users WHERE is_active = true AND created_at >= DATE_TRUNC('week', CURRENT_DATE)`);
    const thisMonthUsers = await pool.query(`SELECT COUNT(*) as count FROM users WHERE is_active = true AND created_at >= DATE_TRUNC('month', CURRENT_DATE)`);

    const todayPatients = await pool.query(`SELECT COUNT(*) as count FROM users WHERE role = 'PATIENT' AND is_active = true AND DATE(created_at) = CURRENT_DATE`);
    const thisWeekPatients = await pool.query(`SELECT COUNT(*) as count FROM users WHERE role = 'PATIENT' AND is_active = true AND created_at >= DATE_TRUNC('week', CURRENT_DATE)`);
    const thisMonthPatients = await pool.query(`SELECT COUNT(*) as count FROM users WHERE role = 'PATIENT' AND is_active = true AND created_at >= DATE_TRUNC('month', CURRENT_DATE)`);
    
    // Queue statistics with filters
    // Get all queue entries for the month (for joined count)
    let queueStatsQuery = `
      SELECT 
        COUNT(*) as total_joined,
        COUNT(CASE WHEN q.status = 'DONE' THEN 1 END) as total_served,
        COUNT(CASE WHEN q.status IN ('CANCELLED', 'SKIPPED') THEN 1 END) as no_shows,
        AVG(CASE WHEN q.status = 'DONE' AND q.consultation_end_time IS NOT NULL AND q.check_in_time IS NOT NULL 
            THEN EXTRACT(EPOCH FROM (q.consultation_end_time - q.check_in_time))/60 
            ELSE NULL END) as avg_waiting_time_minutes
      FROM queue q
      WHERE 1=1
    `;
    
    let queueStatsParams: any[] = [];
    let queueParamCount = 1;

    // Apply doctor filter first (if provided)
    // doctorId is doctors.id, which matches queue.doctor_id
    if (doctorId) {
      queueStatsQuery += ` AND q.doctor_id = $${queueParamCount}`;
      queueStatsParams.push(doctorId);
      queueParamCount++;
    }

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

    const queueStats = await pool.query(queueStatsQuery, queueStatsParams);

    // Peak queue day with filters (day with most joined patients)
    let peakQueueQuery = `
      SELECT 
        q.queue_date,
        COUNT(*) as patient_count
      FROM queue q
      WHERE 1=1
    `;
    
    let peakQueueParams: any[] = [];
    let peakParamCount = 1;

    // Apply doctor filter first (if provided)
    if (doctorId) {
      peakQueueQuery += ` AND q.doctor_id = $${peakParamCount}`;
      peakQueueParams.push(doctorId);
      peakParamCount++;
    }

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

    // Trend: Appointments per day in filter month with status breakdown
    let trend: Array<{ date: string; count: number; completed: number; cancelled: number }> = [];
    if (parsedMonth && parsedYear) {
      const dailies = await pool.query(
        `SELECT 
          appointment_date::date as date, 
          COUNT(*) as count,
          COUNT(CASE WHEN status = 'COMPLETED' THEN 1 END) as completed,
          COUNT(CASE WHEN status = 'CANCELLED' THEN 1 END) as cancelled
        FROM appointments 
        WHERE ${appWhere} 
        GROUP BY appointment_date 
        ORDER BY date`,
        appParams
      );
      trend = dailies.rows.map(row => ({ 
        date: row.date, 
        count: parseInt(row.count),
        completed: parseInt(row.completed || 0),
        cancelled: parseInt(row.cancelled || 0)
      }));
    }

    // Queue Trend: Always show last 30 days (past 30 days from today, includes October if we're in November)
    let queueTrend: Array<{ date: string; joined: number; served: number }> = [];
    
    // Always use last 30 days for queue trend, regardless of month/year filter
    let queueTrendQuery = `
      WITH date_series AS (
        SELECT generate_series(
          CURRENT_DATE - INTERVAL '29 days',
          CURRENT_DATE,
          '1 day'::interval
        ) as date
      )
      SELECT 
        ds.date::date as date,
        COALESCE(COUNT(q.id), 0) as joined,
        COALESCE(COUNT(CASE WHEN q.status = 'DONE' THEN 1 END), 0) as served
      FROM date_series ds
      LEFT JOIN queue q ON ds.date = q.queue_date
    `;
    
    let queueTrendParams: any[] = [];
    let queueTrendParamCount = 1;
    
    // Apply doctor filter in JOIN condition if provided
    if (doctorId) {
      queueTrendQuery += ` AND (q.doctor_id = $${queueTrendParamCount} OR q.doctor_id IS NULL)`;
      queueTrendParams.push(doctorId);
      queueTrendParamCount++;
    }
    
    queueTrendQuery += ` GROUP BY ds.date ORDER BY ds.date`;

    const queueTrendResult = await pool.query(queueTrendQuery, queueTrendParams);
    queueTrend = queueTrendResult.rows.map(row => ({
      date: row.date,
      joined: parseInt(row.joined || 0),
      served: parseInt(row.served || 0)
    }));

    // ---
    res.json({
      totalUsers: parseInt(users.rows[0].count),
      totalDoctors: parseInt(doctors.rows[0].count),
      totalRegisteredPatients: parseInt(registeredPatients.rows[0].count),
      totalPatients: parseInt(totalPatients.rows[0].count || '0'),
      patientsWithRecords: parseInt(patientsWithRecords.rows[0].count || '0'),
      totalStaff: parseInt(staff.rows[0].count),
      totalMedicalRecords: parseInt(totalMedicalRecords.rows[0].count),
      todayMedicalRecords: parseInt(todayMedicalRecords.rows[0].count),
      todayVitals: parseInt(todayVitals.rows[0].count),
      totalAppointments: parseInt(appointments.rows[0].count),
      pendingAppointments: parseInt(pendingAppointments.rows[0].count),
      todayAppointments: parseInt(todayAppointments.rows[0].count),
      completedAppointments: parseInt(completedAppointments.rows[0].count),
      thisWeekAppointments: parseInt(thisWeekAppointments.rows[0].count),
      thisMonthAppointments: parseInt(thisMonthAppointments.rows[0].count),
      todayUsers: parseInt(todayUsers.rows[0].count),
      thisWeekUsers: parseInt(thisWeekUsers.rows[0].count),
      thisMonthUsers: parseInt(thisMonthUsers.rows[0].count),
      todayPatients: parseInt(todayPatients.rows[0].count),
      thisWeekPatients: parseInt(thisWeekPatients.rows[0].count),
      thisMonthPatients: parseInt(thisMonthPatients.rows[0].count),
      appointmentsByStatus: statusSummary,
      queueStats: {
        joinedQueue: parseInt(queueStats.rows[0].total_joined || 0),
        servedPatients: parseInt(queueStats.rows[0].total_served || 0),
        noShows: parseInt(queueStats.rows[0].no_shows || 0),
        avgWaitingTime: Math.round(parseFloat(queueStats.rows[0].avg_waiting_time_minutes || 0)),
        peakQueueDay: peakQueueDay.rows[0] ? {
          date: peakQueueDay.rows[0].queue_date,
          count: parseInt(peakQueueDay.rows[0].patient_count)
        } : null
      },
      approvalRate,
      avgLeadTime,
      trend,
      queueTrend,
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
            WHEN u.role IN ('STAFF', 'POS_ADMIN', 'INVENTORY_ADMIN') THEN s.first_name || ' ' || s.last_name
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
    
    // Use subqueries to get only one record per user from each table
    let query = `
      SELECT 
        u.id, 
        u.email, 
        u.role, 
        u.created_at,
        u.updated_at,
        u.is_active,
        FALSE as is_walkin,
        NULL as patient_id,
        COALESCE(
          (SELECT d.first_name FROM doctors d WHERE d.user_id = u.id LIMIT 1),
          (SELECT p.first_name FROM patients p WHERE p.user_id = u.id AND p.relationship_to_user = 'SELF' LIMIT 1),
          (SELECT s.first_name FROM staff s WHERE s.user_id = u.id LIMIT 1),
          NULL
        ) as first_name,
        COALESCE(
          (SELECT d.middle_name FROM doctors d WHERE d.user_id = u.id LIMIT 1),
          (SELECT p.middle_name FROM patients p WHERE p.user_id = u.id AND p.relationship_to_user = 'SELF' LIMIT 1),
          (SELECT s.middle_name FROM staff s WHERE s.user_id = u.id LIMIT 1),
          NULL
        ) as middle_name,
        COALESCE(
          (SELECT d.last_name FROM doctors d WHERE d.user_id = u.id LIMIT 1),
          (SELECT p.last_name FROM patients p WHERE p.user_id = u.id AND p.relationship_to_user = 'SELF' LIMIT 1),
          (SELECT s.last_name FROM staff s WHERE s.user_id = u.id LIMIT 1),
          NULL
        ) as last_name,
        COALESCE(
          (SELECT d.phone_number FROM doctors d WHERE d.user_id = u.id LIMIT 1),
          (SELECT p.phone_number FROM patients p WHERE p.user_id = u.id AND p.relationship_to_user = 'SELF' LIMIT 1),
          (SELECT s.phone_number FROM staff s WHERE s.user_id = u.id LIMIT 1),
          NULL
        ) as phone,
        (SELECT s.assigned_doctor_id FROM staff s WHERE s.user_id = u.id LIMIT 1) as assigned_doctor_id
      FROM users u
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
    // Also remove duplicates by id as a safety measure
    const userMap = new Map();
    result.rows.forEach(user => {
      if (!userMap.has(user.id)) {
        userMap.set(user.id, {
          id: user.id,
          email: user.email,
          first_name: user.first_name || '',
          middle_name: user.middle_name || null,
          last_name: user.last_name || '',
          phone: user.phone || null,
          role: user.role,
          created_at: user.created_at,
          updated_at: user.updated_at,
          assigned_doctor_id: user.assigned_doctor_id || null,
          is_active: user.is_active !== false,
          is_walkin: false,
          patient_id: null,
        });
      }
    });
    
    // Include walk-in patients (patients with no user account) when filtering by PATIENT or all roles
    const upperRole = role ? role.toUpperCase() : null;
    if (!upperRole || upperRole === 'PATIENT') {
      const walkinQuery = `
        SELECT 
          p.id as patient_id,
          p.first_name,
          p.middle_name,
          p.last_name,
          p.phone_number as phone,
          p.gender,
          p.date_of_birth,
          p.address,
          p.email,
          p.relationship_to_user,
          p.created_at,
          p.updated_at
        FROM patients p
        WHERE p.user_id IS NULL
        ORDER BY p.created_at DESC
      `;
      const walkinResult = await pool.query(walkinQuery);
      
      walkinResult.rows.forEach(patient => {
        const syntheticId = `walkin-${patient.patient_id}`;
        if (!userMap.has(syntheticId)) {
          userMap.set(syntheticId, {
            id: syntheticId,
            patient_id: patient.patient_id,
            email: patient.email || null,
            first_name: patient.first_name || '',
            middle_name: patient.middle_name || null,
            last_name: patient.last_name || '',
            phone: patient.phone || null,
            role: 'PATIENT',
            created_at: patient.created_at,
            updated_at: patient.updated_at,
            assigned_doctor_id: null,
            is_active: true,
            is_walkin: true,
            relationship_to_user: patient.relationship_to_user || null,
          });
        }
      });
    }
    
    const formattedUsers = Array.from(userMap.values());
    
    res.json(formattedUsers);
  } catch (error) {
    console.error('Error fetching all users:', error);
    res.status(500).json({ message: 'Failed to fetch users' });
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
        u.is_active,
        s.assigned_doctor_id,
        COALESCE(
          CASE 
            WHEN u.role = 'DOCTOR' THEN d.first_name || ' ' || d.last_name
            WHEN u.role = 'PATIENT' THEN p.first_name || ' ' || p.last_name
            WHEN u.role IN ('STAFF', 'POS_ADMIN', 'INVENTORY_ADMIN') THEN s.first_name || ' ' || s.last_name
            ELSE u.email
          END, 
          u.email
        ) as full_name,
        d.first_name as doctor_first, d.middle_name as doctor_mid, d.last_name as doctor_last, d.phone_number as doctor_phone, d.specialization as doctor_specialization, d.license_number as doctor_license, d.ptr, d.gender as doctor_gender, d.date_of_birth as doctor_dob, d.address as doctor_address, d.clinic as doctor_clinic, d.consultation_fee as doctor_fee, d.bio as doctor_bio, d.education as doctor_edu,
        s.first_name as staff_first, s.middle_name as staff_mid, s.last_name as staff_last, s.phone_number as staff_phone, s.employee_id, s.department, s.job_title, s.hire_date, s.salary, s.gender as staff_gender, s.date_of_birth as staff_dob, s.address as staff_address,
        p.first_name as patient_first, p.middle_name as patient_mid, p.last_name as patient_last, p.phone_number as patient_phone, p.gender as patient_gender, p.date_of_birth as patient_dob, p.address as patient_address
      FROM users u
      LEFT JOIN doctors d ON u.id = d.user_id
      LEFT JOIN patients p ON u.id = p.user_id AND (p.relationship_to_user = 'SELF' OR p.relationship_to_user IS NULL)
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
      last_name: user.role === 'DOCTOR' ? (user.doctor_last || '') : (['STAFF', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(user.role)) ? (user.staff_last || '') : (user.role === 'PATIENT' ? (user.patient_last || '') : (user.full_name.split(' ').slice(1).join(' ') || '')),
      middle_name: user.role === 'DOCTOR' ? (user.doctor_mid || '') : (['STAFF', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(user.role)) ? (user.staff_mid || '') : (user.role === 'PATIENT' ? (user.patient_mid || '') : null),
      phone: user.role === 'DOCTOR' ? (user.doctor_phone || '') : (['STAFF', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(user.role)) ? (user.staff_phone || '') : (user.role === 'PATIENT' ? (user.patient_phone || '') : null),
      gender: user.role === 'DOCTOR' ? (user.doctor_gender || '') : (['STAFF', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(user.role)) ? (user.staff_gender || '') : (user.role === 'PATIENT' ? (user.patient_gender || '') : null),
      date_of_birth: user.role === 'DOCTOR' ? (user.doctor_dob || '') : (['STAFF', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(user.role)) ? (user.staff_dob || null) : (user.role === 'PATIENT' ? (user.patient_dob || null) : null),
      address: user.role === 'DOCTOR' ? (user.doctor_address || '') : (['STAFF', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(user.role)) ? (user.staff_address || null) : (user.role === 'PATIENT' ? (user.patient_address || null) : null),
      specialization: user.doctor_specialization || user.specialization || null,
      license_number: user.doctor_license || user.license_number || null,
      ptr: user.ptr || null,
      clinic: user.doctor_clinic || null,
      fee: user.doctor_fee || null,
      bio: user.doctor_bio || null,
      education: user.doctor_edu || null,
      employee_id: user.employee_id || null,
      department: user.department || null,
      job_title: user.job_title || null,
      hire_date: user.hire_date || null,
      salary: user.salary || null,
      role: user.role,
      created_at: user.created_at,
      updated_at: user.updated_at,
      assigned_doctor_id: user.assigned_doctor_id || null,
      is_active: user.is_active !== false,
    };
    
    res.json(formattedUser);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ message: 'Failed to fetch user' });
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
      phone,
      gender,
      date_of_birth,
      address,
      specialization,
      license_number,
      clinic,
      fee,
      bio,
      education,
      ptr,
      assigned_doctor_id,
    } = req.body;

    const saltRounds = 10;
    const password_hash = await bcrypt.hash(password, saltRounds);

    const client = await pool.connect();
    let createdUserId: string | null = null;
    try {
      await client.query('BEGIN');

      const userQuery = `
        INSERT INTO users (email, password_hash, role, is_active)
        VALUES ($1, $2, $3, true)
        RETURNING id, email, role, created_at, updated_at
      `;
      const userResult = await client.query(userQuery, [email, password_hash, role]);
      const user = userResult.rows[0];
      createdUserId = user.id;

      if (role === 'DOCTOR') {
        await client.query(
          `INSERT INTO doctors (user_id, first_name, last_name, specialization, license_number, clinic)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            user.id,
            first_name,
            last_name,
            specialization ?? '',
            license_number ?? '',
            clinic ?? '',
          ],
        );
      } else if (role === 'PATIENT') {
        await client.query(
          'INSERT INTO patients (user_id, first_name, last_name) VALUES ($1, $2, $3)',
          [user.id, first_name, last_name],
        );
      } else if (['STAFF', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(role)) {
        // Fallback to defaults only if blank, because the DB columns are NOT NULL
        const employeeId = (req.body as any).employee_id || `EMP-${Date.now()}`;
        const hireDate = (req.body as any).hire_date || new Date().toISOString().split('T')[0];
        
        await client.query(
          'INSERT INTO staff (user_id, first_name, last_name, employee_id, hire_date, assigned_doctor_id) VALUES ($1, $2, $3, $4, $5, $6)',
          [user.id, first_name, last_name, employeeId, hireDate, assigned_doctor_id || null],
        );
      }

      await client.query('COMMIT');

      const formattedUser = {
        id: user.id,
        email: user.email,
        first_name: first_name || user.first_name || null,
        last_name: last_name || user.last_name || null,
        role: user.role,
        created_at: user.created_at,
        updated_at: user.updated_at,
      };

      // Broadcast real-time event so clients refresh doctor lists on creation
      try {
        const { socketService } = await import('../../../services/socket.service.js');
        const io = socketService.getIO();
        if (io) {
          io.emit('user:status_changed', {
            userId: user.id,
            role: user.role,
            is_active: true,
            action: 'created',
            ts: Date.now(),
          });
        }
      } catch (socketError) {
        console.error('Socket emission failed for user creation:', socketError);
      }

      res.status(201).json(formattedUser);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    try {
      if (!createdUserId) {
        return;
      }

      if (role === 'DOCTOR') {
        const sets: string[] = [];
        const values: any[] = [];
        let i = 1;
        const add = (col: string, val: any) => {
          if (val !== undefined && val !== '') {
            sets.push(`${col} = $${i++}`);
            values.push(val);
          }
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
        add('ptr', ptr ?? null);
        if (sets.length) {
          const sql = `UPDATE doctors SET ${sets.join(', ')} WHERE user_id = $${values.length + 1}`;
          await pool.query(sql, [...values, createdUserId]);
        }
      } else if (role === 'PATIENT') {
        const sets: string[] = [];
        const values: any[] = [];
        let i = 1;
        const add = (col: string, val: any) => {
          if (val !== undefined && val !== '') {
            sets.push(`${col} = $${i++}`);
            values.push(val);
          }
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
      } else if (['STAFF', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(role)) {
        const sets: string[] = [];
        const values: any[] = [];
        let i = 1;
        const add = (col: string, val: any) => {
          if (val !== undefined && val !== '') {
            sets.push(`${col} = $${i++}`);
            values.push(val);
          }
        };
        add('middle_name', middle_name ?? null);
        add('phone_number', phone ?? null);
        add('department', (req.body as any).department ?? null);
        add('job_title', (req.body as any).job_title ?? null);
        add('salary', (req.body as any).salary ?? null);
        add('assigned_doctor_id', assigned_doctor_id ?? null);
        if ((req.body as any).employee_id) {
          add('employee_id', (req.body as any).employee_id);
        }
        if ((req.body as any).hire_date) {
          add('hire_date', (req.body as any).hire_date);
        }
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
    const { 
      email, 
      first_name, 
      last_name, 
      middle_name,
      phone,
      gender,
      date_of_birth,
      address,
      role, 
      specialization,
      license_number,
      clinic,
      fee,
      bio,
      education,
      employee_id,
      department,
      job_title,
      hire_date,
      salary,
      ptr,
      assigned_doctor_id 
    } = req.body;

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Update core user table (only fields that exist in users table)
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

      // 2. Update profile-specific tables
      if (role === 'DOCTOR') {
        const sets: string[] = [];
        const values: any[] = [];
        let i = 1;
        const add = (col: string, val: any) => {
          if (val !== undefined) {
            sets.push(`${col} = $${i++}`);
            values.push(val === '' ? null : val);
          }
        };

        add('first_name', first_name);
        add('middle_name', middle_name);
        add('last_name', last_name);
        add('phone_number', phone);
        add('gender', gender);
        add('date_of_birth', date_of_birth);
        add('address', address);
        add('specialization', specialization);
        add('license_number', license_number);
        add('clinic', clinic);
        add('consultation_fee', fee);
        add('bio', bio);
        add('education', education);
        add('ptr', ptr);
 
        if (sets.length > 0) {
          const sql = `UPDATE doctors SET ${sets.join(', ')} WHERE user_id = $${i}`;
          await client.query(sql, [...values, id]);
        }
      } else if (role === 'PATIENT') {
        const sets: string[] = [];
        const values: any[] = [];
        let i = 1;
        const add = (col: string, val: any) => {
          if (val !== undefined) {
            sets.push(`${col} = $${i++}`);
            values.push(val === '' ? null : val);
          }
        };

        add('first_name', first_name);
        add('middle_name', middle_name);
        add('last_name', last_name);
        add('phone_number', phone);
        add('gender', gender);
        add('date_of_birth', date_of_birth);
        add('address', address);

        if (sets.length > 0) {
          const sql = `UPDATE patients SET ${sets.join(', ')} WHERE user_id = $${i} AND relationship_to_user = 'SELF'`;
          await client.query(sql, [...values, id]);
        }
      } else if (['STAFF', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(role)) {
        const sets: string[] = [];
        const values: any[] = [];
        let i = 1;
        const add = (col: string, val: any) => {
          if (val !== undefined) {
            sets.push(`${col} = $${i++}`);
            values.push(val === '' ? null : val);
          }
        };

        add('first_name', first_name);
        add('middle_name', middle_name);
        add('last_name', last_name);
        add('phone_number', phone);
        add('department', department);
        add('job_title', job_title);
        add('salary', salary);
        add('assigned_doctor_id', assigned_doctor_id);
        add('employee_id', employee_id || `EMP-${Date.now()}`);
        add('hire_date', hire_date || new Date().toISOString().split('T')[0]);
        add('gender', gender);
        add('date_of_birth', date_of_birth);
        add('address', address);

        if (sets.length > 0) {
          const columns = sets.map(s => s.split(' = ')[0]).join(', ');
          const placeholders = sets.map((_, idx) => `$${idx + 1}`).join(', ');
          const updateSet = sets.map((s, idx) => {
            const col = s.split(' = ')[0];
            return `${col} = EXCLUDED.${col}`;
          }).join(', ');

          const sql = `
            INSERT INTO staff (user_id, ${columns})
            VALUES ($${sets.length + 1}, ${placeholders})
            ON CONFLICT (user_id)
            DO UPDATE SET ${updateSet}, updated_at = NOW()
          `;
          await client.query(sql, [...values, id]);
        }
      }

      await client.query('COMMIT');

      const formattedUser = {
        id: user.id,
        email: user.email,
        first_name,
        last_name,
        role: user.role,
        created_at: user.created_at,
        updated_at: user.updated_at,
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

// Update a walk-in patient (patients with no user account, user_id IS NULL)
export const updateWalkinPatient = async (req: Request, res: Response) => {
  try {
    const { id } = req.params; // This is the patient table ID
    const {
      first_name,
      middle_name,
      last_name,
      phone,
      gender,
      date_of_birth,
      address,
      email,
    } = req.body;

    const sets: string[] = [];
    const values: any[] = [];
    let i = 1;
    const add = (col: string, val: any) => {
      if (val !== undefined) {
        sets.push(`${col} = $${i++}`);
        values.push(val === '' ? null : val);
      }
    };

    add('first_name', first_name);
    add('middle_name', middle_name);
    add('last_name', last_name);
    add('phone_number', phone);
    add('gender', gender);
    add('date_of_birth', date_of_birth);
    add('address', address);
    add('email', email);
    sets.push(`updated_at = NOW()`);

    if (sets.length === 1) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    const sql = `UPDATE patients SET ${sets.join(', ')} WHERE id = $${i} AND user_id IS NULL RETURNING *`;
    const result = await pool.query(sql, [...values, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Direct Entry patient not found' });
    }

    const patient = result.rows[0];
    res.json({
      id: `walkin-${patient.id}`,
      patient_id: patient.id,
      email: patient.email || null,
      first_name: patient.first_name || '',
      middle_name: patient.middle_name || null,
      last_name: patient.last_name || '',
      phone: patient.phone_number || null,
      role: 'PATIENT',
      is_walkin: true,
      is_active: true,
      created_at: patient.created_at,
      updated_at: patient.updated_at,
    });
  } catch (error) {
    console.error('Error updating direct entry patient:', error);
    res.status(500).json({ message: 'Failed to update direct entry patient' });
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

export const setUserActiveStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body as { is_active?: boolean };
    
    if (typeof is_active !== 'boolean') {
      return res.status(400).json({ message: 'is_active must be a boolean' });
    }
    
    const query = `
      UPDATE users
      SET is_active = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING id, email, role, is_active, created_at, updated_at
    `;
    
    const result = await pool.query(query, [is_active, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const updatedUser = result.rows[0];

    // Broadcast real-time event so all connected clients refresh their lists
    try {
      const { socketService } = await import('../../../services/socket.service.js');
      const io = socketService.getIO();
      if (io) {
        io.emit('user:status_changed', {
          userId: updatedUser.id,
          role: updatedUser.role,
          is_active: updatedUser.is_active,
          ts: Date.now(),
        });
      }
    } catch (socketError) {
      console.error('Socket emission failed for user status change:', socketError);
    }

    res.json(updatedUser);
  } catch (error) {
    console.error('Error updating user active status:', error);
    res.status(500).json({ message: 'Failed to update user status' });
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

export const getAllPatients = async (req: Request, res: Response) => {
  try {
    const { search, page = 1, limit = 1000 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    // Fetch ALL patients (primary and dependents) with primary patient info for dependents
    let query = `
      SELECT 
        p.id,
        p.first_name,
        p.middle_name,
        p.last_name,
        p.phone_number,
        p.date_of_birth,
        p.gender,
        p.address,
        p.relationship_to_user,
        p.user_id as patient_user_id,
        p.email as patient_email_direct,
        p.created_at,
        pu.email as patient_email,
        pu.profile_picture_url,
        pu.created_at as user_created_at,
        pu.is_active,
        pu.profile_completed,
        primary_patient.first_name as primary_first_name,
        primary_patient.last_name as primary_last_name,
        primary_patient.email as primary_email_direct,
        primary_pu.email as primary_email,
        primary_patient.phone_number as primary_phone,
        primary_patient.address as primary_address,
        primary_patient.date_of_birth as primary_date_of_birth,
        primary_patient.gender as primary_gender
      FROM patients p
      LEFT JOIN users pu ON p.user_id = pu.id
      LEFT JOIN patients primary_patient ON (
        -- Case 1: Dependent has user_id - find primary by same user_id
        (p.user_id IS NOT NULL AND primary_patient.user_id = p.user_id AND primary_patient.relationship_to_user = 'SELF')
        OR
        -- Case 2: Dependent has NULL user_id (partial patient) - find primary by matching email
        (p.user_id IS NULL AND p.email IS NOT NULL AND primary_patient.email = p.email AND primary_patient.relationship_to_user = 'SELF')
      )
      LEFT JOIN users primary_pu ON primary_patient.user_id = primary_pu.id
      WHERE 1=1
    `;
    
    const queryParams: any[] = [];
    let paramCount = 0;

    // Add search functionality
    if (search && typeof search === 'string' && search.trim()) {
      paramCount++;
      query += ` AND (
        p.first_name ILIKE $${paramCount} OR 
        p.last_name ILIKE $${paramCount} OR 
        p.middle_name ILIKE $${paramCount} OR
        COALESCE(pu.email, p.email) ILIKE $${paramCount} OR
        p.phone_number ILIKE $${paramCount}
      )`;
      queryParams.push(`%${search.trim()}%`);
    }

    // Add ordering and pagination
    query += `
      ORDER BY p.relationship_to_user = 'SELF' DESC, p.first_name ASC, p.last_name ASC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;
    
    queryParams.push(Number(limit), offset);

    const result = await pool.query(query, queryParams);

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM patients p
      LEFT JOIN users pu ON p.user_id = pu.id
      WHERE 1=1
    `;
    
    const countParams: any[] = [];
    let countParamCount = 0;

    if (search && typeof search === 'string' && search.trim()) {
      countParamCount++;
      countQuery += ` AND (
        p.first_name ILIKE $${countParamCount} OR 
        p.last_name ILIKE $${countParamCount} OR 
        p.middle_name ILIKE $${countParamCount} OR
        COALESCE(pu.email, p.email) ILIKE $${countParamCount} OR
        p.phone_number ILIKE $${countParamCount}
      )`;
      countParams.push(`%${search.trim()}%`);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);

    // Post-processing: For dependents without primary patient info, try to find it
    const processedRows = await Promise.all(result.rows.map(async (row: any) => {
      // If this is a dependent and we don't have complete primary patient info
      if (row.relationship_to_user && 
          row.relationship_to_user !== 'SELF' && 
          row.relationship_to_user !== 'PRIMARY' &&
          (!row.primary_first_name || !row.primary_email)) {
        
        // Strategy 1: If dependent has user_id, find primary by user_id
        if (row.patient_user_id) {
          const primaryRes = await pool.query(
            `SELECT first_name, last_name, email, phone_number, address, date_of_birth, gender, user_id
             FROM patients 
             WHERE user_id = $1 
             AND relationship_to_user = 'SELF'
             LIMIT 1`,
            [row.patient_user_id]
          );
          
          if (primaryRes.rowCount && primaryRes.rowCount > 0) {
            const primary = primaryRes.rows[0];
            let primaryEmail = primary.email;
            if (primary.user_id) {
              const userRes = await pool.query(
                'SELECT email FROM users WHERE id = $1',
                [primary.user_id]
              );
              if (userRes.rowCount && userRes.rowCount > 0) {
                primaryEmail = userRes.rows[0].email;
              }
            }
            
            row.primary_first_name = primary.first_name;
            row.primary_last_name = primary.last_name;
            row.primary_email = primaryEmail || primary.email;
            row.primary_phone = primary.phone_number;
            row.primary_address = primary.address;
            row.primary_date_of_birth = primary.date_of_birth;
            row.primary_gender = primary.gender;
          }
        }
        // Strategy 2: If dependent has email, find primary by email
        else if (row.patient_email_direct || row.patient_email) {
          const emailToSearch = row.patient_email || row.patient_email_direct;
          const primaryRes = await pool.query(
            `SELECT first_name, last_name, email, phone_number, address, date_of_birth, gender, user_id
             FROM patients 
             WHERE email = $1 
             AND relationship_to_user = 'SELF'
             LIMIT 1`,
            [emailToSearch]
          );
          
          if (primaryRes.rowCount && primaryRes.rowCount > 0) {
            const primary = primaryRes.rows[0];
            let primaryEmail = primary.email;
            if (primary.user_id) {
              const userRes = await pool.query(
                'SELECT email FROM users WHERE id = $1',
                [primary.user_id]
              );
              if (userRes.rowCount && userRes.rowCount > 0) {
                primaryEmail = userRes.rows[0].email;
              }
            }
            
            row.primary_first_name = primary.first_name;
            row.primary_last_name = primary.last_name;
            row.primary_email = primaryEmail || primary.email;
            row.primary_phone = primary.phone_number;
            row.primary_address = primary.address;
            row.primary_date_of_birth = primary.date_of_birth;
            row.primary_gender = primary.gender;
          }
        }
        // Strategy 3: If dependent has phone number, find primary by phone number
        else if (row.phone_number) {
          const primaryRes = await pool.query(
            `SELECT first_name, last_name, email, phone_number, address, date_of_birth, gender, user_id
             FROM patients 
             WHERE phone_number = $1 
             AND relationship_to_user = 'SELF'
             LIMIT 1`,
            [row.phone_number]
          );
          
          if (primaryRes.rowCount && primaryRes.rowCount > 0) {
            const primary = primaryRes.rows[0];
            let primaryEmail = primary.email;
            if (primary.user_id) {
              const userRes = await pool.query(
                'SELECT email FROM users WHERE id = $1',
                [primary.user_id]
              );
              if (userRes.rowCount && userRes.rowCount > 0) {
                primaryEmail = userRes.rows[0].email;
              }
            }
            
            row.primary_first_name = primary.first_name;
            row.primary_last_name = primary.last_name;
            row.primary_email = primaryEmail || primary.email;
            row.primary_phone = primary.phone_number;
            row.primary_address = primary.address;
            row.primary_date_of_birth = primary.date_of_birth;
            row.primary_gender = primary.gender;
          }
        }
        // Strategy 4: Find primary by creation time proximity (if dependent was created close to a primary)
        else if (row.created_at) {
          // Find the primary patient created closest to this dependent (within 1 hour)
          const primaryRes = await pool.query(
            `SELECT first_name, last_name, email, phone_number, address, date_of_birth, gender, user_id, created_at
             FROM patients 
             WHERE relationship_to_user = 'SELF'
             AND ABS(EXTRACT(EPOCH FROM (created_at - $1::timestamp))) < 3600
             ORDER BY ABS(EXTRACT(EPOCH FROM (created_at - $1::timestamp)))
             LIMIT 1`,
            [row.created_at]
          );
          
          if (primaryRes.rowCount && primaryRes.rowCount > 0) {
            const primary = primaryRes.rows[0];
            let primaryEmail = primary.email;
            if (primary.user_id) {
              const userRes = await pool.query(
                'SELECT email FROM users WHERE id = $1',
                [primary.user_id]
              );
              if (userRes.rowCount && userRes.rowCount > 0) {
                primaryEmail = userRes.rows[0].email;
              }
            }
            
            row.primary_first_name = primary.first_name;
            row.primary_last_name = primary.last_name;
            row.primary_email = primaryEmail || primary.email;
            row.primary_phone = primary.phone_number;
            row.primary_address = primary.address;
            row.primary_date_of_birth = primary.date_of_birth;
            row.primary_gender = primary.gender;
          }
        }
      }
      
      return row;
    }));

    // Format response
    const patients = processedRows.map((row: any) => ({
      id: row.id,
      firstName: row.first_name,
      middleName: row.middle_name,
      lastName: row.last_name,
      email: row.patient_email || row.patient_email_direct || null,
      phoneNumber: row.phone_number,
      dateOfBirth: row.date_of_birth,
      gender: row.gender,
      address: row.address,
      profilePictureUrl: row.profile_picture_url,
      relationshipToUser: row.relationship_to_user,
      userId: row.patient_user_id,
      primaryPatient: (row.primary_first_name || row.primary_last_name || row.primary_email || row.primary_email_direct || row.primary_phone) ? {
        firstName: row.primary_first_name,
        lastName: row.primary_last_name,
        email: row.primary_email || row.primary_email_direct || null,
        phoneNumber: row.primary_phone,
        address: row.primary_address,
        dateOfBirth: row.primary_date_of_birth,
        gender: row.primary_gender,
      } : undefined,
      userCreatedAt: row.user_created_at,
      isActive: row.is_active,
      profileCompleted: row.profile_completed,
      fullName: `${row.first_name}${row.middle_name ? ' ' + row.middle_name : ''} ${row.last_name}`.trim()
    }));

    res.status(200).json({
      patients,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });

  } catch (error: any) {
    console.error('Error in getAllPatients:', error);
    res.status(500).json({ message: 'Failed to fetch patients', error: error.message });
  }
};

export const getAllMedicalRecords = async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 50, search, doctorId, dateFrom, dateTo } = req.query;
    
    const pageNum = Number(page);
    const limitNum = Number(limit);
    const offset = (pageNum - 1) * limitNum;
    
    let whereClause = '1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (doctorId && doctorId !== 'ALL') {
      whereClause += ` AND d.user_id = $${paramIndex++}`;
      params.push(doctorId);
    }
    if (dateFrom) {
      whereClause += ` AND mr.visit_date >= $${paramIndex++}`;
      params.push(dateFrom);
    }
    if (dateTo) {
      whereClause += ` AND mr.visit_date <= $${paramIndex++}`;
      params.push(dateTo);
    }
    if (search) {
      whereClause += ` AND (p.first_name ILIKE $${paramIndex} OR p.last_name ILIKE $${paramIndex} OR d.first_name ILIKE $${paramIndex} OR d.last_name ILIKE $${paramIndex} OR mr.chief_complaint ILIKE $${paramIndex} OR mr.diagnosis ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) as total FROM medical_records mr JOIN patients p ON mr.patient_id = p.id JOIN doctors d ON mr.doctor_id = d.id WHERE ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].total);

    const result = await pool.query(
      `SELECT 
        mc.case_id,
        mc.title as case_title,
        mc.status as case_status,
        mc.created_at as case_created_at,
        p.id as patient_id,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.gender as patient_gender,
        p.date_of_birth as patient_dob,
        latest_mr.record_id,
        latest_mr.doctor_id,
        latest_mr.visit_date,
        latest_mr.visit_time,
        latest_mr.chief_complaint,
        latest_mr.diagnosis,
        latest_mr.diagnosis_icd_codes,
        d.first_name as doctor_first_name,
        d.last_name as doctor_last_name,
        (SELECT COUNT(*) FROM medical_records WHERE case_id = mc.case_id) as total_visits
      FROM medical_cases mc
      JOIN patients p ON mc.patient_id = p.id
      -- Join the latest record for this case
      LEFT JOIN LATERAL (
        SELECT * FROM medical_records 
        WHERE case_id = mc.case_id 
        ORDER BY visit_date DESC, created_at DESC 
        LIMIT 1
      ) latest_mr ON true
      LEFT JOIN doctors d ON latest_mr.doctor_id = d.id
      WHERE ${whereClause.replace(/mr\./g, 'latest_mr.')}
      ORDER BY latest_mr.visit_date DESC NULLS LAST, mc.created_at DESC
      LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
      [...params, limitNum, offset]
    );

    res.status(200).json({
      records: result.rows,
      pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (error: any) {
    console.error('Error in getAllMedicalRecords:', error);
    res.status(500).json({ message: 'Failed to fetch global medical records', error: error.message });
  }
};

/**
 * Fetches the full history / timeline of a specific medical case
 */
export const getMedicalCaseHistory = async (req: Request, res: Response) => {
  try {
    const { case_id } = req.params;
    if (!case_id) return res.status(400).json({ message: 'case_id is required' });

    const result = await pool.query(
      `SELECT 
        mr.*,
        d.first_name as doctor_first_name, d.middle_name as doctor_middle_name, d.last_name as doctor_last_name,
        v.weight_kg, v.height_cm, v.systolic_bp, v.diastolic_bp, v.temperature_c, v.heart_rate_bpm, v.respiratory_rate_bpm, v.oxygen_saturation_pct, v.notes as vitals_notes
      FROM medical_records mr
      JOIN doctors d ON mr.doctor_id = d.id
      LEFT JOIN patient_vitals v ON mr.vitals_id = v.id
      WHERE mr.case_id = $1
      ORDER BY mr.visit_date DESC, mr.created_at DESC`,
      [case_id]
    );

    res.status(200).json(result.rows);
  } catch (error: any) {
    console.error('Error in getMedicalCaseHistory:', error);
    res.status(500).json({ message: 'Failed to fetch case history', error: error.message });
  }
};

export const getAdminPatientMedicalRecords = async (req: Request, res: Response) => {
  try {
    const { patientId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    
    if (!patientId) return res.status(400).json({ message: 'patientId is required' });
    
    const pageNum = Number(page);
    const limitNum = Number(limit);
    const offset = (pageNum - 1) * limitNum;
    
    // Total count of unique CASES for this patient
    const countResult = await pool.query(
      `SELECT COUNT(*) as total
       FROM medical_cases mc
       WHERE mc.patient_id = $1`,
      [patientId]
    );
    const total = parseInt(countResult.rows[0].total);
    
    // Get paginated cases for patient
    const result = await pool.query(
      `SELECT 
        mc.case_id,
        mc.title as case_title,
        mc.status as case_status,
        mc.created_at as case_created_at,
        latest_mr.record_id,
        latest_mr.doctor_id,
        latest_mr.visit_date,
        latest_mr.diagnosis,
        d.first_name as doctor_first_name,
        d.last_name as doctor_last_name,
        (SELECT COUNT(*) FROM medical_records WHERE case_id = mc.case_id) as total_visits
      FROM medical_cases mc
      LEFT JOIN LATERAL (
        SELECT * FROM medical_records 
        WHERE case_id = mc.case_id 
        ORDER BY visit_date DESC, created_at DESC 
        LIMIT 1
      ) latest_mr ON true
      LEFT JOIN doctors d ON latest_mr.doctor_id = d.id
      WHERE mc.patient_id = $1
      ORDER BY latest_mr.visit_date DESC NULLS LAST, mc.created_at DESC
      LIMIT $2 OFFSET $3`,
      [patientId, limitNum, offset]
    );
    
    res.status(200).json({
      records: result.rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error: any) {
    console.error('Error in getAdminPatientMedicalRecords:', error);
    res.status(500).json({ message: 'Failed to fetch medical records', error: error.message });
  }
};

export const createAdminPatientMedicalRecord = async (req: Request, res: Response) => {
  try {
    const { patientId } = req.params;
    const { 
      doctor_id, 
      appointment_id, 
      visit_date, 
      chief_complaint, 
      diagnosis, 
      treatment_prescription, 
      lab_requests, 
      notes 
    } = req.body;

    if (!patientId) {
      return res.status(400).json({ message: 'patientId is required' });
    }

    // For admin, allow creating records with a specified doctor_id or default to current user if they are a doctor
    let actualDoctorId = doctor_id;
    if (!actualDoctorId) {
      const userId = (req as any).user.id;
      const doctorResult = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [userId]);
      if (doctorResult.rowCount && doctorResult.rowCount > 0) {
        actualDoctorId = doctorResult.rows[0].id;
      } else {
        return res.status(400).json({ message: 'doctor_id is required or current user must be a doctor' });
      }
    }

    let documentUrl = null;
    if (req.file) {
      documentUrl = path.join('uploads', 'medical-records', req.file.filename).replace(/\\/g, '/');
    }

    const result = await pool.query(
      `INSERT INTO medical_records (
        patient_id, doctor_id, appointment_id, visit_date, chief_complaint, diagnosis, plan_medications, plan_diagnostics, plan_notes, document_url
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) 
      RETURNING record_id, patient_id, doctor_id, appointment_id, visit_date, chief_complaint, diagnosis, plan_medications as treatment_prescription, plan_diagnostics as lab_requests, plan_notes as notes, document_url, created_at, updated_at`,
      [patientId, actualDoctorId, appointment_id || null, visit_date || new Date(), chief_complaint || '', diagnosis || '', treatment_prescription || '', lab_requests || '', notes || '', documentUrl]
    );

    res.status(201).json(result.rows[0]);
  } catch (error: any) {
    console.error('Error in createAdminPatientMedicalRecord:', error);
    res.status(500).json({ message: 'Failed to create medical record', error: error.message });
  }
};

export const updateAdminPatientMedicalRecord = async (req: Request, res: Response) => {
  try {
    const { patientId, recordId } = req.params;
    const { chief_complaint, diagnosis, treatment_prescription, lab_requests, notes } = req.body;
    
    if (!patientId || !recordId) { 
      return res.status(400).json({ message: 'patientId and recordId are required' }); 
    }
    
    let documentUrl = null;
    if (req.file) { 
      documentUrl = path.join('uploads', 'medical-records', req.file.filename).replace(/\\/g, '/'); 
    }
    
    const updateFields = [] as string[]; 
    const updateValues = [] as any[]; 
    let paramCount = 1;
    
    if (chief_complaint !== undefined) { 
      updateFields.push(`chief_complaint = $${paramCount++}`); 
      updateValues.push(chief_complaint); 
    }
    if (diagnosis !== undefined) { 
      updateFields.push(`diagnosis = $${paramCount++}`); 
      updateValues.push(diagnosis); 
    }
    if (treatment_prescription !== undefined) { 
      updateFields.push(`plan_medications = $${paramCount++}`); 
      updateValues.push(treatment_prescription); 
    }
    if (lab_requests !== undefined) { 
      updateFields.push(`plan_diagnostics = $${paramCount++}`); 
      updateValues.push(lab_requests); 
    }
    if (notes !== undefined) { 
      updateFields.push(`plan_notes = $${paramCount++}`); 
      updateValues.push(notes); 
    }
    if (documentUrl !== null) { 
      updateFields.push(`document_url = $${paramCount++}`); 
      updateValues.push(documentUrl); 
    }
    
    if (updateFields.length === 0) { 
      return res.status(400).json({ message: 'No fields to update' }); 
    }
    
    updateFields.push(`updated_at = NOW()`);
    updateValues.push(patientId, recordId);
    
    const result = await pool.query(
      `UPDATE medical_records 
       SET ${updateFields.join(', ')} 
       WHERE patient_id = $${paramCount++} AND record_id = $${paramCount++}
       RETURNING record_id, patient_id, doctor_id, appointment_id, visit_date, chief_complaint, diagnosis, plan_medications as treatment_prescription, plan_diagnostics as lab_requests, plan_notes as notes, document_url, created_at, updated_at`,
      updateValues
    );
    
    if (result.rows.length === 0) { 
      return res.status(404).json({ message: 'Medical record not found' }); 
    }
    
    res.status(200).json(result.rows[0]);
  } catch (error: any) {
    console.error('Error in updateAdminPatientMedicalRecord:', error);
    res.status(500).json({ message: 'Failed to update medical record', error: error.message });
  }
};

export const deleteAdminPatientMedicalRecord = async (req: Request, res: Response) => {
  try {
    const { patientId, recordId } = req.params;
    
    if (!patientId || !recordId) { 
      return res.status(400).json({ message: 'patientId and recordId are required' }); 
    }
    
    const result = await pool.query(
      'DELETE FROM medical_records WHERE patient_id = $1 AND record_id = $2',
      [patientId, recordId]
    );
    
    if (result.rowCount === 0) { 
      return res.status(404).json({ message: 'Medical record not found' }); 
    }
    
    res.status(200).json({ message: 'Medical record deleted successfully' });
  } catch (error: any) {
    console.error('Error in deleteAdminPatientMedicalRecord:', error);
    res.status(500).json({ message: 'Failed to delete medical record', error: error.message });
  }
};

// ============================================================
// REPORTS ENDPOINT – Comprehensive analytics for superadmin
// ============================================================
export const getReportData = async (req: Request, res: Response) => {
  try {
    const { range } = req.query as { range?: string };

    // We assume the user is in +08:00 (Asia/Manila/Singapore) based on the environment context.
    // We use a robust local date anchor to ensure "Today" means Today in their local time.
    const localToday = `(CURRENT_TIMESTAMP AT TIME ZONE 'UTC' + INTERVAL '8 hours')::date`;

    const df = (col: string) => {
      switch (range) {
        case 'today': return ` AND ${col}::date = ${localToday}`;
        case 'week': return ` AND ${col}::date >= DATE_TRUNC('week', ${localToday})::date`;
        case 'month': return ` AND ${col}::date >= DATE_TRUNC('month', ${localToday})::date`;
        case 'quarter': return ` AND ${col}::date >= DATE_TRUNC('quarter', ${localToday})::date`;
        case 'year': return ` AND ${col}::date >= DATE_TRUNC('year', ${localToday})::date`;
        default: return '';
      }
    };

    // 1. APPOINTMENTS
    const apptSummary = await pool.query(`
      SELECT 
        COUNT(*)::int as total,
        COUNT(CASE WHEN status IN ('PENDING', 'APPROVED', 'IN_PROGRESS') THEN 1 END)::int as active,
        COUNT(CASE WHEN status = 'COMPLETED' THEN 1 END)::int as completed,
        COUNT(CASE WHEN status IN ('CANCELLED', 'NO_SHOW', 'EXPIRED') THEN 1 END)::int as lost,
        COUNT(CASE WHEN status = 'PENDING' THEN 1 END)::int as pending,
        COUNT(CASE WHEN status = 'APPROVED' THEN 1 END)::int as approved,
        COUNT(CASE WHEN status = 'IN_PROGRESS' THEN 1 END)::int as in_progress,
        COUNT(CASE WHEN status = 'CANCELLED' THEN 1 END)::int as cancelled,
        COUNT(CASE WHEN status = 'NO_SHOW' THEN 1 END)::int as no_show,
        COUNT(CASE WHEN status = 'EXPIRED' THEN 1 END)::int as expired
      FROM appointments WHERE 1=1 ${df('appointment_date')}`);

    const apptMonthly = await pool.query(`
      SELECT TO_CHAR(DATE_TRUNC('month', appointment_date), 'Mon YYYY') as label, DATE_TRUNC('month', appointment_date) as sort_date,
        COUNT(*)::int as total, 
        COUNT(CASE WHEN status='COMPLETED' THEN 1 END)::int as completed,
        COUNT(CASE WHEN status IN ('CANCELLED', 'NO_SHOW', 'EXPIRED') THEN 1 END)::int as lost
      FROM appointments WHERE appointment_date >= NOW() - INTERVAL '12 months' 
      GROUP BY DATE_TRUNC('month', appointment_date) 
      ORDER BY sort_date`);

    const apptDaily = await pool.query(`
      WITH ds AS (SELECT generate_series(CURRENT_DATE - INTERVAL '29 days', CURRENT_DATE, '1 day'::interval)::date as date)
      SELECT ds.date, TO_CHAR(ds.date, 'Mon DD') as label, COALESCE(COUNT(a.id),0)::int as total,
        COALESCE(COUNT(CASE WHEN a.status='COMPLETED' THEN 1 END),0)::int as completed,
        COALESCE(COUNT(CASE WHEN a.status IN ('CANCELLED', 'NO_SHOW', 'EXPIRED') THEN 1 END),0)::int as lost
      FROM ds LEFT JOIN appointments a ON ds.date = a.appointment_date::date 
      GROUP BY ds.date ORDER BY ds.date`);

    const topDocs = await pool.query(`
      SELECT d.first_name||' '||d.last_name as name, d.specialization,
        COUNT(a.id)::int as total, 
        COUNT(CASE WHEN a.status='COMPLETED' THEN 1 END)::int as completed,
        COUNT(CASE WHEN a.status='CANCELLED' THEN 1 END)::int as cancelled,
        COUNT(CASE WHEN a.status='NO_SHOW' THEN 1 END)::int as no_show,
        CASE WHEN COUNT(a.id) > 0 THEN ROUND((COUNT(CASE WHEN a.status='COMPLETED' THEN 1 END) * 100.0 / COUNT(a.id)), 1) ELSE 0 END as completion_rate
      FROM appointments a JOIN doctors d ON a.doctor_id=d.id 
      WHERE 1=1 ${df('a.appointment_date')}
      GROUP BY d.id, d.first_name, d.last_name, d.specialization
      ORDER BY completed DESC
      LIMIT 10`);

    const apptFullRecords = await pool.query(`
      SELECT 
        a.id, a.patient_id, a.doctor_id, a.appointment_date, a.status, 
        a.reason_for_visit, a.notes, a.created_at,
        p.first_name||' '||p.last_name as patient_name,
        d.first_name||' '||d.last_name as doctor_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN doctors d ON a.doctor_id = d.id
      WHERE 1=1 ${df('a.appointment_date')}
      ORDER BY a.appointment_date DESC, a.created_at DESC`);

    const apptProcessing = await pool.query(`
      SELECT AVG(EXTRACT(EPOCH FROM (consultation_end_time - check_in_time))/60)::numeric(10,2) as avg_min
      FROM queue WHERE status='DONE' AND appointment_id IS NOT NULL ${df('queue_date')}`);

    // 2. QUEUE
    const qSummary = await pool.query(`
      SELECT 
        COUNT(*)::int as total_entries, 
        COUNT(CASE WHEN status='DONE' THEN 1 END)::int as served,
        COUNT(CASE WHEN status='WAITING' THEN 1 END)::int as waiting,
        COUNT(CASE WHEN status='ARRIVED' THEN 1 END)::int as arrived,
        COUNT(CASE WHEN status='SERVING' THEN 1 END)::int as serving,
        COUNT(CASE WHEN status='CANCELLED' THEN 1 END)::int as cancelled,
        COUNT(CASE WHEN status='SKIPPED' THEN 1 END)::int as skipped,
        COUNT(CASE WHEN status IN ('SERVING','CALLING') THEN 1 END)::int as in_progress,
        ROUND(AVG(CASE WHEN status='DONE' AND consultation_end_time IS NOT NULL AND check_in_time IS NOT NULL
          THEN EXTRACT(EPOCH FROM (consultation_end_time - check_in_time))/60 ELSE NULL END)::numeric,1) as avg_wait_min
      FROM queue WHERE 1=1 ${df('queue_date')}`);
    const qDaily = await pool.query(`
      WITH ds AS (SELECT generate_series(CURRENT_DATE - INTERVAL '29 days', CURRENT_DATE, '1 day'::interval)::date as date)
      SELECT ds.date, TO_CHAR(ds.date,'Mon DD') as label, COALESCE(COUNT(q.id),0)::int as joined,
        COALESCE(COUNT(CASE WHEN q.status='DONE' THEN 1 END),0)::int as served,
        COALESCE(COUNT(CASE WHEN q.status IN ('CANCELLED','SKIPPED') THEN 1 END),0)::int as skipped
      FROM ds LEFT JOIN queue q ON ds.date=q.queue_date::date GROUP BY ds.date ORDER BY ds.date`);
    const qByHour = await pool.query(`
      SELECT EXTRACT(HOUR FROM check_in_time)::int as hour, COUNT(*)::int as count
      FROM queue WHERE check_in_time IS NOT NULL ${df('queue_date')}
      GROUP BY EXTRACT(HOUR FROM check_in_time) ORDER BY hour`);

    const qFullRecords = await pool.query(`
      SELECT id, patient_id, doctor_id, appointment_id, queue_type, status, 
             handled_by_staff_id, created_by_staff_id, queue_date, queue_number, 
             reason_for_visit, check_in_time, consultation_start_time, consultation_end_time
      FROM queue
      WHERE 1=1 ${df('queue_date')}
      ORDER BY queue_date DESC, queue_number ASC`);

    // 3. USERS
    const uByRole = await pool.query(`SELECT role, COUNT(*)::int as count FROM users WHERE is_active=true ${df('created_at')} GROUP BY role ORDER BY count DESC`);
    const uTotal = await pool.query(`SELECT COUNT(*)::int as total FROM users WHERE is_active=true ${df('created_at')}`);
    const uMonthly = await pool.query(`
      SELECT TO_CHAR(DATE_TRUNC('month',created_at),'Mon YYYY') as label, DATE_TRUNC('month',created_at) as sort_date,
        COUNT(*)::int as total, COUNT(CASE WHEN role='PATIENT' THEN 1 END)::int as patients,
        COUNT(CASE WHEN role='DOCTOR' THEN 1 END)::int as doctors, COUNT(CASE WHEN role='STAFF' THEN 1 END)::int as staff
      FROM users WHERE is_active=true AND created_at >= NOW()-INTERVAL '12 months'
      GROUP BY DATE_TRUNC('month',created_at) ORDER BY sort_date`);
    const genderDist = await pool.query(`
      SELECT COALESCE(gender::text,'Unknown') as gender, COUNT(*)::int as count
      FROM patients WHERE user_id IN (SELECT id FROM users WHERE role='PATIENT' AND is_active=true ${df('created_at')})
      GROUP BY COALESCE(gender::text,'Unknown') ORDER BY count DESC`);

    const uFullRecords = await pool.query(`
      SELECT id, email, role, is_active, is_email_verified, auth_provider, profile_completed
      FROM users
      WHERE 1=1 ${df('created_at')}
      ORDER BY created_at DESC`);

    // 4. MEDICAL RECORDS
    const mrTotal = await pool.query(`SELECT COUNT(*)::int as total FROM medical_records WHERE 1=1 ${df('visit_date')}`);
    const mrRecordsPerDoctor = await pool.query(`
      SELECT d.first_name || ' ' || COALESCE(d.last_name, '') as name, COUNT(mr.record_id)::int as count
      FROM medical_records mr
      JOIN doctors d ON mr.doctor_id = d.id
      WHERE 1=1 ${df('mr.visit_date')}
      GROUP BY d.id, d.first_name, d.last_name
      ORDER BY count DESC
    `);

    const mrMonthly = await pool.query(`
      SELECT TO_CHAR(DATE_TRUNC('month',visit_date),'Mon YYYY') as label, DATE_TRUNC('month',visit_date) as sort_date, COUNT(*)::int as total
      FROM medical_records WHERE visit_date >= NOW()-INTERVAL '12 months'
      GROUP BY DATE_TRUNC('month',visit_date) ORDER BY sort_date`);
    const topDiag = await pool.query(`
      WITH record_diags AS (
        SELECT 
          COALESCE(
            (icd->>'description'), 
            NULLIF(diagnosis, '')
          ) as name
        FROM medical_records mr
        LEFT JOIN LATERAL jsonb_array_elements(
          CASE 
            WHEN diagnosis_icd_codes IS NOT NULL AND diagnosis_icd_codes::text LIKE '[{%]' 
            THEN diagnosis_icd_codes::jsonb 
            ELSE '[{}]'::jsonb 
          END
        ) as icd ON true
        WHERE 1=1 ${df('mr.visit_date')}
      )
      SELECT COALESCE(name, 'Unspecified') as name, COUNT(*)::int as count
      FROM record_diags
      WHERE name IS NOT NULL
      GROUP BY COALESCE(name, 'Unspecified')
      ORDER BY count DESC LIMIT 8`);

    const mrFullRecords = await pool.query(`
      SELECT 
        record_id, case_id, patient_id, doctor_id, visit_date, visit_time, vitals_id, appointment_id, 
        chief_complaint, subjective, objective, assessment, plan_diagnostics, plan_medications, 
        plan_instructions, plan_notes, diagnosis, diagnosis_icd_codes, laboratory_results_urls, 
        follow_up_date, follow_up_appointment_id
      FROM medical_records
      WHERE 1=1 ${df('visit_date')}
      ORDER BY visit_date DESC, visit_time DESC`);

    // 5. VITALS
    const vTotal = await pool.query(`SELECT COUNT(*)::int as total FROM patient_vitals WHERE 1=1 ${df('created_at')}`);
    const vMonthly = await pool.query(`
      SELECT TO_CHAR(DATE_TRUNC('month',created_at),'Mon YYYY') as label, DATE_TRUNC('month',created_at) as sort_date, COUNT(*)::int as total
      FROM patient_vitals WHERE created_at >= NOW()-INTERVAL '12 months'
      GROUP BY DATE_TRUNC('month',created_at) ORDER BY sort_date`);
    const vAvg = await pool.query(`
      SELECT 
        ROUND(AVG(NULLIF(systolic_bp,0))::numeric,1) as avg_systolic,
        MIN(NULLIF(systolic_bp,0)) as min_systolic, MAX(NULLIF(systolic_bp,0)) as max_systolic,
        ROUND(AVG(NULLIF(diastolic_bp,0))::numeric,1) as avg_diastolic,
        MIN(NULLIF(diastolic_bp,0)) as min_diastolic, MAX(NULLIF(diastolic_bp,0)) as max_diastolic,
        ROUND(AVG(NULLIF(heart_rate_bpm,0))::numeric,1) as avg_heart_rate,
        MIN(NULLIF(heart_rate_bpm,0)) as min_heart_rate, MAX(NULLIF(heart_rate_bpm,0)) as max_heart_rate,
        ROUND(AVG(NULLIF(respiratory_rate_bpm,0))::numeric,1) as avg_resp_rate,
        MIN(NULLIF(respiratory_rate_bpm,0)) as min_resp_rate, MAX(NULLIF(respiratory_rate_bpm,0)) as max_resp_rate,
        ROUND(AVG(NULLIF(temperature_c,0))::numeric,1) as avg_temperature,
        MIN(NULLIF(temperature_c,0)) as min_temperature, MAX(NULLIF(temperature_c,0)) as max_temperature,
        ROUND(AVG(NULLIF(oxygen_saturation_pct,0))::numeric,1) as avg_spo2,
        MIN(NULLIF(oxygen_saturation_pct,0)) as min_spo2, MAX(NULLIF(oxygen_saturation_pct,0)) as max_spo2,
        ROUND(AVG(NULLIF(weight_kg,0))::numeric,1) as avg_weight,
        MIN(NULLIF(weight_kg,0)) as min_weight, MAX(NULLIF(weight_kg,0)) as max_weight,
        ROUND(AVG(NULLIF(height_cm,0))::numeric,1) as avg_height,
        MIN(NULLIF(height_cm,0)) as min_height, MAX(NULLIF(height_cm,0)) as max_height,
        ROUND(AVG(NULLIF(weight_kg,0) / POWER(NULLIF(height_cm,0)/100.0, 2))::numeric,1) as avg_bmi,
        ROUND(MIN(NULLIF(weight_kg,0) / POWER(NULLIF(height_cm,0)/100.0, 2))::numeric,1) as min_bmi,
        ROUND(MAX(NULLIF(weight_kg,0) / POWER(NULLIF(height_cm,0)/100.0, 2))::numeric,1) as max_bmi,
        COUNT(CASE WHEN systolic_bp>140 OR diastolic_bp>90 THEN 1 END)::int as high_bp,
        COUNT(CASE WHEN heart_rate_bpm>100 THEN 1 END)::int as tachycardia,
        COUNT(CASE WHEN oxygen_saturation_pct<95 AND oxygen_saturation_pct>0 THEN 1 END)::int as low_spo2
      FROM patient_vitals WHERE 1=1 ${df('created_at')}`);

    const vRecords = await pool.query(`
      SELECT 
        v.recorded_at, 
        COALESCE(d.first_name || ' ' || d.last_name, s.first_name || ' ' || s.last_name, u.email) as recorded_by,
        v.patient_id,
        v.systolic_bp, v.diastolic_bp, v.heart_rate_bpm, v.respiratory_rate_bpm,
        v.temperature_c, v.oxygen_saturation_pct, v.weight_kg, v.height_cm,
        ROUND((v.weight_kg / POWER(v.height_cm/100.0, 2))::numeric, 2) as bmi
      FROM patient_vitals v
      LEFT JOIN users u ON v.recorded_by_user_id = u.id
      LEFT JOIN doctors d ON u.id = d.user_id
      LEFT JOIN staff s ON u.id = s.user_id
      WHERE 1=1 ${df('v.created_at')}
      ORDER BY v.recorded_at DESC
      LIMIT 1000`);

    res.json({
      generatedAt: new Date().toISOString(),
      range: range || 'all',
      appointments: {
        total: apptSummary.rows[0]?.total || 0,
        summary: apptSummary.rows[0],
        monthlyTrend: apptMonthly.rows.map(r => ({ label: r.label, total: r.total, completed: r.completed, lost: r.lost })),
        dailyTrend: apptDaily.rows.map(r => ({ date: r.date, label: r.label, total: r.total, completed: r.completed, lost: r.lost })),
        topDoctors: topDocs.rows,
        avgProcessingMin: parseFloat(apptProcessing.rows[0]?.avg_min || '0'),
        records: apptFullRecords.rows
      },
      queue: {
        summary: { 
          totalEntries: qSummary.rows[0]?.total_entries||0, 
          served: qSummary.rows[0]?.served||0, 
          waiting: qSummary.rows[0]?.waiting||0, 
          arrived: qSummary.rows[0]?.arrived||0,
          serving: qSummary.rows[0]?.serving||0,
          cancelled: qSummary.rows[0]?.cancelled||0,
          skipped: qSummary.rows[0]?.skipped||0,
          inProgress: qSummary.rows[0]?.in_progress||0, 
          avgWaitMin: parseFloat(qSummary.rows[0]?.avg_wait_min)||0 
        },
        dailyTrend: qDaily.rows.map(r => ({ date: r.date, label: r.label, joined: r.joined, served: r.served, skipped: r.skipped })),
        peakHours: qByHour.rows.map(r => ({ hour: r.hour, count: r.count })),
        records: qFullRecords.rows,
      },
      users: {
        total: uTotal.rows[0]?.total||0,
        byRole: uByRole.rows,
        monthlyTrend: uMonthly.rows.map(r => ({ label: r.label, total: r.total, patients: r.patients, doctors: r.doctors, staff: r.staff })),
        genderDistribution: genderDist.rows,
        records: uFullRecords.rows,
      },
      medicalRecords: {
        total: mrTotal.rows[0]?.total||0,
        recordsPerDoctor: mrRecordsPerDoctor.rows.map(r => ({ name: r.name, count: r.count })),
        monthlyTrend: mrMonthly.rows.map(r => ({ label: r.label, total: r.total })),
        topDiagnoses: topDiag.rows,
        records: mrFullRecords.rows,
      },
      vitals: {
        total: vTotal.rows[0]?.total||0,
        monthlyTrend: vMonthly.rows.map(r => ({ label: r.label, total: r.total })),
        averages: {
          systolic: vAvg.rows[0]?.avg_systolic||0, minSystolic: vAvg.rows[0]?.min_systolic||0, maxSystolic: vAvg.rows[0]?.max_systolic||0,
          diastolic: vAvg.rows[0]?.avg_diastolic||0, minDiastolic: vAvg.rows[0]?.min_diastolic||0, maxDiastolic: vAvg.rows[0]?.max_diastolic||0,
          heartRate: vAvg.rows[0]?.avg_heart_rate||0, minHeartRate: vAvg.rows[0]?.min_heart_rate||0, maxHeartRate: vAvg.rows[0]?.max_heart_rate||0,
          respRate: vAvg.rows[0]?.avg_resp_rate||0, minRespRate: vAvg.rows[0]?.min_resp_rate||0, maxRespRate: vAvg.rows[0]?.max_resp_rate||0,
          temperature: vAvg.rows[0]?.avg_temperature||0, minTemp: vAvg.rows[0]?.min_temperature||0, maxTemp: vAvg.rows[0]?.max_temperature||0,
          spo2: vAvg.rows[0]?.avg_spo2||0, minSpo2: vAvg.rows[0]?.min_spo2||0, maxSpo2: vAvg.rows[0]?.max_spo2||0,
          weight: vAvg.rows[0]?.avg_weight||0, minWeight: vAvg.rows[0]?.min_weight||0, maxWeight: vAvg.rows[0]?.max_weight||0,
          height: vAvg.rows[0]?.avg_height||0, minHeight: vAvg.rows[0]?.min_height||0, maxHeight: vAvg.rows[0]?.max_height||0,
          bmi: vAvg.rows[0]?.avg_bmi||0, minBmi: vAvg.rows[0]?.min_bmi||0, maxBmi: vAvg.rows[0]?.max_bmi||0
        },
        alerts: { highBP: vAvg.rows[0]?.high_bp||0, tachycardia: vAvg.rows[0]?.tachycardia||0, lowSpO2: vAvg.rows[0]?.low_spo2||0 },
        records: vRecords.rows
      },
    });
  } catch (error: any) {
    console.error('Error fetching report data:', error);
    res.status(500).json({ message: 'Failed to generate report data', error: error.message });
  }
};



