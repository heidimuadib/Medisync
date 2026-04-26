import { Request, Response } from 'express';
import { pool } from '../../../config/database.js';
import { socketService } from '../../../services/socket.service.js';
import { sendPushNotification, getBestUserPushToken } from '../notifications/notifications.controller.js';
import { sendAppointmentApprovalEmail } from '../../../services/email.service.js';
import * as doctorService from '../doctor/doctor.service.js';

export const getAllAppointments = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    // Allow both STAFF and ADMIN roles to access appointments
    if (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN') { 
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' }); 
    }

    const { status, dateFrom, dateTo, doctorName, doctorId, doctorUserId, search, showUpcoming, showPast } = req.query;

    let query = `
      SELECT 
        a.id,
        TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as appointment_date,
        a.status,
        a.reason_for_visit,
        a.created_at,
        p.id as patient_id,
        p.first_name as patient_first_name,
        p.middle_name as patient_middle_name,
        p.last_name as patient_last_name,
        p.phone_number as patient_phone,
        p.date_of_birth as patient_date_of_birth,
        p.gender as patient_gender,
        p.address as patient_address,
        p.relationship_to_user as patient_relationship_to_user,
        p.user_id as patient_user_id,
        p.email as patient_email_direct,
        pu.email as patient_email,
        primary_patient.first_name as primary_user_first_name,
        primary_patient.last_name as primary_user_last_name,
        primary_pu.email as primary_user_email,
        primary_patient.phone_number as primary_user_phone,
        primary_patient.address as primary_user_address,
        primary_patient.date_of_birth as primary_user_dob,
        primary_patient.gender as primary_user_gender,
        d.first_name as doctor_first_name,
        d.middle_name as doctor_middle_name,
        d.last_name as doctor_last_name,
        d.specialization as doctor_specialization
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      LEFT JOIN users pu ON p.user_id = pu.id
      LEFT JOIN patients primary_patient ON (
        -- Case 1: Dependent has user_id - find primary by same user_id
        (p.user_id IS NOT NULL AND primary_patient.user_id = p.user_id AND primary_patient.relationship_to_user = 'SELF')
        OR
        -- Case 2: Dependent has NULL user_id (partial patient) - find primary by matching email
        (p.user_id IS NULL AND p.email IS NOT NULL AND primary_patient.email = p.email AND primary_patient.relationship_to_user = 'SELF')
      )
      LEFT JOIN users primary_pu ON primary_patient.user_id = primary_pu.id
      JOIN doctors d ON a.doctor_id = d.id
      WHERE 1=1
    `;

    const queryParams: any[] = [];
    let paramCount = 0;

    // Apply staff assignment filtering (only for STAFF role, not ADMIN/SUPERADMIN)
    if (user.role === 'STAFF') {
      // Look up this staff member's assigned doctor
      const staffResult = await pool.query(
        'SELECT assigned_doctor_id FROM staff WHERE user_id = $1',
        [user.id]
      );
      const staffAssignedDoctorUserId = staffResult.rows[0]?.assigned_doctor_id || null;

      if (staffAssignedDoctorUserId) {
        // Staff is assigned to a specific doctor - only show that doctor's appointments
        paramCount++;
        query += ` AND d.user_id = $${paramCount}`;
        queryParams.push(staffAssignedDoctorUserId);
      }
      // If NOT assigned to a specific doctor, show all (don't add extra filters)
    }

    if (status) {
      paramCount++;
      query += ` AND a.status = $${paramCount}`;
      queryParams.push(status);
    }

    if (dateFrom) {
      paramCount++;
      query += ` AND a.appointment_date >= $${paramCount}`;
      queryParams.push(dateFrom);
    }

    if (dateTo) {
      paramCount++;
      query += ` AND a.appointment_date <= $${paramCount}`;
      queryParams.push(dateTo);
    }

    // Support filtering by doctor ID (from doctors table) or doctor user ID (from users table)
    if (doctorId) {
      paramCount++;
      query += ` AND a.doctor_id = $${paramCount}`;
      queryParams.push(doctorId);
    } else if (doctorUserId) {
      // Convert user ID to doctor ID
      paramCount++;
      query += ` AND d.user_id = $${paramCount}`;
      queryParams.push(doctorUserId);
    } else if (doctorName) {
      paramCount++;
      query += ` AND (d.first_name ILIKE $${paramCount} OR d.last_name ILIKE $${paramCount})`;
      queryParams.push(`%${doctorName}%`);
    }

    if (search) {
      paramCount++;
      query += ` AND (p.first_name ILIKE $${paramCount} OR p.last_name ILIKE $${paramCount} OR p.email ILIKE $${paramCount})`;
      queryParams.push(`%${search}%`);
    }

    query += ` ORDER BY a.appointment_date DESC`;

    const result = await pool.query(query, queryParams);
    
    // For dependents, ensure we have primary patient info - try multiple strategies
    const processedRows = await Promise.all(result.rows.map(async (row: any) => {
      if (!row.patient_relationship_to_user || row.patient_relationship_to_user === 'SELF') {
        return row;
      }

      const needsPrimaryData = !row.primary_user_first_name || !row.primary_user_phone || !row.primary_user_address;
      if (!needsPrimaryData) {
        return row;
      }

      const applyPrimaryRecord = async (primary: any) => {
        if (!primary) return false;

        let primaryEmail = primary.email;
        if (primary.user_id) {
          const userRes = await pool.query('SELECT email FROM users WHERE id = $1 LIMIT 1', [primary.user_id]);
          if (userRes.rowCount && userRes.rowCount > 0) {
            primaryEmail = userRes.rows[0].email;
          }
        }

        row.primary_user_first_name = primary.first_name;
        row.primary_user_last_name = primary.last_name;
        row.primary_user_email = primaryEmail || primary.email;
        row.primary_user_phone = primary.phone_number;
        row.primary_user_address = primary.address;
        row.primary_user_dob = primary.date_of_birth;
        row.primary_user_gender = primary.gender;
        return true;
      };

      // Strategy 1: If dependent has user_id, find primary by user_id
      if (row.patient_user_id) {
        const primaryByUserIdRes = await pool.query(
          `SELECT first_name, last_name, email, phone_number, address, date_of_birth, gender, user_id
             FROM patients
             WHERE user_id = $1 AND relationship_to_user = 'SELF'
             LIMIT 1`,
          [row.patient_user_id]
        );

        if (primaryByUserIdRes.rowCount && primaryByUserIdRes.rowCount > 0) {
          await applyPrimaryRecord(primaryByUserIdRes.rows[0]);
        }
      }

      // Strategy 2: For partial dependents (no user_id), try to locate a primary record
      const needsMoreInfo = !row.primary_user_first_name || !row.primary_user_phone;
      if (needsMoreInfo && !row.patient_user_id) {
        const emailToSearch = row.patient_email || row.patient_email_direct;
        let resolved = false;

        if (emailToSearch) {
          const primaryRes = await pool.query(
            `SELECT first_name, last_name, email, phone_number, address, date_of_birth, gender, user_id
               FROM patients
               WHERE email = $1 AND relationship_to_user = 'SELF'
               LIMIT 1`,
            [emailToSearch]
          );

          if (primaryRes.rowCount && primaryRes.rowCount > 0) {
            resolved = await applyPrimaryRecord(primaryRes.rows[0]);
          }
        }

        if (!resolved && row.created_at) {
          const primaryByTimeRes = await pool.query(
            `SELECT first_name, last_name, email, phone_number, address, date_of_birth, gender, user_id, created_at
               FROM patients
               WHERE user_id IS NULL
                 AND relationship_to_user = 'SELF'
                 AND email IS NOT NULL
                 AND DATE(created_at) = DATE($1)
               ORDER BY created_at DESC
               LIMIT 5`,
            [row.created_at]
          );

          if (primaryByTimeRes.rowCount && primaryByTimeRes.rowCount > 0) {
            resolved = await applyPrimaryRecord(primaryByTimeRes.rows[0]);
          }
        }

        if (!resolved) {
          const anyPrimaryRes = await pool.query(
            `SELECT first_name, last_name, email, phone_number, address, date_of_birth, gender, user_id
               FROM patients
               WHERE user_id IS NULL
                 AND relationship_to_user = 'SELF'
                 AND email IS NOT NULL
               ORDER BY created_at DESC
               LIMIT 1`
          );

          if (anyPrimaryRes.rowCount && anyPrimaryRes.rowCount > 0) {
            await applyPrimaryRecord(anyPrimaryRes.rows[0]);
          }
        }
      }

      return row;
    }));
    
    res.json(processedRows);
  } catch (error: any) {
    console.error('Error fetching appointments:', error);
    res.status(500).json({ message: 'Failed to fetch appointments', error: error.message });
  }
};

export const getAllPatientsForStaff = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN') {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }

    const { search, page = 1, limit = 100 } = req.query;
    const pageNumber = Number(page) || 1;
    const limitNumber = Math.min(Number(limit) || 100, 200);
    const offset = (pageNumber - 1) * limitNumber;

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
        p.updated_at,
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
        (p.user_id IS NOT NULL AND primary_patient.user_id = p.user_id AND primary_patient.relationship_to_user = 'SELF')
        OR
        (p.user_id IS NULL AND p.email IS NOT NULL AND primary_patient.email = p.email AND primary_patient.relationship_to_user = 'SELF')
      )
      LEFT JOIN users primary_pu ON primary_patient.user_id = primary_pu.id
      WHERE 1=1
    `;

    const queryParams: any[] = [];
    let paramIndex = 0;

    if (search && typeof search === 'string' && search.trim()) {
      paramIndex++;
      query += ` AND (
        p.first_name ILIKE $${paramIndex} OR
        p.last_name ILIKE $${paramIndex} OR
        p.middle_name ILIKE $${paramIndex} OR
        COALESCE(pu.email, p.email) ILIKE $${paramIndex} OR
        p.phone_number ILIKE $${paramIndex}
      )`;
      queryParams.push(`%${search.trim()}%`);
    }

    query += `
      ORDER BY p.relationship_to_user = 'SELF' DESC, p.first_name ASC, p.last_name ASC
      LIMIT $${paramIndex + 1} OFFSET $${paramIndex + 2}
    `;
    queryParams.push(limitNumber, offset);

    const result = await pool.query(query, queryParams);

    let countQuery = `
      SELECT COUNT(*) as total
      FROM patients p
      LEFT JOIN users pu ON p.user_id = pu.id
      WHERE 1=1
    `;
    const countParams: any[] = [];
    let countIndex = 0;

    if (search && typeof search === 'string' && search.trim()) {
      countIndex++;
      countQuery += ` AND (
        p.first_name ILIKE $${countIndex} OR
        p.last_name ILIKE $${countIndex} OR
        p.middle_name ILIKE $${countIndex} OR
        COALESCE(pu.email, p.email) ILIKE $${countIndex} OR
        p.phone_number ILIKE $${countIndex}
      )`;
      countParams.push(`%${search.trim()}%`);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0]?.total ?? '0', 10);

    const processedRows = await Promise.all(result.rows.map(async (row: any) => {
      if (
        row.relationship_to_user &&
        row.relationship_to_user !== 'SELF' &&
        (!row.primary_first_name || !row.primary_email)
      ) {
        const applyPrimary = async (primary: any) => {
          if (!primary) return;
          let primaryEmail = primary.email;
          if (primary.user_id) {
            const userRes = await pool.query('SELECT email FROM users WHERE id = $1 LIMIT 1', [primary.user_id]);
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
        };

        if (row.patient_user_id) {
          const primaryRes = await pool.query(
            `SELECT first_name, last_name, email, phone_number, address, date_of_birth, gender, user_id
             FROM patients
             WHERE user_id = $1 AND relationship_to_user = 'SELF'
             LIMIT 1`,
            [row.patient_user_id]
          );
          if (primaryRes.rowCount && primaryRes.rowCount > 0) {
            await applyPrimary(primaryRes.rows[0]);
          }
        } else if (row.patient_email_direct || row.patient_email) {
          const emailToSearch = row.patient_email || row.patient_email_direct;
          const primaryRes = await pool.query(
            `SELECT first_name, last_name, email, phone_number, address, date_of_birth, gender, user_id
             FROM patients
             WHERE email = $1 AND relationship_to_user = 'SELF'
             LIMIT 1`,
            [emailToSearch]
          );
          if (primaryRes.rowCount && primaryRes.rowCount > 0) {
            await applyPrimary(primaryRes.rows[0]);
          }
        }

        // Additional fallbacks for partial dependents (NULL user_id and often no email)
        if (!row.primary_first_name) {
          // Strategy: created-at day heuristic similar to queue/doctor flows
          if (!row.patient_user_id && row.created_at) {
            const primaryByTimeRes = await pool.query(
              `SELECT first_name, last_name, email, phone_number, address, date_of_birth, gender, user_id
               FROM patients
               WHERE user_id IS NULL
                 AND relationship_to_user = 'SELF'
                 AND email IS NOT NULL
                 AND DATE(created_at) = DATE($1)
               ORDER BY created_at DESC
               LIMIT 5`,
              [row.created_at]
            );
            if (primaryByTimeRes.rowCount && primaryByTimeRes.rowCount > 0) {
              await applyPrimary(primaryByTimeRes.rows[0]);
            }
          }

          // Last resort: pick any recent primary with email (best-effort association for display purposes)
          if (!row.primary_first_name) {
            const anyPrimaryRes = await pool.query(
              `SELECT first_name, last_name, email, phone_number, address, date_of_birth, gender, user_id
               FROM patients
               WHERE user_id IS NULL
                 AND relationship_to_user = 'SELF'
                 AND email IS NOT NULL
               ORDER BY created_at DESC
               LIMIT 1`
            );
            if (anyPrimaryRes.rowCount && anyPrimaryRes.rowCount > 0) {
              await applyPrimary(anyPrimaryRes.rows[0]);
            }
          }
        }
      }

      return row;
    }));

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
      primaryPatient: (row.primary_first_name || row.primary_last_name || row.primary_email || row.primary_email_direct || row.primary_phone)
        ? {
            firstName: row.primary_first_name,
            lastName: row.primary_last_name,
            email: row.primary_email || row.primary_email_direct || null,
            phoneNumber: row.primary_phone,
            address: row.primary_address,
            dateOfBirth: row.primary_date_of_birth,
            gender: row.primary_gender,
          }
        : undefined,
      userCreatedAt: row.user_created_at,
      isActive: row.is_active,
      profileCompleted: row.profile_completed,
      fullName: `${row.first_name || ''}${row.middle_name ? ` ${row.middle_name}` : ''} ${row.last_name || ''}`.trim(),
    }));

    return res.status(200).json({
      patients,
      pagination: {
        page: pageNumber,
        limit: limitNumber,
        total,
        totalPages: limitNumber > 0 ? Math.ceil(total / limitNumber) : 1,
      },
    });
  } catch (error: any) {
    console.error('Error fetching patients for staff:', error);
    return res.status(500).json({ message: 'Failed to fetch patients', error: error.message });
  }
};

// Create patient vitals by staff
export const createPatientVitalsByStaff = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (!user || (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN')) {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }

    const { patientId } = req.params as { patientId: string };
    if (!patientId) return res.status(400).json({ message: 'patientId is required' });

    const {
      weight_kg,
      height_cm,
      systolic_bp,
      diastolic_bp,
      temperature_c,
      heart_rate_bpm,
      respiratory_rate_bpm,
      oxygen_saturation_pct,
      pain_scale,
      blood_glucose,
      notes,
    } = req.body || {};

    // At least one measurement or note should be present
    const anyProvided = [
      weight_kg,
      height_cm,
      systolic_bp,
      diastolic_bp,
      temperature_c,
      heart_rate_bpm,
      respiratory_rate_bpm,
      oxygen_saturation_pct,
      pain_scale,
      blood_glucose,
      notes,
    ].some(v => v !== undefined && v !== null && `${v}`.toString().trim() !== '');

    if (!anyProvided) {
      return res.status(400).json({ message: 'Provide at least one vital measurement or notes.' });
    }

    // Insert with safe numeric parsing (allow nulls)
    const toNullableNumber = (v: any) => {
      if (v === undefined || v === null) return null;
      const s = `${v}`.toString().trim();
      if (s === '') return null;
      const n = Number(s);
      return Number.isNaN(n) ? null : n;
    };
    const result = await pool.query(
      `INSERT INTO patient_vitals (
         patient_id,
         recorded_by_user_id,
         weight_kg,
         height_cm,
         systolic_bp,
         diastolic_bp,
         temperature_c,
         heart_rate_bpm,
         respiratory_rate_bpm,
         oxygen_saturation_pct,
         pain_scale,
         blood_glucose,
         notes,
         recorded_at,
         created_at,
         updated_at
       ) VALUES (
         $1, $2,
         $3, $4, $5, $6, $7, $8, $9, $10,
         $11, $12, $13,
         NOW(), NOW(), NOW()
       ) RETURNING *`,
      [
        patientId,
        user.id,
        toNullableNumber(weight_kg),
        toNullableNumber(height_cm),
        toNullableNumber(systolic_bp),
        toNullableNumber(diastolic_bp),
        toNullableNumber(temperature_c),
        toNullableNumber(heart_rate_bpm),
        toNullableNumber(respiratory_rate_bpm),
        toNullableNumber(oxygen_saturation_pct),
        toNullableNumber(pain_scale),
        toNullableNumber(blood_glucose),
        typeof notes === 'string' && notes.trim() !== '' ? notes.trim() : null,
      ]
    );

    const row = result.rows[0];

    // Broadcast update via Socket.IO
    try {
      const { socketService } = await import('../../../services/socket.service.js');
      socketService.broadcastVitalsRecorded(patientId, {
        ...row,
        ts: Date.now()
      });
    } catch (error) {
      console.error('[Socket] Failed to broadcast vitals recorded:', error);
    }

    return res.status(201).json({
      success: true,
      vitals: row,
    });
  } catch (error: any) {
    console.error('Error creating patient vitals:', error);
    return res.status(500).json({ message: 'Failed to create patient vitals', error: error.message });
  }
};

// Get latest patient vitals (staff)
export const getLatestPatientVitalsForStaff = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (!user || (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'DOCTOR' && user.role !== 'SUPERADMIN')) {
      return res.status(403).json({ message: 'Access denied.' });
    }
    const { patientId } = req.params as { patientId: string };
    if (!patientId) return res.status(400).json({ message: 'patientId is required' });

    const result = await pool.query(
      `SELECT * FROM latest_patient_vitals WHERE patient_id = $1 LIMIT 1`,
      [patientId]
    );
    if ((result.rowCount || 0) > 0) {
      return res.json({ vitals: result.rows[0] });
    }

    // Fallback: try to locate an equivalent patient by user linkage or email (handles duplicates/partial records)
    try {
      const infoRes = await pool.query(
        `SELECT user_id, email, relationship_to_user FROM patients WHERE id = $1 LIMIT 1`,
        [patientId]
      );

      if ((infoRes.rowCount || 0) > 0) {
        const { user_id, email } = infoRes.rows[0];
        let altPatientId: string | null = null;

        if (user_id) {
          // Prefer SELF, otherwise most recent record for the same user
          const altRes = await pool.query(
            `SELECT id FROM patients 
             WHERE user_id = $1 
             ORDER BY (relationship_to_user = 'SELF') DESC, created_at DESC 
             LIMIT 1`,
            [user_id]
          );
          if ((altRes.rowCount || 0) > 0) {
            altPatientId = altRes.rows[0].id;
          }
        } else if (email) {
          const altRes = await pool.query(
            `SELECT id FROM patients 
             WHERE email = $1 
             ORDER BY (relationship_to_user = 'SELF') DESC, created_at DESC 
             LIMIT 1`,
            [email]
          );
          if ((altRes.rowCount || 0) > 0) {
            altPatientId = altRes.rows[0].id;
          }
        }

        if (altPatientId && altPatientId !== patientId) {
          const altVitals = await pool.query(
            `SELECT * FROM latest_patient_vitals WHERE patient_id = $1 LIMIT 1`,
            [altPatientId]
          );
          if ((altVitals.rowCount || 0) > 0) {
            return res.json({ vitals: altVitals.rows[0] });
          }
        }
      }
    } catch (fallbackErr) {
      // Silent fallback; return null below
    }

    return res.json({ vitals: null });
  } catch (error: any) {
    console.error('Error fetching latest vitals:', error);
    return res.status(500).json({ message: 'Failed to fetch latest vitals', error: error.message });
  }
};

export const getPatientVitalsHistoryForStaff = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (!user || (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN' && user.role !== 'DOCTOR')) {
      return res.status(403).json({ message: 'Access denied. Staff, Admin, or Doctor role required.' });
    }

    const { patientId } = req.params as { patientId: string };
    if (!patientId) {
      return res.status(400).json({ message: 'patientId is required' });
    }

    const getVitals = async (ids: string[]) => {
      if (ids.length === 0) return { rowCount: 0, rows: [] };
      const placeholders = ids.map((_, i) => `$${i + 1}`).join(',');
      return await pool.query(
        `SELECT 
           pv.id, pv.patient_id, pv.recorded_by_user_id, pv.weight_kg, pv.height_cm,
           pv.systolic_bp, pv.diastolic_bp, pv.temperature_c, pv.heart_rate_bpm,
           pv.respiratory_rate_bpm, pv.oxygen_saturation_pct, pv.pain_scale,
           pv.blood_glucose, pv.notes, pv.recorded_at, pv.created_at, pv.updated_at,
           s.first_name AS recorded_by_first_name, s.last_name AS recorded_by_last_name,
           u.role AS recorded_by_role
         FROM patient_vitals pv
         LEFT JOIN users u ON pv.recorded_by_user_id = u.id
         LEFT JOIN staff s ON u.id = s.user_id
         WHERE pv.patient_id IN (${placeholders})
         ORDER BY pv.recorded_at DESC NULLS LAST, pv.created_at DESC`,
        ids
      );
    };

    let result = await getVitals([patientId]);

    if (result.rowCount === 0) {
      // Aggressive fallback logic to find any alias records for this person
      try {
        const infoRes = await pool.query(
          `SELECT user_id, email, first_name, last_name, date_of_birth FROM patients WHERE id = $1 LIMIT 1`,
          [patientId]
        );

        if ((infoRes.rowCount || 0) > 0) {
          const { user_id, email, first_name, last_name, date_of_birth } = infoRes.rows[0];
          
          let aliasQuery = `SELECT id FROM patients WHERE id != $1 AND (`;
          const aliasParams: any[] = [patientId];
          let conditions = [];

          if (user_id) {
            aliasParams.push(user_id);
            conditions.push(`user_id = $${aliasParams.length}`);
          }
          if (email) {
            aliasParams.push(email);
            conditions.push(`email = $${aliasParams.length}`);
          }
          if (first_name && last_name) {
            aliasParams.push(first_name, last_name);
            let nameCond = `(first_name = $${aliasParams.length - 1} AND last_name = $${aliasParams.length})`;
            if (date_of_birth) {
              aliasParams.push(date_of_birth);
              nameCond += ` AND date_of_birth = $${aliasParams.length}`;
            }
            conditions.push(nameCond);
          }

          if (conditions.length > 0) {
            aliasQuery += conditions.join(' OR ') + `)`;
            const aliasRes = await pool.query(aliasQuery, aliasParams);
            
            if (aliasRes.rowCount && aliasRes.rowCount > 0) {
              const aliasIds = aliasRes.rows.map(r => r.id);
              result = await getVitals(aliasIds);
            }
          }
        }
      } catch (fallbackErr) {
        console.error('Fallback error:', fallbackErr);
      }
    }

    return res.json({ vitals: result.rows || [] });
  } catch (error: any) {
    console.error('Error fetching patient vitals history:', error);
    return res.status(500).json({ message: 'Failed to fetch patient vitals history', error: error.message });
  }
};

export const getAllQueueData = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    // Allow both STAFF and ADMIN roles to access queue data
    if (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN') {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }

    let query = `
      SELECT 
        q.id,
        q.queue_type,
        q.appointment_id,
        q.patient_id,
        q.doctor_id,
        q.queue_number,
        q.status,
        q.reason_for_visit,
        q.check_in_time,
        q.consultation_start_time,
        q.consultation_end_time,
        q.handled_by_staff_id,
        q.created_by_staff_id,
        q.created_at,
        q.updated_at,
        p.first_name as patient_first_name,
        p.middle_name as patient_middle_name,
        p.last_name as patient_last_name,
        p.phone_number as patient_phone,
        COALESCE(pu.email, p.email) as patient_email,
        p.date_of_birth as patient_dob,
        p.gender as patient_gender,
        p.address as patient_address,
        d.first_name as doctor_first_name,
        d.middle_name as doctor_middle_name,
        d.last_name as doctor_last_name,
        d.specialization as doctor_specialization
      FROM queue q
      LEFT JOIN patients p ON q.patient_id = p.id
      LEFT JOIN users pu ON p.user_id = pu.id
      LEFT JOIN doctors d ON q.doctor_id = d.id
      WHERE DATE(q.created_at) = CURRENT_DATE
    `;

    const queryParams: any[] = [];
    let paramCount = 0;

    // Apply staff assignment filtering (only for STAFF role, not ADMIN/SUPERADMIN)
    if (user.role === 'STAFF') {
      // Look up this staff member's assigned doctor
      const staffResult = await pool.query(
        'SELECT assigned_doctor_id FROM staff WHERE user_id = $1',
        [user.id]
      );
      const staffAssignedDoctorUserId = staffResult.rows[0]?.assigned_doctor_id || null;

      if (staffAssignedDoctorUserId) {
        // Staff is assigned to a specific doctor - only show that doctor's queue entries
        paramCount++;
        query += ` AND d.user_id = $${paramCount}`;
        queryParams.push(staffAssignedDoctorUserId);
      } else {
        // General staff (unassigned) - show queue entries for doctors with NO assigned staff
        query += ` AND NOT EXISTS (
          SELECT 1 FROM staff s
          WHERE s.assigned_doctor_id = d.user_id
          AND s.assigned_doctor_id IS NOT NULL
        )`;
      }
    }

    query += ` ORDER BY q.created_at DESC`;

    const result = await pool.query(query, queryParams);
    res.json(result.rows);
  } catch (error: any) {
    console.error('Error fetching queue data:', error);
    res.status(500).json({ message: 'Failed to fetch queue data', error: error.message });
  }
};


export const updateAppointmentStatus = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    // Allow both STAFF and ADMIN roles to update appointment status
    if (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN') {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }

    const { id } = req.params;
    const { status, reason } = req.body;
    console.log('🔄 [STAFF] updateAppointmentStatus:', { id, status, reason, userRole: user.role });

    // Check staff authorization for this appointment (only for STAFF role)
    if (user.role === 'STAFF') {
      // Get the doctor's user_id for this appointment
      const appointmentCheck = await pool.query(`
        SELECT d.user_id as doctor_user_id
        FROM appointments a
        JOIN doctors d ON a.doctor_id = d.id
        WHERE a.id = $1
      `, [id]);

      if (appointmentCheck.rowCount === 0) {
        return res.status(404).json({ message: 'Appointment not found' });
      }

      const doctorUserId = appointmentCheck.rows[0].doctor_user_id;

      // Check if staff is assigned to a specific doctor
      const staffResult = await pool.query(
        'SELECT assigned_doctor_id FROM staff WHERE user_id = $1',
        [user.id]
      );
      const staffAssignedDoctorUserId = staffResult.rows[0]?.assigned_doctor_id || null;

      if (staffAssignedDoctorUserId) {
        // Staff is assigned to a specific doctor - can only handle that doctor's appointments
        if (staffAssignedDoctorUserId !== doctorUserId) {
          return res.status(403).json({ message: 'You are not authorized to handle this doctor\'s appointments' });
        }
      } else {
        // General staff - can only handle doctors with NO assigned staff
        const hasAssignedStaff = await pool.query(
          'SELECT 1 FROM staff WHERE assigned_doctor_id = $1 LIMIT 1',
          [doctorUserId]
        );
        if (hasAssignedStaff.rowCount && hasAssignedStaff.rowCount > 0) {
          return res.status(403).json({ message: 'This doctor has assigned staff. You cannot handle their appointments.' });
        }
      }
    }

    // Build the update query dynamically
    // Use separate parameters for status to avoid "inconsistent types deduced" error ($1 vs $2)
    let updateQuery = `
      UPDATE appointments 
      SET status = $1, 
          was_approved = CASE WHEN ($2)::text = 'APPROVED' THEN TRUE ELSE was_approved END, 
          updated_at = NOW()`;
    
    let queryParams: any[] = [status, status];
    let paramCount = 2;

    // Add reason to notes if provided
    if (reason && reason.trim()) {
      paramCount++;
      updateQuery += `, notes = COALESCE(notes, '') || $${paramCount}`;
      queryParams.push(`\nRejection reason: ${reason.trim()}`);
    }

    paramCount++;
    updateQuery += ` WHERE id = $${paramCount} RETURNING *`;
    queryParams.push(id);

    console.log('📝 Executing update:', { query: updateQuery, params: queryParams });
    const result = await pool.query(updateQuery, queryParams);

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    // Get patient and doctor user_ids for socket notifications, plus email and appointment details
    let fullQuery;
    try {
      fullQuery = await pool.query(`
        SELECT 
          a.*,
          a.appointment_date,
          a.reason_for_visit,
          p.user_id as patient_user_id,
          p.first_name as patient_first_name,
          p.last_name as patient_last_name,
          p.email as patient_email_direct,
          p.relationship_to_user,
          pu.email as patient_email_from_user,
          d.user_id as doctor_user_id,
          d.first_name as doctor_first_name,
          d.middle_name as doctor_middle_name,
          d.last_name as doctor_last_name,
          d.specialization as doctor_specialization,
          -- For dependents, get primary patient email
          primary_patient.first_name as primary_first_name,
          primary_patient.last_name as primary_last_name,
          primary_patient.email as primary_email_direct,
          primary_pu.email as primary_email_from_user
        FROM appointments a
        JOIN patients p ON a.patient_id = p.id
        LEFT JOIN users pu ON p.user_id = pu.id
        JOIN doctors d ON a.doctor_id = d.id
        LEFT JOIN patients primary_patient ON (
          (p.relationship_to_user != 'SELF' AND p.user_id IS NOT NULL AND primary_patient.user_id = p.user_id AND primary_patient.relationship_to_user = 'SELF')
          OR
          (p.relationship_to_user != 'SELF' AND p.user_id IS NULL AND p.email IS NOT NULL AND primary_patient.email = p.email AND primary_patient.relationship_to_user = 'SELF')
          OR
          (p.relationship_to_user = 'SELF' AND primary_patient.id = p.id)
        )
        LEFT JOIN users primary_pu ON primary_patient.user_id = primary_pu.id
        WHERE a.id = $1
      `, [id]);
    } catch (queryError: any) {
      console.error('Error fetching appointment details for notifications:', queryError);
      // Continue without email/notifications if query fails
      fullQuery = { rows: [] };
    }

    if (fullQuery.rows.length > 0 && (global as any).io) {
      try {
        const full = fullQuery.rows[0];
        const io = (global as any).io;
        
        // Notify patient
        if (full.patient_user_id) {
          io.to(`appointment:patient:${full.patient_user_id}`).emit('appointment:updated', { appointment: full });
        }
        // Notify doctor
        if (full.doctor_user_id) {
          io.to(`appointment:doctor:${full.doctor_user_id}`).emit('appointment:updated', { appointment: full });
        }
        // Staff only room broadcast
        io.to('staff:all').emit('appointment:updated', { appointment: full });
      } catch (socketError: any) {
        console.error('Error sending socket notifications:', socketError);
      }
    }

    // After updating appointment status
    if (status === 'APPROVED') {
      try {
        const { autoJoinQueueIfToday } = await import('../queue/queue.service.js');
        await autoJoinQueueIfToday(id);
      } catch (autoJoinError: any) {
        // Log error but don't fail the request
        console.error('Auto-join failed but continuing:', autoJoinError);
      }

      // Send approval email notification (non-blocking)
      if (fullQuery.rows.length > 0) {
        // Use setTimeout to make this truly async and not block the response
        setImmediate(async () => {
          try {
            const appointment = fullQuery.rows[0];
            
            // Determine patient email and name
            let patientEmail: string | null = null;
            let patientFirstName: string = '';
            
            if (appointment.relationship_to_user && appointment.relationship_to_user !== 'SELF') {
              // This is a dependent - use primary patient's email
              patientEmail = appointment.primary_email_from_user || appointment.primary_email_direct;
              patientFirstName = appointment.primary_first_name || appointment.patient_first_name || 'Patient';
            } else {
              // This is the primary patient
              patientEmail = appointment.patient_email_from_user || appointment.patient_email_direct;
              patientFirstName = appointment.patient_first_name || 'Patient';
            }

            // Build notification data
            const doctorName = `${appointment.doctor_first_name || ''} ${appointment.doctor_middle_name || ''} ${appointment.doctor_last_name || ''}`.trim();
            const appointmentDate = appointment.appointment_date;
            const appointmentTime: string | null = null;
            const doctorSpecialization = appointment.doctor_specialization;
            const reasonForVisit = appointment.reason_for_visit;

            // Send email if we have an email address
            if (patientEmail) {
              try {
                const emailSent = await sendAppointmentApprovalEmail(
                  patientEmail,
                  patientFirstName,
                  appointmentDate,
                  appointmentTime,
                  doctorName,
                  doctorSpecialization,
                  reasonForVisit
                );

                if (!emailSent) {
                  console.error(`Failed to send approval email to ${patientEmail} for appointment ${id}`);
                }
              } catch (emailError: any) {
                console.error('Error sending approval email:', emailError);
              }
            }

            // Always send push notification and store bell notification
            console.log(`[APPROVAL] Processing notifications for appointment ${id}, patient_user_id: ${appointment.patient_user_id}`);
            if (appointment.patient_user_id) {
              try {
                // Emit socket event for real-time bell notification (like queueing does)
                const io = (global as any).io;
                if (io) {
                  io.to(`queue:patient:${appointment.patient_user_id}`).emit('appointment:approved', {
                    appointmentId: id,
                    doctorName: doctorName,
                    appointmentDate: appointmentDate,
                    message: `Your appointment has been approved by Dr. ${doctorName}. Date: ${appointmentDate}`
                  });
                  console.log(`[APPROVAL] Socket event emitted to patient ${appointment.patient_user_id}`);
                }

                const pushSent = await sendPushNotification(
                  appointment.patient_user_id,
                  'Appointment Approved! 📅',
                  `Your appointment has been approved by Dr. ${doctorName}. Date: ${appointmentDate}`,
                  { 
                    type: 'appointment_approved',
                    appointmentId: id,
                    doctorName: doctorName,
                    appointmentDate: appointmentDate
                  },
                  'APPOINTMENT_UPDATE'
                );
                
                if (pushSent) {
                  console.log(`[APPROVAL] Push notification sent to patient ${appointment.patient_user_id}`);
                } else {
                  // No push token - still store in-app notification (bell icon)
                  console.log(`[APPROVAL] No push token, storing bell notification for patient ${appointment.patient_user_id}`);
                  await pool.query(
                    `INSERT INTO notifications (user_id, notification_type, title, message, created_at, updated_at) 
                     VALUES ($1, $2, $3, $4, NOW(), NOW())`,
                    [appointment.patient_user_id, 'APPOINTMENT_UPDATE', 'Appointment Approved! 📅', `Your appointment has been approved by Dr. ${doctorName}. Date: ${appointmentDate}`]
                  );
                }
              } catch (pushError: any) {
                console.error('Error sending push notification for appointment approval:', pushError);
              }
            }
          } catch (error: any) {
            console.error('Error in notification process:', error);
          }
        });
      }
    } else if (status === 'CANCELLED') {
      try {
        const { removeFromQueueIfCancelled } = await import('../queue/queue.service.js');
        await removeFromQueueIfCancelled(id);
      } catch (error: any) {
        console.error('⚠️ Error removing from queue:', error);
      }
    }
    
    // Send response with full context
    if (fullQuery.rows.length > 0) {
      const appointment = fullQuery.rows[0];
      const richAppointment = {
        ...appointment,
        patient: {
          id: appointment.patient_id,
          firstName: appointment.patient_first_name,
          lastName: appointment.patient_last_name,
          userId: appointment.patient_user_id,
          email: appointment.patient_email_from_user || appointment.patient_email_direct,
          phoneNumber: appointment.patient_phone,
          dateOfBirth: appointment.patient_date_of_birth,
          gender: appointment.patient_gender,
          address: appointment.patient_address,
          relationshipToUser: appointment.relationship_to_user
        },
        doctor: {
          id: appointment.doctor_id,
          firstName: appointment.doctor_first_name,
          lastName: appointment.doctor_last_name,
          userId: appointment.doctor_user_id,
          specialization: appointment.doctor_specialization
        }
      };
      res.json(richAppointment);
    } else {
      res.json(result.rows[0]);
    }
  } catch (error: any) {
    console.error('Error updating appointment status:', error);
    res.status(500).json({ message: 'Failed to update appointment status', error: error.message });
  }
};

// Reschedule appointment by staff
export const rescheduleAppointmentByStaff = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN') {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }

    const { id } = req.params;
    const { appointmentDate, newDate } = req.body;
    const targetDate = appointmentDate || newDate;

    if (!targetDate) {
      return res.status(400).json({ message: 'New date is required' });
    }

    // Check staff authorization (same logic as updateAppointmentStatus)
    if (user.role === 'STAFF') {
      const appointmentCheck = await pool.query(`
        SELECT d.user_id as doctor_user_id, a.patient_id
        FROM appointments a
        JOIN doctors d ON a.doctor_id = d.id
        WHERE a.id = $1
      `, [id]);

      if (appointmentCheck.rowCount === 0) {
        return res.status(404).json({ message: 'Appointment not found' });
      }

      const doctorUserId = appointmentCheck.rows[0].doctor_user_id;

      const staffResult = await pool.query(
        'SELECT assigned_doctor_id FROM staff WHERE user_id = $1',
        [user.id]
      );
      const staffAssignedDoctorUserId = staffResult.rows[0]?.assigned_doctor_id || null;

      if (staffAssignedDoctorUserId && staffAssignedDoctorUserId !== doctorUserId) {
        return res.status(403).json({ message: 'You are not authorized to handle this doctor\'s appointments' });
      }
    }

    // Conflict check for the same patient on the new date
    const patientInfo = await pool.query('SELECT patient_id FROM appointments WHERE id = $1', [id]);
    const patientId = patientInfo.rows[0]?.patient_id;

    if (patientId) {
      const conflict = await pool.query(
        `SELECT 1 FROM appointments 
         WHERE patient_id = $1 AND appointment_date = $2::date AND id != $3
           AND status NOT IN ('CANCELLED', 'REJECTED')
         LIMIT 1`,
        [patientId, targetDate, id]
      );
      if (conflict.rowCount && conflict.rowCount > 0) {
        return res.status(400).json({ message: `Patient already has an appointment on ${targetDate}.` });
      }
    }

    const result = await pool.query(
      `UPDATE appointments 
       SET appointment_date = $1::date, 
           status = 'APPROVED', -- Staff rescheduling usually means it's approved for the new date
           updated_at = NOW() 
       WHERE id = $2
       RETURNING *`,
      [targetDate, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    // Notify via socket
    const io = (global as any).io;
    if (io) {
      const fullQuery = await pool.query(`
        SELECT 
          a.*,
          p.user_id as patient_user_id,
          d.user_id as doctor_user_id
        FROM appointments a
        JOIN patients p ON a.patient_id = p.id
        JOIN doctors d ON a.doctor_id = d.id
        WHERE a.id = $1
      `, [id]);
      
      if (fullQuery.rows.length > 0) {
        const full = fullQuery.rows[0];
        if (full.patient_user_id) io.to(`appointment:patient:${full.patient_user_id}`).emit('appointment:updated', { appointment: full });
        if (full.doctor_user_id) io.to(`appointment:doctor:${full.doctor_user_id}`).emit('appointment:updated', { appointment: full });
        io.to('staff:all').emit('appointment:updated', { appointment: full });
      }
    }

    res.json({ message: 'Appointment rescheduled successfully', appointment: result.rows[0] });
  } catch (error: any) {
    console.error('Error rescheduling appointment by staff:', error);
    res.status(500).json({ message: 'Failed to reschedule appointment', error: error.message });
  }
};

// Create appointment by staff (auto-approve + realtime emit)
export const createAppointmentByStaff = async (req: Request, res: Response) => {
    const { user } = req as any;
    // Allow both STAFF and ADMIN roles to create appointments
    if (!user || (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN')) {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }

    // New multi-form support: accept both primary and dependent blocks
    let {
      patientEmail,
      target, // 'SELF' or 'DEPENDENT'
      // Primary info (minimum for both flows)
      primary_first_name,
      primary_middle_name,
      primary_last_name,
      primary_phone,
      primary_gender,
      primary_dob,
      primary_address,
      // Dependent info (only for DEPENDENT flow)
      dependent_first_name,
      dependent_middle_name,
      dependent_last_name,
      dependent_gender,
      dependent_dob,
      dependent_relationship,
      dependent_phone,
      dependent_address,
      // Appointment info
      doctorUserId,
      doctorId,
      appointmentDate,
      reasonForVisit,
      existingPatientId
    } = req.body || {};

    try {
      console.log('📝 [STAFF] createAppointmentByStaff body:', {
        patientEmail,
        existingPatientId,
        target,
        primary_first_name,
        primary_last_name,
        primary_dob
      });

      // Validation: Either (email OR existingPatientId OR new patient names) must be present, plus basic appointment info.
      const hasPatientIdentity = (patientEmail && patientEmail.includes('@')) || existingPatientId || (primary_first_name && primary_last_name);
      
      if (!hasPatientIdentity || !target || !appointmentDate || (!doctorUserId && !doctorId)) {
        console.error('❌ [STAFF] Missing fields validation failed', {
          hasPatientIdentity,
          target,
          appointmentDate,
          doctorUserId,
          doctorId
        });
        return res.status(400).json({ 
          message: 'Missing required fields',
          details: { patientEmail, existingPatientId, hasNames: !!(primary_first_name && primary_last_name), target, appointmentDate, doctorId }
        });
      }

    // Check staff authorization for this doctor (only for STAFF role)
    if (user.role === 'STAFF') {
      // Resolve the doctor's user_id
      let targetDoctorUserId = doctorUserId;
      if (!targetDoctorUserId && doctorId) {
        const docRes = await pool.query('SELECT user_id FROM doctors WHERE id = $1', [doctorId]);
        targetDoctorUserId = docRes.rows[0]?.user_id;
      }

      if (targetDoctorUserId) {
        // Check if staff is assigned to a specific doctor
        const staffResult = await pool.query(
          'SELECT assigned_doctor_id FROM staff WHERE user_id = $1',
          [user.id]
        );
        const staffAssignedDoctorUserId = staffResult.rows[0]?.assigned_doctor_id || null;

        if (staffAssignedDoctorUserId) {
          // Staff is assigned to a specific doctor - can only create appointments for that doctor
          if (staffAssignedDoctorUserId !== targetDoctorUserId) {
            return res.status(403).json({ message: 'You are not authorized to create appointments for this doctor' });
          }
        } else {
          // General staff - can only create appointments for doctors with NO assigned staff
          const hasAssignedStaff = await pool.query(
            'SELECT 1 FROM staff WHERE assigned_doctor_id = $1 LIMIT 1',
            [targetDoctorUserId]
          );
          if (hasAssignedStaff.rowCount && hasAssignedStaff.rowCount > 0) {
            return res.status(403).json({ message: 'This doctor has assigned staff. You cannot create appointments for them.' });
          }
        }
      }
    }

    // 1. Resolve Primary Patient ID
    let primaryPatientId: string | null = null;
    let patientUserId: string | null = null;

    // A. Priority: Resolve by email if provided
    if (patientEmail && patientEmail.includes('@')) {
      console.log('🔍 [STAFF] Resolving by email:', patientEmail);
      const userRes = await pool.query(
        `SELECT u.id, p.id as patient_id 
         FROM users u 
         LEFT JOIN patients p ON u.id = p.user_id AND p.relationship_to_user = 'SELF'
         WHERE u.email ILIKE $1 LIMIT 1`,
        [patientEmail]
      );

      if (userRes.rowCount > 0) {
        patientUserId = userRes.rows[0].id;
        primaryPatientId = userRes.rows[0].patient_id;
        console.log('✅ [STAFF] Found existing user/patient by email:', { patientUserId, primaryPatientId });
      }
    }

    // B. Secondary: Resolve by existingPatientId if provided (Walk-ins/Name matches)
    if (!primaryPatientId && existingPatientId) {
      console.log('🔍 [STAFF] Resolving by existingPatientId:', existingPatientId);
      const existingRes = await pool.query(
        `SELECT * FROM patients WHERE id = $1 LIMIT 1`,
        [existingPatientId]
      );
      
      if (existingRes.rowCount > 0) {
        primaryPatientId = existingRes.rows[0].id;
        patientUserId = existingRes.rows[0].user_id;
        console.log('✅ [STAFF] Found existing patient by ID:', primaryPatientId);
        
        // If it's a SELF appointment, prime the primary fields if they weren't fully provided
        if (target === 'SELF') {
          primary_first_name = primary_first_name || existingRes.rows[0].first_name;
          primary_last_name = primary_last_name || existingRes.rows[0].last_name;
          primary_phone = primary_phone || existingRes.rows[0].phone_number;
          primary_gender = primary_gender || existingRes.rows[0].gender;
          primary_dob = primary_dob || existingRes.rows[0].date_of_birth;
          primary_address = primary_address || existingRes.rows[0].address;
        }
      } else {
        console.warn('⚠️ [STAFF] existingPatientId provided but not found in DB:', existingPatientId);
      }
    }

    // C. Tertiary/Robust: De-duplication fallback (Resolve by Name + DOB)
    if (!primaryPatientId && primary_first_name && primary_last_name && primary_dob) {
      console.log('🔍 [STAFF] Running robust de-duplication fallback (Name+DOB):', { primary_first_name, primary_last_name, primary_dob });
      const dedupeRes = await pool.query(
        `SELECT id, user_id FROM patients 
         WHERE LOWER(first_name) = LOWER($1) 
         AND LOWER(last_name) = LOWER($2) 
         AND date_of_birth = $3 
         LIMIT 1`,
        [primary_first_name.trim(), primary_last_name.trim(), primary_dob]
      );
      
      if (dedupeRes.rowCount > 0) {
        primaryPatientId = dedupeRes.rows[0].id;
        patientUserId = dedupeRes.rows[0].user_id;
        console.log('💎 [STAFF] Robust de-duplication matched existing record:', primaryPatientId);
      }
    }

    // 2. Check or create the primary (SELF) patient for this user
    if (patientUserId) {
      // User exists - check for existing primary patient
      const selfRes = await pool.query(
        `SELECT id FROM patients WHERE user_id = $1 AND relationship_to_user = 'SELF' LIMIT 1`,
        [patientUserId]
      );
      if ((selfRes?.rowCount || 0) > 0) {
        primaryPatientId = selfRes.rows[0].id;
        // Optionally update guardian/primary info (merge/patch)
            await pool.query(
          `UPDATE patients SET first_name = COALESCE(first_name, $1), middle_name = COALESCE(middle_name, $2), last_name = COALESCE(last_name, $3), phone_number = COALESCE(phone_number, $4), gender = COALESCE(gender, $5), date_of_birth = COALESCE(date_of_birth, $6), address = COALESCE(address, $7), updated_at = NOW() WHERE id = $8`,
          [primary_first_name || null, primary_middle_name || null, primary_last_name || null, primary_phone || null, primary_gender || null, primary_dob || null, primary_address || null, primaryPatientId]
        );
      } else {
        // Create primary patient record for existing user
        if (!primary_first_name || !primary_last_name) {
          return res.status(400).json({ message: 'Primary patient first name and last name are required.' });
        }
        
        const insPrimary = await pool.query(
          `INSERT INTO patients (user_id, first_name, middle_name, last_name, phone_number, gender, date_of_birth, address, relationship_to_user, profile_completed, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'SELF', false, NOW(), NOW()) RETURNING id`,
          [patientUserId, primary_first_name, primary_middle_name || null, primary_last_name, primary_phone || null, primary_gender || null, primary_dob || null, primary_address || null]
        );
        primaryPatientId = insPrimary.rows[0].id;
      }
    } else {
      // No user exists
      if (!primaryPatientId && patientEmail) {
        // Only look up by email if not already resolved by ID
        const existingPatientRes = await pool.query(
          `SELECT id FROM patients WHERE email = $1 LIMIT 1`,
          [patientEmail]
        );
        if ((existingPatientRes?.rowCount || 0) > 0) {
          primaryPatientId = existingPatientRes.rows[0].id;
        }
      }

      if (primaryPatientId) {
        // Update existing record if found by either ID or email
        await pool.query(
          `UPDATE patients SET 
            first_name = COALESCE(first_name, $1), 
            middle_name = COALESCE(middle_name, $2), 
            last_name = COALESCE(last_name, $3), 
            phone_number = COALESCE(phone_number, $4), 
            gender = COALESCE(gender, $5), 
            date_of_birth = COALESCE(date_of_birth, $6), 
            address = COALESCE(address, $7), 
            updated_at = NOW() 
          WHERE id = $8`,
          [primary_first_name || null, primary_middle_name || null, primary_last_name || null, primary_phone || null, primary_gender || null, primary_dob || null, primary_address || null, primaryPatientId]
        );
      } else {
        // No patient record exists - create partial patient record with user_id = NULL for future merging
        if (!primary_first_name || !primary_last_name) {
          return res.status(400).json({ message: 'Primary patient first name and last name are required for new patients.' });
        }
        
        const insPrimary = await pool.query(
          `INSERT INTO patients (user_id, first_name, middle_name, last_name, phone_number, gender, date_of_birth, address, relationship_to_user, profile_completed, email, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'SELF', false, $9, NOW(), NOW()) RETURNING id`,
          [null, primary_first_name, primary_middle_name || null, primary_last_name, primary_phone || null, primary_gender || null, primary_dob || null, primary_address || null, patientEmail || null]
        );
        primaryPatientId = insPrimary.rows[0].id;
        
        // Broadcast new patient profile
        try {
          const { socketService } = await import('../../../services/socket.service.js');
          socketService.broadcastPatientCreated(insPrimary.rows[0]);
        } catch (socketErr) {
          console.warn('[Socket] Failed to broadcast patient created:', socketErr);
        }
      }
    }

    // If appointment is for primary/self
    if (target === 'SELF') {
      // Check for duplicate appointment on same day (APPROVED or PENDING)
      const duplicateCheck = await pool.query(
        `SELECT id FROM appointments 
         WHERE patient_id = $1 
         AND appointment_date = $2::date 
         AND status IN ('APPROVED', 'PENDING')
         LIMIT 1`,
        [primaryPatientId, appointmentDate]
      );

      if (duplicateCheck.rowCount && duplicateCheck.rowCount > 0) {
        return res.status(400).json({ 
          message: 'Patient already has a pending or approved appointment on this date.',
          code: 'DUPLICATE_APPOINTMENT'
        });
      }

      // Create the appointment for primary patient
      const doctorIdDb = doctorId ? doctorId : (doctorUserId
        ? (await pool.query('SELECT id FROM doctors WHERE user_id = $1 LIMIT 1', [doctorUserId])).rows[0]?.id : null);
      if (!doctorIdDb || !primaryPatientId) {
        return res.status(400).json({ message: 'Unable to resolve doctor or patient (self).' });
      }
      // Use string with ::date cast to avoid timezone issues
      const apptInsert = await pool.query(
        `INSERT INTO appointments (patient_id, doctor_id, appointment_date, status, was_approved, reason_for_visit, created_at, updated_at)
         VALUES ($1, $2, $3::date, 'APPROVED', TRUE, $4, NOW(), NOW()) RETURNING *`,
        [primaryPatientId, doctorIdDb, appointmentDate, reasonForVisit || null]
      );

      // 🔥 REAL-TIME: Fetch FULL details for emit and response
      const fullApptQuery = await pool.query(`
        SELECT 
          a.*, p.first_name as patient_first_name, p.last_name as patient_last_name, 
          p.email as patient_email_direct, p.phone_number as patient_phone,
          p.date_of_birth as patient_date_of_birth, p.gender as patient_gender,
          p.address as patient_address, p.user_id as patient_user_id,
          p.relationship_to_user as patient_relationship_to_user,
          d.first_name as doctor_first_name, d.last_name as doctor_last_name,
          d.user_id as doctor_user_id, d.specialization as doctor_specialization
        FROM appointments a
        JOIN patients p ON a.patient_id = p.id
        JOIN doctors d ON a.doctor_id = d.id
        WHERE a.id = $1
      `, [apptInsert.rows[0].id]);
      
      const fullAppt = fullApptQuery.rows[0];
      const richAppt = {
        ...fullAppt,
        createdBy: 'staff',
        patient: {
          id: fullAppt.patient_id,
          firstName: fullAppt.patient_first_name,
          lastName: fullAppt.patient_last_name,
          userId: fullAppt.patient_user_id,
          email: fullAppt.patient_email_direct,
          phoneNumber: fullAppt.patient_phone,
          dateOfBirth: fullAppt.patient_date_of_birth,
          gender: fullAppt.patient_gender,
          address: fullAppt.patient_address,
          relationshipToUser: fullAppt.patient_relationship_to_user
        },
        doctor: {
          id: fullAppt.doctor_id,
          firstName: fullAppt.doctor_first_name,
          lastName: fullAppt.doctor_last_name,
          userId: fullAppt.doctor_user_id,
          specialization: fullAppt.doctor_specialization
        }
      };

      // 🔥 REAL-TIME: Emit appointment created event for primary patient
      const { socketService } = await import('../../../services/socket.service.js');
      socketService.broadcastAppointmentCreated(richAppt);
      
      // 🔥 REAL-TIME: Emit to staff room for real-time dashboard updates
      socketService.emitToRoom('staff:all', 'appointment:staff_created', {
        ...richAppt,
        createdBy: 'staff',
        patientType: 'SELF',
        patientName: `${primary_first_name} ${primary_last_name}`,
        ts: Date.now()
      });
      // Auto-join logic
      const { autoJoinQueueIfToday } = await import('../queue/queue.service.js');
      await autoJoinQueueIfToday(apptInsert.rows[0].id);

      return res.status(201).json({ success: true, appointment: richAppt, patientType: 'SELF' });
    }

    // If appointment is for a dependent
    if (target === 'DEPENDENT') {
      // Validate required dependent fields
      if (!dependent_first_name || !dependent_last_name || !dependent_gender || !dependent_dob || !dependent_relationship) {
        return res.status(400).json({ message: 'Missing required dependent information.' });
      }
      
      
      // Create dependent patient record (no email - dependents don't have their own email)
      const insDep = await pool.query(
        `INSERT INTO patients (user_id, first_name, middle_name, last_name, phone_number, gender, date_of_birth, address, relationship_to_user, profile_completed, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, false, NOW(), NOW()) RETURNING id`,
        [patientUserId, dependent_first_name, dependent_middle_name || null, dependent_last_name, dependent_phone || null, dependent_gender, dependent_dob, dependent_address || null, dependent_relationship]
      );
      const dependentPatientId = insDep.rows[0].id;
      
      // Broadcast new patient profile
      try {
        const { socketService } = await import('../../../services/socket.service.js');
        socketService.broadcastPatientCreated(insDep.rows[0]);
      } catch (socketErr) {
        console.warn('[Socket] Failed to broadcast patient created:', socketErr);
      }
      
      // Check for duplicate appointment for dependent on same day
      const duplicateCheck = await pool.query(
        `SELECT id FROM appointments 
         WHERE patient_id = $1 
         AND appointment_date = $2::date 
         AND status IN ('APPROVED', 'PENDING')
         LIMIT 1`,
        [dependentPatientId, appointmentDate]
      );

      if (duplicateCheck.rowCount && duplicateCheck.rowCount > 0) {
        return res.status(400).json({ 
          message: 'This dependent already has a pending or approved appointment on this date.',
          code: 'DUPLICATE_APPOINTMENT'
        });
      }

      const doctorIdDb = doctorId ? doctorId : (doctorUserId
        ? (await pool.query('SELECT id FROM doctors WHERE user_id = $1 LIMIT 1', [doctorUserId])).rows[0]?.id : null);
      if (!doctorIdDb || !dependentPatientId) {
        return res.status(400).json({ message: 'Unable to resolve doctor or dependent patient.' });
      }
    // Use string with ::date cast to avoid timezone issues
    const apptInsert = await pool.query(
      `INSERT INTO appointments (patient_id, doctor_id, appointment_date, status, was_approved, reason_for_visit, created_at, updated_at)
       VALUES ($1, $2, $3::date, 'APPROVED', TRUE, $4, NOW(), NOW()) RETURNING *`,
        [dependentPatientId, doctorIdDb, appointmentDate, reasonForVisit || null]
      );

      // 🔥 REAL-TIME: Fetch FULL details for emit and response
      const fullApptQuery = await pool.query(`
        SELECT 
          a.*, p.first_name as patient_first_name, p.last_name as patient_last_name, 
          p.email as patient_email_direct, p.phone_number as patient_phone,
          p.date_of_birth as patient_date_of_birth, p.gender as patient_gender,
          p.address as patient_address, p.user_id as patient_user_id,
          p.relationship_to_user as patient_relationship_to_user,
          d.first_name as doctor_first_name, d.last_name as doctor_last_name,
          d.user_id as doctor_user_id, d.specialization as doctor_specialization
        FROM appointments a
        JOIN patients p ON a.patient_id = p.id
        JOIN doctors d ON a.doctor_id = d.id
        WHERE a.id = $1
      `, [apptInsert.rows[0].id]);
      
      const fullAppt = fullApptQuery.rows[0];
      const richAppt = {
        ...fullAppt,
        createdBy: 'staff',
        patient: {
          id: fullAppt.patient_id,
          firstName: fullAppt.patient_first_name,
          lastName: fullAppt.patient_last_name,
          userId: fullAppt.patient_user_id,
          email: fullAppt.patient_email_direct,
          phoneNumber: fullAppt.patient_phone,
          dateOfBirth: fullAppt.patient_date_of_birth,
          gender: fullAppt.patient_gender,
          address: fullAppt.patient_address,
          relationshipToUser: fullAppt.patient_relationship_to_user
        },
        doctor: {
          id: fullAppt.doctor_id,
          firstName: fullAppt.doctor_first_name,
          lastName: fullAppt.doctor_last_name,
          userId: fullAppt.doctor_user_id,
          specialization: fullAppt.doctor_specialization
        }
      };

      // 🔥 REAL-TIME: Emit appointment created event for dependent patient
      const { socketService } = await import('../../../services/socket.service.js');
      socketService.broadcastAppointmentCreated(richAppt);
      
      // 🔥 REAL-TIME: Emit to staff room for real-time dashboard updates
      socketService.emitToRoom('staff:all', 'appointment:staff_created', {
        ...richAppt,
        createdBy: 'staff',
        patientType: 'DEPENDENT',
        patientName: `${dependent_first_name} ${dependent_last_name}`,
        relationship: dependent_relationship,
        ts: Date.now()
      });
      let { autoJoinQueueIfToday } = await import('../queue/queue.service.js');
      await autoJoinQueueIfToday(apptInsert.rows[0].id);

      return res.status(201).json({ success: true, appointment: richAppt, patientType: 'DEPENDENT' });
    }

    return res.status(400).json({ message: 'Unknown appointment target.' });
    } catch (error: any) {
      console.error('❌ [STAFF] Error in createAppointmentByStaff:', error);
      return res.status(500).json({ 
        message: 'Failed to create appointment', 
        error: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
};

export const addPatientToQueue = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    // Allow both STAFF and ADMIN roles to update appointment status
    if (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN') {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }

    const { patientId, doctorId, queueType, reasonForVisit } = req.body;

    // Check staff authorization for this doctor (only for STAFF role)
    if (user.role === 'STAFF') {
      // Resolve the doctor's user_id
      const docRes = await pool.query('SELECT user_id FROM doctors WHERE id = $1', [doctorId]);
      const targetDoctorUserId = docRes.rows[0]?.user_id;

      if (targetDoctorUserId) {
        // Check if staff is assigned to a specific doctor
        const staffResult = await pool.query(
          'SELECT assigned_doctor_id FROM staff WHERE user_id = $1',
          [user.id]
        );
        const staffAssignedDoctorUserId = staffResult.rows[0]?.assigned_doctor_id || null;

        if (staffAssignedDoctorUserId) {
          // Staff is assigned to a specific doctor - can only add patients to that doctor's queue
          if (staffAssignedDoctorUserId !== targetDoctorUserId) {
            return res.status(403).json({ message: 'You are not authorized to add patients to this doctor\'s queue' });
          }
        } else {
          // General staff - can only add patients for doctors with NO assigned staff
          const hasAssignedStaff = await pool.query(
            'SELECT 1 FROM staff WHERE assigned_doctor_id = $1 LIMIT 1',
            [targetDoctorUserId]
          );
          if (hasAssignedStaff.rowCount && hasAssignedStaff.rowCount > 0) {
            return res.status(403).json({ message: 'This doctor has assigned staff. You cannot add patients to their queue.' });
          }
        }
      }
    }

    let finalPatientId = patientId;

    if (!finalPatientId) {
      if (!req.body.firstName || !req.body.lastName) {
        return res.status(400).json({ message: 'Patient ID or First and Last name must be provided for walk-ins.' });
      }
      // Create a partial patient record for the walk-in
      const insNewPatient = await pool.query(
        `INSERT INTO patients (
          first_name, last_name, phone_number, relationship_to_user, 
          profile_completed, created_at, updated_at
        ) VALUES ($1, $2, $3, 'SELF', false, NOW(), NOW()) RETURNING id`,
        [req.body.firstName, req.body.lastName, req.body.phoneNumber || null]
      );
      finalPatientId = insNewPatient.rows[0].id;

      // Broadcast new patient profile globally so it's instantly available everywhere
      try {
        const { socketService } = await import('../../../services/socket.service.js');
        socketService.broadcastPatientCreated(insNewPatient.rows[0]);
      } catch (socketErr) {
        console.warn('[Socket] Failed to broadcast new walk-in patient created:', socketErr);
      }
    }

    // Get next queue number for this doctor
    const queueNumberResult = await pool.query(
      'SELECT COALESCE(MAX(queue_number), 0) + 1 as next_number FROM queue WHERE doctor_id = $1',
      [doctorId]
    );
    const nextQueueNumber = queueNumberResult.rows[0].next_number;

    // Add to queue
    const result = await pool.query(
      `INSERT INTO queue (queue_type, patient_id, doctor_id, queue_number, status, reason_for_visit, check_in_time, created_by_staff_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, 'WAITING', $5, NOW(), $6, NOW(), NOW()) RETURNING *`,
      [queueType, finalPatientId, doctorId, nextQueueNumber, reasonForVisit, user.id]
    );

    res.status(201).json(result.rows[0]);
  } catch (error: any) {
    console.error('Error adding patient to queue:', error);
    res.status(500).json({ message: 'Failed to add patient to queue', error: error.message });
  }
};

export const markPatientAsArrived = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    const { queueEntryId } = req.params;
    
    // Allow both STAFF and ADMIN roles to update appointment status
    if (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN') {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }

    // 1. Get current queue entry to determine queue_type and doctor
    const entryResult = await pool.query(`
      SELECT q.queue_type, q.doctor_id, d.user_id as doctor_user_id 
      FROM queue q 
      JOIN doctors d ON q.doctor_id = d.id 
      WHERE q.id = $1
    `, [queueEntryId]);
    
    if (entryResult.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }
    const currentEntry = entryResult.rows[0];

    // Check staff authorization for this doctor (only for STAFF role)
    if (user.role === 'STAFF') {
      const targetDoctorUserId = currentEntry.doctor_user_id;

      // Check if staff is assigned to a specific doctor
      const staffResult = await pool.query(
        'SELECT assigned_doctor_id FROM staff WHERE user_id = $1',
        [user.id]
      );
      const staffAssignedDoctorUserId = staffResult.rows[0]?.assigned_doctor_id || null;

      if (staffAssignedDoctorUserId) {
        // Staff is assigned to a specific doctor - can only manage that doctor's queue
        if (staffAssignedDoctorUserId !== targetDoctorUserId) {
          return res.status(403).json({ message: 'You are not authorized to manage this doctor\'s queue' });
        }
      } else {
        // General staff - can only manage doctors with NO assigned staff
        const hasAssignedStaff = await pool.query(
          'SELECT 1 FROM staff WHERE assigned_doctor_id = $1 LIMIT 1',
          [targetDoctorUserId]
        );
        if (hasAssignedStaff.rowCount && hasAssignedStaff.rowCount > 0) {
          return res.status(403).json({ message: 'This doctor has assigned staff. You cannot manage their queue.' });
        }
      }
    }


    // 2. Update status using the CORRECT queue_type for appointment sync
    const { updateQueueStatus } = await import('../queue/queue.model.js');
    await updateQueueStatus(queueEntryId, 'ARRIVED', currentEntry.queue_type as any);
    
    // 3. Fetch full details for notification
    const result = await pool.query(
      `SELECT q.*, 
              p.first_name as patient_first_name, p.last_name as patient_last_name, p.user_id as patient_user_id,
              d.first_name as doctor_first_name, d.last_name as doctor_last_name, d.user_id as doctor_user_id
       FROM queue q
       LEFT JOIN patients p ON q.patient_id = p.id
       LEFT JOIN doctors d ON q.doctor_id = d.id
       WHERE q.id = $1`,
      [queueEntryId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry details not found' });
    }

    const queueEntry = result.rows[0];
    
    // 4. Emit socket events
    try {
      // 1. Centralized broadcast for all status updates
      await socketService.broadcastQueueStatusUpdate({
        queueId: queueEntry.id,
        patientId: queueEntry.patient_user_id || '',
        doctorId: queueEntry.doctor_user_id,
        status: 'ARRIVED',
        queueNumber: queueEntry.queue_number,
        patientName: `${queueEntry.patient_first_name} ${queueEntry.patient_last_name}`,
        doctorName: `${queueEntry.doctor_first_name} ${queueEntry.doctor_last_name}`,
        queueType: queueEntry.queue_type,
        timestamp: new Date().toISOString()
      });

      const io = (global as any).io;
      if (io) {
        // Broadcasst to doctor the FULL updated queue (DoctorQueueContainer relies on 'queue:updated')
        if (queueEntry.doctor_user_id) {
          const doctorUserId = queueEntry.doctor_user_id;
          const fullQueue = await doctorService.getDoctorQueue(doctorUserId);
          io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', fullQueue);
          
          // Specific arrived event
          io.to(`queue:doctor:${doctorUserId}`).emit('queue:patient_arrived', {
            queueEntry,
            message: `Patient Q-${queueEntry.queue_number} has arrived`
          });
        }

        // Notify staff room only
        io.to('staff:all').emit('queue:global_update', {
          message: `Patient Q-${queueEntry.queue_number} has arrived`,
          queueEntry,
          timestamp: new Date().toISOString()
        });

        // Emit status update for staff room
        io.to('staff:all').emit('queue:status_update', {
          queueId: queueEntry.id,
          status: 'ARRIVED'
        });
      }
    } catch (socketError) {
      console.error('Socket emission failed in markPatientAsArrived:', socketError);
    }

    res.status(200).json({
      success: true,
      message: `Patient Q-${queueEntry.queue_number} marked as arrived`,
      queueEntry
    });
  } catch (error: any) {
    console.error('Error marking patient as arrived:', error);
    res.status(500).json({ 
      message: 'Failed to mark patient as arrived', 
      error: error.message 
    });
  }
};

// Call patient (ARRIVED → CALLING)
export const callPatient = async (req: Request, res: Response) => {
  try {
    const { user } = (req as any);
    const { queueEntryId } = req.params;
    // Allow STAFF, ADMIN, and SUPERADMIN roles to update appointment status
    if (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN') {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }
    // Fetch queue entry status first
    const currentQueueResult = await pool.query(`
      SELECT q.*, d.user_id as doctor_user_id 
      FROM queue q 
      JOIN doctors d ON q.doctor_id = d.id 
      WHERE q.id = $1
    `, [queueEntryId]);
    
    if (currentQueueResult.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }
    const currentQueueEntry = currentQueueResult.rows[0];

    // Check staff authorization for this doctor (only for STAFF role)
    if (user.role === 'STAFF') {
      const targetDoctorUserId = currentQueueEntry.doctor_user_id;

      // Check if staff is assigned to a specific doctor
      const staffResult = await pool.query(
        'SELECT assigned_doctor_id FROM staff WHERE user_id = $1',
        [user.id]
      );
      const staffAssignedDoctorUserId = staffResult.rows[0]?.assigned_doctor_id || null;

      if (staffAssignedDoctorUserId) {
        // Staff is assigned to a specific doctor - can only manage that doctor's queue
        if (staffAssignedDoctorUserId !== targetDoctorUserId) {
          return res.status(403).json({ message: 'You are not authorized to manage this doctor\'s queue' });
        }
      } else {
        // General staff - can only manage doctors with NO assigned staff
        const hasAssignedStaff = await pool.query(
          'SELECT 1 FROM staff WHERE assigned_doctor_id = $1 LIMIT 1',
          [targetDoctorUserId]
        );
        if (hasAssignedStaff.rowCount && hasAssignedStaff.rowCount > 0) {
          return res.status(403).json({ message: 'This doctor has assigned staff. You cannot manage their queue.' });
        }
      }
    }
    if (currentQueueEntry.status === 'CALLING') {
      // Already being called, so perform recall logic
      let patientUserId: string | null = null;
      try {
        const patientResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [currentQueueEntry.patient_id]);
        if (patientResult.rows.length > 0 && patientResult.rows[0].user_id) {
          patientUserId = patientResult.rows[0].user_id;
        } else if (currentQueueEntry.user_id) {
          patientUserId = currentQueueEntry.user_id;
          // Fallback when no patients entry found
        } else {
          console.error('No patient user_id found for patient_id', currentQueueEntry.patient_id, ', cannot notify!');
        }
      } catch (err) {
        console.error('Error while finding patient user_id for patient_id', currentQueueEntry.patient_id, err);
      }
      
      if (patientUserId) {
        try {
          const io = (global as any).io;
          if (io) {
            // Notify the specific patient privately
            io.to(`queue:patient:${patientUserId}`).emit('queue:patient_recalled', {
              queueEntry: currentQueueEntry,
              patientUserId,
              message: `Recall: Please proceed to the consultation room immediately.`
            });
            
            const tokenMeta = await getBestUserPushToken(patientUserId);
            if (tokenMeta) {
              await sendPushNotification(
                patientUserId,
                'Recall: Please proceed to the consultation room',
                `You are being urgently recalled to the consultation room (Queue: Q-${currentQueueEntry.queue_number})`,
                { queueEntryId: currentQueueEntry.id, queueNumber: currentQueueEntry.queue_number + '', type: 'queue_recall' }
              );
            }
            
            // Broadcast silent data update only to the specific doctor and staff
            const doctorResult = await pool.query('SELECT d.user_id FROM doctors d WHERE d.id = $1', [currentQueueEntry.doctor_id]);
            if (doctorResult.rows.length > 0) {
              const doctorUserId = doctorResult.rows[0].user_id;
              const fullQueue = await doctorService.getDoctorQueue(doctorUserId);
              io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', fullQueue);
              // Use a doctor-specific event name to avoid triggering patient notification handlers
              // (patients join queue:doctor:X for public visibility but must NOT get call alerts)
              io.to(`queue:doctor:${doctorUserId}`).emit('queue:doctor_update', {
                action: 'patient_recalled',
                queueEntry: currentQueueEntry,
                message: `Recall: Q-${currentQueueEntry.queue_number}`
              });
            }

            // Notify staff rooms silently for dashboard sync
            io.to('staff:all').emit('queue:global_update', {
              queueEntry: currentQueueEntry,
              status: 'CALLING',
              timestamp: new Date().toISOString()
            });
          }
        } catch (socketError) {
          console.error('Socket emission failed:', socketError);
        }
      }
      
      return res.status(200).json({
        success: true,
        message: `Recall sent for Q-${currentQueueEntry.queue_number} (already in CALLING status)`,
        queueEntry: currentQueueEntry
      });
    }
    
    // Proceed with normal call operation if not already calling using proper function to preserve was_arrived_before_skip flag
    const { updateQueueStatus } = await import('../queue/queue.model.js');
    await updateQueueStatus(queueEntryId, 'CALLING', 'walk-in');
    
    const result = await pool.query(
      'SELECT * FROM queue WHERE id = $1',
      [queueEntryId]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }
    const queueEntry = result.rows[0];
    
    let patientUserId: string | null = null;
    try {
      const patientResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [queueEntry.patient_id]);
      if (patientResult.rows.length > 0 && patientResult.rows[0].user_id) {
        patientUserId = patientResult.rows[0].user_id;
      } else if (queueEntry.user_id) {
        patientUserId = queueEntry.user_id;
        // Fallback when no patients entry found
      } else {
        console.error('No patient user_id found for patient_id', queueEntry.patient_id, ', cannot notify!');
      }
    } catch (err) {
      console.error('Error while finding patient user_id for patient_id', queueEntry.patient_id, err);
    }
    
    if (patientUserId) {
      try {
        const io = (global as any).io;
        if (io) {
          // Include patientUserId so the mobile ownership check can confirm
          // this notification belongs to the recipient and reject it if not
          io.to(`queue:patient:${patientUserId}`).emit('queue:patient_called', {
            queueEntry,
            patientUserId,
            message: `You are being called! Please proceed to the consultation room.`
          });
          
          const tokenMeta = await getBestUserPushToken(patientUserId);
          if (tokenMeta) {
            await sendPushNotification(
              patientUserId,
              'You are being called!',
              `Proceed to the consultation room for your queue: Q-${queueEntry.queue_number}`,
              { queueEntryId: queueEntry.id, queueNumber: queueEntry.queue_number + '', type: 'queue_called' }
            );
          }
          
          // Notify the specific patient privately (Already done above with message)

          // Notify doctor room — use queue:doctor_update (NOT queue:patient_called) so that
          // patients who join queue:doctor:X for public queue visibility don't get call alerts
          const doctorResult = await pool.query('SELECT d.user_id FROM doctors d WHERE d.id = $1', [queueEntry.doctor_id]);
          if (doctorResult.rows.length > 0) {
            const doctorUserId = doctorResult.rows[0].user_id;
            io.to(`queue:doctor:${doctorUserId}`).emit('queue:doctor_update', {
              action: 'patient_called',
              queueEntry,
              message: `Now Calling: Q-${queueEntry.queue_number}`
            });
            const fullQueue = await doctorService.getDoctorQueue(doctorUserId);
            io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', fullQueue);
          }
          
          // Notify staff rooms silently for dashboard sync
          io.to('staff:all').emit('queue:global_update', {
            queueEntry,
            status: 'CALLING',
            timestamp: new Date().toISOString()
          });
        }
      } catch (socketError) {
        console.error('Socket emission failed:', socketError);
      }
    }
 
    res.status(200).json({
      success: true,
      message: `Now Calling: Q-${queueEntry.queue_number}`,
      queueEntry
    });
  } catch (error: any) {
    console.error('Error calling patient:', error);
    res.status(500).json({ 
      message: 'Failed to call patient', 
      error: error.message 
    });
  }
};

// Recall patient (CALLING → CALLING with notification)
export const recallPatient = async (req: Request, res: Response) => {
  try {
    const { user } = (req as any);
    const { queueEntryId } = req.params;
    
    // Allow STAFF, ADMIN, and SUPERADMIN roles to update appointment status
    if (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN') {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }

    // Get current queue entry
    const result = await pool.query(`
      SELECT q.*, d.user_id as doctor_user_id 
      FROM queue q 
      JOIN doctors d ON q.doctor_id = d.id 
      WHERE q.id = $1
    `, [queueEntryId]);

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }

    const queueEntry = result.rows[0];

    // Check staff authorization for this doctor (only for STAFF role)
    if (user.role === 'STAFF') {
      const targetDoctorUserId = queueEntry.doctor_user_id;

      // Check if staff is assigned to a specific doctor
      const staffResult = await pool.query(
        'SELECT assigned_doctor_id FROM staff WHERE user_id = $1',
        [user.id]
      );
      const staffAssignedDoctorUserId = staffResult.rows[0]?.assigned_doctor_id || null;

      if (staffAssignedDoctorUserId) {
        // Staff is assigned to a specific doctor - can only manage that doctor's queue
        if (staffAssignedDoctorUserId !== targetDoctorUserId) {
          return res.status(403).json({ message: 'You are not authorized to manage this doctor\'s queue' });
        }
      } else {
        // General staff - can only manage doctors with NO assigned staff
        const hasAssignedStaff = await pool.query(
          'SELECT 1 FROM staff WHERE assigned_doctor_id = $1 LIMIT 1',
          [targetDoctorUserId]
        );
        if (hasAssignedStaff.rowCount && hasAssignedStaff.rowCount > 0) {
          return res.status(403).json({ message: 'This doctor has assigned staff. You cannot manage their queue.' });
        }
      }
    }
    
    // Verify patient is in CALLING status
    if (queueEntry.status !== 'CALLING') {
      return res.status(400).json({ 
        message: 'Patient must be in CALLING status to be recalled' 
      });
    }
    
    let patientUserId: string | null = null;
    try {
      const patientResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [queueEntry.patient_id]);
      if (patientResult.rows.length > 0 && patientResult.rows[0].user_id) {
        patientUserId = patientResult.rows[0].user_id;
      } else if (queueEntry.user_id) {
        patientUserId = queueEntry.user_id;
        // Fallback when no patients entry found
      } else {
        console.error('No patient user_id found for patient_id', queueEntry.patient_id, ', cannot notify!');
      }
    } catch (err) {
      console.error('Error while finding patient user_id for patient_id', queueEntry.patient_id, err);
    }
    
    if (patientUserId) {
      try {
        const io = (global as any).io;
        if (io) {
          io.to(`queue:patient:${patientUserId}`).emit('queue:patient_recalled', {
            queueEntry,
            message: `Recall: Please proceed to the consultation room immediately.`
          });
          
          const tokenMetaRecall = await getBestUserPushToken(patientUserId);
          if (tokenMetaRecall) {
            await sendPushNotification(
              patientUserId,
              'Recall: Please proceed to the consultation room',
              `You are being urgently recalled to the consultation room (Queue: Q-${queueEntry.queue_number})`,
              { queueEntryId: queueEntry.id, queueNumber: queueEntry.queue_number + '', type: 'queue_recall' }
            );
          }
          
          io.to('staff:all').emit('queue:global_update', {
            message: `Recall: Q-${queueEntry.queue_number}`,
            queueEntry,
            timestamp: new Date().toISOString()
          });
          
          const doctorResult = await pool.query('SELECT d.user_id FROM doctors d WHERE d.id = $1', [queueEntry.doctor_id]);
          if (doctorResult.rows.length > 0) {
            const doctorUserId = doctorResult.rows[0].user_id;
            const fullQueue = await doctorService.getDoctorQueue(doctorUserId);
            io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', fullQueue);
          }
        }
      } catch (socketError) {
        console.error('Socket emission failed:', socketError);
      }
    }

    res.status(200).json({
      success: true,
      message: `Recall sent for Q-${queueEntry.queue_number}`,
      queueEntry
    });
  } catch (error: any) {
    console.error('Error recalling patient:', error);
    res.status(500).json({ 
      message: 'Failed to recall patient', 
      error: error.message 
    });
  }
};

// Mark patient as no show (CALLING | ARRIVED | WAITING → CANCELLED)
export const markPatientAsNoShow = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    const { queueEntryId } = req.params;
    
    // Allow STAFF, ADMIN, and SUPERADMIN roles to update appointment status
    if (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN') {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }

    // 1. Get current queue entry to determine queue_type and doctor
    const entryResult = await pool.query(`
      SELECT q.queue_type, q.doctor_id, d.user_id as doctor_user_id 
      FROM queue q 
      JOIN doctors d ON q.doctor_id = d.id 
      WHERE q.id = $1
    `, [queueEntryId]);
    
    if (entryResult.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }
    const currentEntry = entryResult.rows[0];

    // Check staff authorization for this doctor (only for STAFF role)
    if (user.role === 'STAFF') {
      const targetDoctorUserId = currentEntry.doctor_user_id;

      // Check if staff is assigned to a specific doctor
      const staffResult = await pool.query(
        'SELECT assigned_doctor_id FROM staff WHERE user_id = $1',
        [user.id]
      );
      const staffAssignedDoctorUserId = staffResult.rows[0]?.assigned_doctor_id || null;

      if (staffAssignedDoctorUserId) {
        // Staff is assigned to a specific doctor - can only manage that doctor's queue
        if (staffAssignedDoctorUserId !== targetDoctorUserId) {
          return res.status(403).json({ message: 'You are not authorized to manage this doctor\'s queue' });
        }
      } else {
        // General staff - can only manage doctors with NO assigned staff
        const hasAssignedStaff = await pool.query(
          'SELECT 1 FROM staff WHERE assigned_doctor_id = $1 LIMIT 1',
          [targetDoctorUserId]
        );
        if (hasAssignedStaff.rowCount && hasAssignedStaff.rowCount > 0) {
          return res.status(403).json({ message: 'This doctor has assigned staff. You cannot manage their queue.' });
        }
      }
    }


    // 2. Update queue status to CANCELLED using proper function (handles appointment sync)
    const { updateQueueStatus } = await import('../queue/queue.model.js');
    await updateQueueStatus(queueEntryId, 'CANCELLED', currentEntry.queue_type as any);
    
    // 3. Fetch full details for notifications
    const result = await pool.query(
      `SELECT q.*, 
              p.first_name as patient_first_name, p.last_name as patient_last_name, p.user_id as patient_user_id,
              d.first_name as doctor_first_name, d.last_name as doctor_last_name, d.user_id as doctor_user_id
       FROM queue q
       LEFT JOIN patients p ON q.patient_id = p.id
       LEFT JOIN doctors d ON q.doctor_id = d.id
       WHERE q.id = $1`,
      [queueEntryId]
    );

    if (result.rowCount === 0) {
      // If we can't find details (maybe patient was deleted?), we still return success because status was updated
      return res.status(200).json({ success: true, message: 'Queue entry marked as cancelled' });
    }

    const queueEntry = result.rows[0];
    
    // 4. Emit socket events
    try {
      // 1. Centralized broadcast for all status updates
      await socketService.broadcastQueueStatusUpdate({
        queueId: queueEntry.id,
        patientId: queueEntry.patient_user_id || '',
        doctorId: queueEntry.doctor_user_id,
        status: 'CANCELLED',
        queueNumber: queueEntry.queue_number,
        patientName: `${queueEntry.patient_first_name} ${queueEntry.patient_last_name}`,
        doctorName: `${queueEntry.doctor_first_name} ${queueEntry.doctor_last_name}`,
        queueType: queueEntry.queue_type,
        timestamp: new Date().toISOString()
      });

      const io = (global as any).io;
      if (io) {
        // Broadcast to doctor the FULL updated queue (removes the patient from active list)
        if (queueEntry.doctor_user_id) {
          const doctorUserId = queueEntry.doctor_user_id;
          const fullQueue = await doctorService.getDoctorQueue(doctorUserId);
          io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', fullQueue);
          
          // Specific removed/no-show event
          io.to(`queue:doctor:${doctorUserId}`).emit('queue:patient_removed', {
             queueId: queueEntry.id,
             message: `Q-${queueEntry.queue_number} removed from queue`
          });
          io.to(`queue:doctor:${doctorUserId}`).emit('queue:patient_no_show', {
            queueEntry,
            message: `Q-${queueEntry.queue_number} marked as no show`
          });
        }

        // Notify staff room only
        io.to('staff:all').emit('queue:global_update', {
          message: `Q-${queueEntry.queue_number} removed from queue`,
          queueEntry,
          timestamp: new Date().toISOString()
        });
        
        // Specific status update for staff room
        io.to('staff:all').emit('queue:status_update', {
           queueId: queueEntry.id,
           status: 'CANCELLED'
        });
      }
    } catch (socketError) {
      console.error('Socket emission failed in markPatientAsNoShow:', socketError);
    }

    res.status(200).json({
      success: true,
      message: `Q-${queueEntry.queue_number} marked as no show`,
      queueEntry
    });
  } catch (error: any) {
    console.error('Error marking patient as no show:', error);
    res.status(500).json({ 
      message: 'Failed to mark patient as no show', 
      error: error.message 
    });
  }
};

// Skip patient (CALLING | ARRIVED → SKIPPED)
export const skipPatient = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    const { queueEntryId } = req.params;
    
    if (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN') {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const entryResult = await pool.query(`
      SELECT q.*, 
             p.first_name as patient_first_name, p.last_name as patient_last_name, p.user_id as patient_user_id,
             d.first_name as doctor_first_name, d.last_name as doctor_last_name, d.user_id as doctor_user_id
      FROM queue q 
      LEFT JOIN patients p ON q.patient_id = p.id
      JOIN doctors d ON q.doctor_id = d.id 
      WHERE q.id = $1
    `, [queueEntryId]);
    
    if (entryResult.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }
    const currentEntry = entryResult.rows[0];

    const { updateQueueStatus } = await import('../queue/queue.model.js');
    await updateQueueStatus(queueEntryId, 'SKIPPED', currentEntry.queue_type as any);
    
    // Broadcast updates
    try {
      await socketService.broadcastQueueStatusUpdate({
        queueId: queueEntryId,
        patientId: currentEntry.patient_user_id || '',
        doctorId: currentEntry.doctor_user_id,
        status: 'SKIPPED',
        queueNumber: currentEntry.queue_number,
        patientName: `${currentEntry.patient_first_name || 'Patient'} ${currentEntry.patient_last_name || ''}`,
        doctorName: `${currentEntry.doctor_first_name || 'Doctor'} ${currentEntry.doctor_last_name || ''}`,
        queueType: currentEntry.queue_type,
        timestamp: new Date().toISOString()
      });

      const io = (global as any).io;
      if (io && currentEntry.doctor_user_id) {
        const fullQueue = await doctorService.getDoctorQueue(currentEntry.doctor_user_id);
        io.to(`queue:doctor:${currentEntry.doctor_user_id}`).emit('queue:updated', fullQueue);
        io.to('staff:all').emit('queue:global_update', { queueEntryId, status: 'SKIPPED' });
      }
    } catch (err) {
      console.error('Socket fail in skip:', err);
    }

    res.status(200).json({ success: true, message: 'Patient skipped' });
  } catch (error: any) {
    console.error('Error skipping patient:', error);
    res.status(500).json({ message: 'Failed to skip patient', error: error.message });
  }
};

// Start consultation (CALLING | ARRIVED → SERVING)
export const startConsultation = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    const { queueEntryId } = req.params;
    
    if (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN') {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const entryResult = await pool.query(`
      SELECT q.*, 
             p.first_name as patient_first_name, p.last_name as patient_last_name, p.user_id as patient_user_id,
             d.first_name as doctor_first_name, d.last_name as doctor_last_name, d.user_id as doctor_user_id
      FROM queue q 
      LEFT JOIN patients p ON q.patient_id = p.id
      JOIN doctors d ON q.doctor_id = d.id 
      WHERE q.id = $1
    `, [queueEntryId]);
    
    if (entryResult.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }
    const currentEntry = entryResult.rows[0];

    const { updateQueueStatus } = await import('../queue/queue.model.js');
    await updateQueueStatus(queueEntryId, 'SERVING', currentEntry.queue_type as any);
    
    // Broadcast updates
    try {
      await socketService.broadcastQueueStatusUpdate({
        queueId: queueEntryId,
        patientId: currentEntry.patient_user_id || '',
        doctorId: currentEntry.doctor_user_id,
        status: 'SERVING',
        queueNumber: currentEntry.queue_number,
        patientName: `${currentEntry.patient_first_name || 'Patient'} ${currentEntry.patient_last_name || ''}`,
        doctorName: `${currentEntry.doctor_first_name || 'Doctor'} ${currentEntry.doctor_last_name || ''}`,
        queueType: currentEntry.queue_type,
        timestamp: new Date().toISOString()
      });

      const io = (global as any).io;
      if (io && currentEntry.doctor_user_id) {
        const fullQueue = await doctorService.getDoctorQueue(currentEntry.doctor_user_id);
        io.to(`queue:doctor:${currentEntry.doctor_user_id}`).emit('queue:updated', fullQueue);
        io.to('staff:all').emit('queue:global_update', { queueEntryId, status: 'SERVING' });
      }
    } catch (err) {
      console.error('Socket fail in start-consultation:', err);
    }

    res.status(200).json({ success: true, message: 'Consultation started' });
  } catch (error: any) {
    console.error('Error starting consultation:', error);
    res.status(500).json({ message: 'Failed to start consultation', error: error.message });
  }
};

// Rejoin queue (SKIPPED → NEW ENTRY)
export const rejoinQueue = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    const { queueEntryId } = req.params;
    
    if (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN') {
      return res.status(403).json({ message: 'Access denied.' });
    }

    // 1. Get old entry details
    const oldEntryRes = await pool.query('SELECT * FROM queue WHERE id = $1', [queueEntryId]);
    if (oldEntryRes.rowCount === 0) return res.status(404).json({ message: 'Queue entry not found' });
    const oldEntry = oldEntryRes.rows[0];

    // 2. Mark old entry as CANCELLED (cleanup)
    const { updateQueueStatus } = await import('../queue/queue.model.js');
    await updateQueueStatus(queueEntryId, 'CANCELLED', oldEntry.queue_type);

    // 3. Generate NEW queue number
    const numRes = await pool.query(
      'SELECT COALESCE(MAX(queue_number), 0) + 1 as next_number FROM queue WHERE doctor_id = $1',
      [oldEntry.doctor_id]
    );
    const nextNumber = numRes.rows[0].next_number;

    // 4. Create NEW entry
    const result = await pool.query(
      `INSERT INTO queue (queue_type, patient_id, doctor_id, queue_number, status, reason_for_visit, check_in_time, created_by_staff_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, 'WAITING', $5, NOW(), $6, NOW(), NOW()) RETURNING *`,
      [oldEntry.queue_type, oldEntry.patient_id, oldEntry.doctor_id, nextNumber, oldEntry.reason_for_visit || 'Rejoined after skip', user.id]
    );

    // 5. Broadcast updates
    try {
      const io = (global as any).io;
      if (io) {
        io.to('staff:all').emit('queue:global_update', { message: 'Patient rejoined with new number' });
        const docRes = await pool.query('SELECT user_id FROM doctors WHERE id = $1', [oldEntry.doctor_id]);
        if (docRes.rows[0]?.user_id) {
           const doctorUserId = docRes.rows[0].user_id;
           const fullQueue = await doctorService.getDoctorQueue(doctorUserId);
           io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', fullQueue);
        }
      }
    } catch (socketErr) {
       console.error('Rejoin socket fail:', socketErr);
    }

    res.status(201).json(result.rows[0]);
  } catch (error: any) {
    console.error('Error rejoining patient:', error);
    res.status(500).json({ message: 'Failed to rejoin patient', error: error.message });
  }
};
