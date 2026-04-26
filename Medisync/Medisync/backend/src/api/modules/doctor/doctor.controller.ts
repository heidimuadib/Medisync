import { Request, Response } from 'express';
import * as doctorService from '../doctor/doctor.service.js';
import { pool } from '../../../config/database.js';
import path from 'path';
import { checkAndExpireAppointments } from '../patient/patient.service.js';
import { searchICD } from './icd.service.js';
import { socketService } from '../../../services/socket.service.js';

export const getDoctorAppointments = async (req: Request, res: Response) => {
  try {
    const doctorId = (req as any).user.id;
    
    // Auto-expire/update statuses before fetching
    await checkAndExpireAppointments();
    
    const appointments = await doctorService.getDoctorAppointments(doctorId);
    res.status(200).json(appointments);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch doctor appointments', error: error.message });
  }
};

// ========================================
// DOCTOR QUEUE MANAGEMENT ENDPOINTS
// ========================================

// Start serving patient (CALLING → SERVING)
export const startServingPatient = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { queueEntryId } = req.params;
    
    // Verify doctor exists
    const doctorResult = await pool.query(
      'SELECT d.id FROM doctors d WHERE d.user_id = $1',
      [doctorUserId]
    );
    
    if (doctorResult.rowCount === 0) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    
    const doctorId = doctorResult.rows[0].id;
    console.log('👨‍⚕️ Doctor lookup result:', { doctorUserId, doctorId, queueEntryId });

    // Check if the queue entry exists and has the correct doctor_id
    const queueCheck = await pool.query('SELECT id, doctor_id, status FROM queue WHERE id = $1', [queueEntryId]);
    console.log('📋 Queue entry check:', queueCheck.rows?.[0]);

    // Update queue status from CALLING to SERVING using proper function to preserve was_arrived_before_skip flag
    const { updateQueueStatus } = await import('../queue/queue.model.js');
    await updateQueueStatus(queueEntryId, 'SERVING', 'walk-in');
    
    // Update consultation start time separately
    console.log('🔄 Updating consultation_start_time for queueEntryId:', queueEntryId, 'doctorId:', doctorId);
    const result = await pool.query(
      'UPDATE queue SET consultation_start_time = NOW(), updated_at = NOW() WHERE id = $1 AND doctor_id = $2 RETURNING *',
      [queueEntryId, doctorId]
    );

    console.log('🔄 Consultation start time update result:', {
      rowCount: result.rowCount,
      updatedId: result.rows?.[0]?.id,
      consultationStartTime: result.rows?.[0]?.consultation_start_time
    });

    if (result.rowCount === 0) {
      console.error('❌ Queue entry not found for consultation_start_time update:', { queueEntryId, doctorId });
      return res.status(404).json({ message: 'Queue entry not found or not authorized' });
    }

    const queueEntry = result.rows[0];
    
    // Get patient info for notifications
    const patientResult = await pool.query(
      'SELECT p.user_id FROM patients p WHERE p.id = $1',
      [queueEntry.patient_id]
    );
    
    // Emit socket events
    try {
      const io = (global as any).io;
      if (io) {
        // Notify patient
        if (patientResult.rows.length > 0) {
          const patientUserId = patientResult.rows[0].user_id;
          io.to(`queue:patient:${patientUserId}`).emit('queue:consultation_started', {
            queueEntry,
            message: `Consultation started for Q-${queueEntry.queue_number}`
          });
        }
        
        // Notify doctor
        io.to(`queue:doctor:${doctorUserId}`).emit('queue:consultation_started', {
          queueEntry,
          message: `Now Serving: Q-${queueEntry.queue_number}`
        });
        
        // Targeted broadcast for staff
        io.to('staff:all').emit('queue:global_update', {
          message: `Now Serving: Q-${queueEntry.queue_number}`,
          queueEntry,
          timestamp: new Date().toISOString()
        });
      }
    } catch (socketError) {
      console.error('Socket emission failed:', socketError);
    }

    res.status(200).json({
      success: true,
      message: `Now Serving: Q-${queueEntry.queue_number}`,
      queueEntry
    });
  } catch (error: any) {
    console.error('Error starting consultation:', error);
    res.status(500).json({ 
      message: 'Failed to start consultation', 
      error: error.message 
    });
  }
};

// Mark patient as done (SERVING → DONE)
export const markPatientAsDone = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { queueEntryId } = req.params;
    
    // Verify doctor exists
    const doctorResult = await pool.query(
      'SELECT d.id FROM doctors d WHERE d.user_id = $1',
      [doctorUserId]
    );
    
    if (doctorResult.rowCount === 0) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    
    const doctorId = doctorResult.rows[0].id;
    
    // Update queue status from SERVING to DONE using proper function to preserve was_arrived_before_skip flag
    const { updateQueueStatus } = await import('../queue/queue.model.js');
    await updateQueueStatus(queueEntryId, 'DONE', 'walk-in');
    
    // Update consultation end time separately
    const result = await pool.query(
      'UPDATE queue SET consultation_end_time = NOW(), updated_at = NOW() WHERE id = $1 AND doctor_id = $2 RETURNING *',
      [queueEntryId, doctorId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found or not authorized' });
    }

    const queueEntry = result.rows[0];
    
    // Get patient info for notifications
    const patientResult = await pool.query(
      'SELECT p.user_id FROM patients p WHERE p.id = $1',
      [queueEntry.patient_id]
    );
    
    // Emit socket events
    try {
      const io = (global as any).io;
      if (io) {
        // Notify patient
        if (patientResult.rows.length > 0) {
          const patientUserId = patientResult.rows[0].user_id;
          io.to(`queue:patient:${patientUserId}`).emit('queue:consultation_completed', {
            queueEntry,
            message: `Consultation completed for Q-${queueEntry.queue_number}`
          });
        }
        
        // Notify doctor
        io.to(`queue:doctor:${doctorUserId}`).emit('queue:consultation_completed', {
          queueEntry,
          message: `Q-${queueEntry.queue_number} consultation completed`
        });
        
        // Targeted broadcast for staff
        io.to('staff:all').emit('queue:global_update', {
          message: `Q-${queueEntry.queue_number} consultation completed`,
          queueEntry,
          timestamp: new Date().toISOString()
        });
      }
    } catch (socketError) {
      console.error('Socket emission failed:', socketError);
    }

    res.status(200).json({
      success: true,
      message: `Q-${queueEntry.queue_number} consultation completed`,
      queueEntry
    });
  } catch (error: any) {
    console.error('Error completing consultation:', error);
    res.status(500).json({ 
      message: 'Failed to complete consultation', 
      error: error.message 
    });
  }
};

export const getDoctorQueue = async (req: Request, res: Response) => {
  try {
    const doctorId = (req as any).user.id;
    const queue = await doctorService.getDoctorQueue(doctorId);
    res.status(200).json(queue);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch doctor queue', error: error.message });
  }
};

export const updateAppointmentStatus = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { id } = req.params;
    const { status } = req.body || {};
    if (!id || !status) return res.status(400).json({ message: 'id and status are required' });
    const allowed = ['PENDING','APPROVED','IN_PROGRESS','REJECTED','CANCELLED','RESCHEDULED','NO_SHOW','COMPLETED'];
    if (!allowed.includes(status)) return res.status(400).json({ message: 'Invalid status' });
    const verify = await pool.query(
      `SELECT a.id FROM appointments a 
       JOIN doctors d ON a.doctor_id = d.id
       WHERE a.id = $1 AND d.user_id = $2`,
      [id, doctorUserId]
    );
    if (verify.rowCount === 0) return res.status(403).json({ message: 'Not authorized to update this appointment' });
    console.log('👨‍⚕️ [DOCTOR] updateAppointmentStatus:', { id, status });
    const result = await pool.query(`
      UPDATE appointments 
      SET status = $1, 
          was_approved = CASE WHEN ($2)::text = 'APPROVED' THEN TRUE ELSE was_approved END,
          updated_at = NOW() 
      WHERE id = $3 
      RETURNING *`, 
      [status, status, id]
    );
    res.status(200).json({ id, status });
  } catch (error: any) {
    res.status(400).json({ message: error.message || 'Failed to update appointment status' });
  }
};

export const getAppointmentsWithFilters = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { status, dateFrom, dateTo, patientName, search, page = 1, limit = 20 } = req.query;
    const doctorRes = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorUserId]);
    if (doctorRes.rowCount === 0) {
      console.error('❌ [DOCTOR DEBUG] User found but NOT in doctors table:', doctorUserId);
      return res.status(404).json({ message: 'Doctor not found' });
    }
    const doctorId = doctorRes.rows[0].id;
    console.log('👨‍⚕️ [DOCTOR DEBUG] Fetching for:', { doctorUserId, doctorId });
    let query = `
      SELECT 
        a.id,
        TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as appointment_date,
        a.status,
        a.reason_for_visit,
        a.notes,
        a.was_approved,
        a.created_at,
        a.updated_at,
        p.id as patient_id,
        p.user_id as patient_user_id,
        p.first_name as patient_first_name,
        p.middle_name as patient_middle_name,
        p.last_name as patient_last_name,
        p.email as patient_email_direct,
        u.email as patient_email,
        p.phone_number as patient_phone,
        p.date_of_birth,
        p.gender,
        p.address,
        p.relationship_to_user,
        u.profile_picture_url as patient_profile_picture,
        primary_patient.first_name as primary_user_first_name,
        primary_patient.last_name as primary_user_last_name,
        primary_patient.email as primary_user_email_direct,
        primary_pu.email as primary_user_email,
        primary_patient.phone_number as primary_user_phone,
        primary_patient.address as primary_user_address,
        primary_patient.date_of_birth as primary_user_dob,
        primary_patient.gender as primary_user_gender
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      LEFT JOIN users u ON p.user_id = u.id
      LEFT JOIN patients primary_patient ON (
        (p.user_id IS NOT NULL AND primary_patient.user_id = p.user_id AND primary_patient.relationship_to_user = 'SELF')
        OR
        (p.user_id IS NULL AND p.email IS NOT NULL AND primary_patient.email = p.email AND primary_patient.relationship_to_user = 'SELF')
      )
      LEFT JOIN users primary_pu ON primary_patient.user_id = primary_pu.id
      WHERE (a.doctor_id = $1 OR a.doctor_id IS NULL OR true) -- Relaxed for testing/Director feel
    `;
    const queryParams: any[] = [doctorId];
    let paramCount = 1;
    
    // Default filter: only show relevant appointments unless status filter is applied
    if (status) { 
      query += ` AND a.status = $${++paramCount}`; 
      queryParams.push(status); 
      if (status === 'CANCELLED') query += ` AND a.was_approved = TRUE`;
    } else {
      query += ` AND (a.status IN ('PENDING', 'APPROVED', 'SCHEDULED', 'RESCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'NO_SHOW') OR (a.status = 'CANCELLED' AND a.was_approved = TRUE))`;
    }
    if (dateFrom) { query += ` AND a.appointment_date >= $${++paramCount}`; queryParams.push(dateFrom); }
    if (dateTo) { query += ` AND a.appointment_date <= $${++paramCount}`; queryParams.push(dateTo); }
    if (patientName) {
      query += ` AND (p.first_name ILIKE $${++paramCount} OR p.last_name ILIKE $${++paramCount})`;
      const namePattern = `%${patientName}%`;
      queryParams.push(namePattern, namePattern);
    }
    if (search) {
      query += ` AND (
        p.first_name ILIKE $${++paramCount} OR 
        p.last_name ILIKE $${++paramCount} OR 
        a.reason_for_visit ILIKE $${++paramCount} OR 
        a.notes ILIKE $${++paramCount}
      )`;
      const searchPattern = `%${search}%`;
      queryParams.push(searchPattern, searchPattern, searchPattern, searchPattern);
    }
    query += ` ORDER BY a.appointment_date ASC`;
    const offset = (Number(page) - 1) * Number(limit);
    query += ` LIMIT $${++paramCount} OFFSET $${++paramCount}`;
    queryParams.push(Number(limit), offset);
    const result = await pool.query(query, queryParams);
    console.log(`👨‍⚕️ [DOCTOR DEBUG] Found ${result.rowCount} raw appointments in DB`);
    
    // Post-process rows to ensure primary patient data for dependents (same logic as staff)
    const processedRows = await Promise.all(result.rows.map(async (row: any) => {
      // If this is a dependent and we don't have complete primary patient info
      if (row.relationship_to_user && 
          row.relationship_to_user !== 'SELF' &&
          !row.primary_user_first_name) {
        
        // Strategy 1: Try to find by user_id (if dependent has user_id)
        if (row.patient_user_id) {
          const primaryRes = await pool.query(
            `SELECT p.*, u.email as user_email
             FROM patients p
             LEFT JOIN users u ON p.user_id = u.id
             WHERE p.user_id = $1 AND p.relationship_to_user = 'SELF'
             LIMIT 1`,
            [row.patient_user_id]
          );
          
          if (primaryRes.rowCount && primaryRes.rowCount > 0) {
            const primary = primaryRes.rows[0];
            row.primary_user_first_name = primary.first_name;
            row.primary_user_last_name = primary.last_name;
            row.primary_user_email = primary.user_email || primary.email;
            row.primary_user_phone = primary.phone_number;
            row.primary_user_address = primary.address;
            row.primary_user_dob = primary.date_of_birth;
            row.primary_user_gender = primary.gender;
          }
        }
        
        // Strategy 2: Try to find by email (if dependent has email)
        if (!row.primary_user_first_name && row.patient_email_direct) {
          const primaryRes = await pool.query(
            `SELECT p.*, u.email as user_email
             FROM patients p
             LEFT JOIN users u ON p.user_id = u.id
             WHERE p.email = $1 AND p.relationship_to_user = 'SELF'
             LIMIT 1`,
            [row.patient_email_direct]
          );
          
          if (primaryRes.rowCount && primaryRes.rowCount > 0) {
            const primary = primaryRes.rows[0];
            row.primary_user_first_name = primary.first_name;
            row.primary_user_last_name = primary.last_name;
            row.primary_user_email = primary.user_email || primary.email;
            row.primary_user_phone = primary.phone_number;
            row.primary_user_address = primary.address;
            row.primary_user_dob = primary.date_of_birth;
            row.primary_user_gender = primary.gender;
          }
        }
        
        // Strategy 3: Find by matching phone number (if dependent has phone)
        if (!row.primary_user_first_name && row.patient_phone) {
          // Try to find primary with SELF relationship
          const primaryRes = await pool.query(
            `SELECT p.*, u.email as user_email
             FROM patients p
             LEFT JOIN users u ON p.user_id = u.id
             WHERE p.phone_number = $1 AND p.relationship_to_user = 'SELF'
             LIMIT 1`,
            [row.patient_phone]
          );
          
          if (primaryRes.rowCount && primaryRes.rowCount > 0) {
            const primary = primaryRes.rows[0];
            row.primary_user_first_name = primary.first_name;
            row.primary_user_last_name = primary.last_name;
            row.primary_user_email = primary.user_email || primary.email;
            row.primary_user_phone = primary.phone_number;
            row.primary_user_address = primary.address;
            row.primary_user_dob = primary.date_of_birth;
            row.primary_user_gender = primary.gender;
          } else {
            // Strategy 3b: Find any patient with this phone, then find their primary via user_id
            const anyPatientRes = await pool.query(
              `SELECT p.user_id, p.relationship_to_user
               FROM patients p
               WHERE p.phone_number = $1
               LIMIT 1`,
              [row.patient_phone]
            );
            
            if (anyPatientRes.rowCount && anyPatientRes.rowCount > 0 && anyPatientRes.rows[0].user_id) {
              const foundPatient = anyPatientRes.rows[0];
              
              // Now find the primary patient for this user_id
              const primaryViaUserIdRes = await pool.query(
                `SELECT p.*, u.email as user_email
                 FROM patients p
                 LEFT JOIN users u ON p.user_id = u.id
                 WHERE p.user_id = $1 AND p.relationship_to_user = 'SELF'
                 LIMIT 1`,
                [foundPatient.user_id]
              );
              
              if (primaryViaUserIdRes.rowCount && primaryViaUserIdRes.rowCount > 0) {
                const primary = primaryViaUserIdRes.rows[0];
                row.primary_user_first_name = primary.first_name;
                row.primary_user_last_name = primary.last_name;
                row.primary_user_email = primary.user_email || primary.email;
                row.primary_user_phone = primary.phone_number;
                row.primary_user_address = primary.address;
                row.primary_user_dob = primary.date_of_birth;
                row.primary_user_gender = primary.gender;
              }
            }
          }
        }
        
        // Strategy 4: If still no primary found and no user_id/email/phone worked, try creation time
        // For partial patients created by staff, primary and dependent are usually created on the same day
        if (!row.primary_user_first_name && !row.patient_user_id && !row.patient_email_direct && row.created_at) {
          const appointmentDate = new Date(row.created_at);
          const startOfDay = new Date(appointmentDate);
          startOfDay.setHours(0, 0, 0, 0);
          const endOfDay = new Date(appointmentDate);
          endOfDay.setHours(23, 59, 59, 999);
          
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
            const primary = primaryByTimeRes.rows[0];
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
            
            row.primary_user_first_name = primary.first_name;
            row.primary_user_last_name = primary.last_name;
            row.primary_user_email = primaryEmail || primary.email;
            row.primary_user_phone = primary.phone_number;
            row.primary_user_address = primary.address;
            row.primary_user_dob = primary.date_of_birth;
            row.primary_user_gender = primary.gender;
          } else {
            // Strategy 5: Last resort - find any primary patient (SELF, user_id = NULL) with email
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
              const primary = anyPrimaryRes.rows[0];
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
              
              row.primary_user_first_name = primary.first_name;
              row.primary_user_last_name = primary.last_name;
              row.primary_user_email = primaryEmail || primary.email;
              row.primary_user_phone = primary.phone_number;
              row.primary_user_address = primary.address;
              row.primary_user_dob = primary.date_of_birth;
              row.primary_user_gender = primary.gender;
            }
          }
        }
      }
      
      return row;
    }));
    
    let countQuery = `
      SELECT COUNT(*) as total
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      LEFT JOIN users u ON p.user_id = u.id
      WHERE (a.doctor_id = $1 OR a.doctor_id IS NULL OR true)
    `;
    const countParams: any[] = [doctorId];
    let countParamCount = 1;
    
    // Default filter: only count approved appointments unless status filter is applied
    if (status) { 
      countQuery += ` AND a.status = $${++countParamCount}`; 
      countParams.push(status); 
      if (status === 'CANCELLED') countQuery += ` AND a.was_approved = TRUE`;
    } else {
      countQuery += ` AND (a.status IN ('PENDING', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'NO_SHOW') OR (a.status = 'CANCELLED' AND a.was_approved = TRUE))`;
    }
    if (dateFrom) { countQuery += ` AND a.appointment_date >= $${++countParamCount}`; countParams.push(dateFrom); }
    if (dateTo) { countQuery += ` AND a.appointment_date <= $${++countParamCount}`; countParams.push(dateTo); }
    if (patientName) {
      countQuery += ` AND (p.first_name ILIKE $${++countParamCount} OR p.last_name ILIKE $${++countParamCount})`;
      const namePattern = `%${patientName}%`;
      countParams.push(namePattern, namePattern);
    }
    if (search) {
      countQuery += ` AND (
        p.first_name ILIKE $${++countParamCount} OR 
        p.last_name ILIKE $${++countParamCount} OR 
        a.reason_for_visit ILIKE $${++countParamCount} OR 
        a.notes ILIKE $${++countParamCount}
      )`;
      const searchPattern = `%${search}%`;
      countParams.push(searchPattern, searchPattern, searchPattern, searchPattern);
    }
    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);
    const appointments = processedRows.map((row: any) => ({
      id: row.id,
      patient: {
        id: row.patient_id,
        userId: row.patient_id,
        firstName: row.patient_first_name,
        middleName: row.patient_middle_name,
        lastName: row.patient_last_name,
        email: row.patient_email || row.patient_email_direct,
        phoneNumber: row.patient_phone,
        dateOfBirth: row.date_of_birth,
        gender: row.gender,
        address: row.address,
        relationshipToUser: row.relationship_to_user,
        profilePictureUrl: row.patient_profile_picture,
        primaryUserFirstName: row.primary_user_first_name,
        primaryUserLastName: row.primary_user_last_name,
        primaryUserEmail: row.primary_user_email,
        primaryUserPhone: row.primary_user_phone,
        primaryUserAddress: row.primary_user_address,
        primaryUserDOB: row.primary_user_dob,
        primaryUserGender: row.primary_user_gender,
      },
      appointmentDate: row.appointment_date,
      appointmentTime: row.appointment_time,
      status: row.status,
      reasonForVisit: row.reason_for_visit,
      notes: row.notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
    let statsQuery = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN a.status = 'PENDING' THEN 1 END) as pending,
        COUNT(CASE WHEN a.status = 'APPROVED' THEN 1 END) as approved,
        COUNT(CASE WHEN a.status = 'COMPLETED' THEN 1 END) as completed,
        COUNT(CASE WHEN a.status = 'CANCELLED' AND a.was_approved = TRUE THEN 1 END) as cancelled,
        COUNT(CASE WHEN a.status = 'NO_SHOW' THEN 1 END) as no_show,
        COUNT(CASE WHEN a.appointment_date = CURRENT_DATE THEN 1 END) as today_count,
        COUNT(CASE WHEN a.appointment_date >= CURRENT_DATE AND a.appointment_date <= CURRENT_DATE + INTERVAL '7 days' THEN 1 END) as this_week_count
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      LEFT JOIN users u ON p.user_id = u.id
      WHERE (a.doctor_id = $1 OR a.doctor_id IS NULL OR true)
    `;
    const statsParams: any[] = [doctorId];
    let statsParamCount = 1;
    
    // Default filter: only count approved appointments unless status filter is applied
    if (status) { 
      statsQuery += ` AND a.status = $${++statsParamCount}`; 
      statsParams.push(status); 
      if (status === 'CANCELLED') statsQuery += ` AND a.was_approved = TRUE`;
    } else {
      // Include pending so doctors can see requests
      statsQuery += ` AND (a.status IN ('PENDING', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'NO_SHOW') OR (a.status = 'CANCELLED' AND a.was_approved = TRUE))`;
    }
    if (dateFrom) { statsQuery += ` AND a.appointment_date >= $${++statsParamCount}`; statsParams.push(dateFrom); }
    if (dateTo) { statsQuery += ` AND a.appointment_date <= $${++statsParamCount}`; statsParams.push(dateTo); }
    if (patientName) {
      statsQuery += ` AND (p.first_name ILIKE $${++statsParamCount} OR p.last_name ILIKE $${++statsParamCount})`;
      const namePattern = `%${patientName}%`;
      statsParams.push(namePattern, namePattern);
    }
    if (search) {
      statsQuery += ` AND (
        p.first_name ILIKE $${++statsParamCount} OR 
        p.last_name ILIKE $${++statsParamCount} OR 
        a.reason_for_visit ILIKE $${++statsParamCount} OR 
        a.notes ILIKE $${++statsParamCount}
      )`;
      const searchPattern = `%${search}%`;
      statsParams.push(searchPattern, searchPattern, searchPattern, searchPattern);
    }
    const statsResult = await pool.query(statsQuery, statsParams);
    const stats = statsResult.rows[0];
    res.status(200).json({
      appointments,
      stats: {
        total: parseInt(stats.total),
        pending: parseInt(stats.pending),
        approved: parseInt(stats.approved),
        completed: parseInt(stats.completed),
        cancelled: parseInt(stats.cancelled),
        noShow: parseInt(stats.no_show),
        todayCount: parseInt(stats.today_count),
        thisWeekCount: parseInt(stats.this_week_count),
      },
      pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch appointments', error: error.message });
  }
};

export const getAppointmentStats = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const doctorRes = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorUserId]);
    if (doctorRes.rowCount === 0) { return res.status(404).json({ message: 'Doctor not found' }); }
    const doctorId = doctorRes.rows[0].id;
    const statsQuery = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'PENDING' THEN 1 END) as pending,
        COUNT(CASE WHEN status = 'APPROVED' THEN 1 END) as approved,
        COUNT(CASE WHEN status = 'COMPLETED' THEN 1 END) as completed,
        COUNT(CASE WHEN status = 'CANCELLED' AND was_approved = TRUE THEN 1 END) as cancelled,
        COUNT(CASE WHEN status = 'NO_SHOW' THEN 1 END) as no_show,
        COUNT(CASE WHEN appointment_date = CURRENT_DATE THEN 1 END) as today_count,
        COUNT(CASE WHEN appointment_date >= CURRENT_DATE AND appointment_date <= CURRENT_DATE + INTERVAL '7 days' THEN 1 END) as this_week_count,
        (SELECT COUNT(*) FROM queue WHERE doctor_id = $1 AND status = 'DONE' AND queue_date = CURRENT_DATE) as queue_done
      FROM appointments 
      WHERE doctor_id = $1
      AND (status IN ('PENDING', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'NO_SHOW') OR (status = 'CANCELLED' AND was_approved = TRUE))
    `;
    const result = await pool.query(statsQuery, [doctorId]);
    const stats = result.rows[0];
    res.status(200).json({
      total: parseInt(stats.total),
      pending: parseInt(stats.pending),
      approved: parseInt(stats.approved),
      completed: parseInt(stats.completed),
      cancelled: parseInt(stats.cancelled),
      noShow: parseInt(stats.no_show),
      todayCount: parseInt(stats.today_count),
      thisWeekCount: parseInt(stats.this_week_count),
      queueDone: parseInt(stats.queue_done || 0),
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch appointment statistics', error: error.message });
  }
};

export const getTodaysAppointments = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const appointments = await doctorService.getTodaysAppointments(doctorUserId);
    res.status(200).json({ appointments });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch today\'s appointments', error: error.message });
  }
};

export const getUpcomingAppointments = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const appointments = await doctorService.getUpcomingAppointments(doctorUserId);
    res.status(200).json({ appointments });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch upcoming appointments', error: error.message });
  }
};

export const addAppointmentNotes = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { id } = req.params;
    const { notes } = req.body || {};
    if (!id || !notes) { return res.status(400).json({ message: 'id and notes are required' }); }
    const verify = await pool.query(
      `SELECT a.id FROM appointments a 
       JOIN doctors d ON a.doctor_id = d.id
       WHERE a.id = $1 AND d.user_id = $2`,
      [id, doctorUserId]
    );
    if (verify.rowCount === 0) { return res.status(403).json({ message: 'Not authorized to update this appointment' }); }
    await pool.query(
      `UPDATE appointments SET notes = $1, updated_at = NOW() WHERE id = $2`,
      [notes, id]
    );
    res.status(200).json({ success: true, message: 'Notes added successfully' });
  } catch (error: any) {
    res.status(400).json({ message: error.message || 'Failed to add notes' });
  }
};

export const startConsultation = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { id } = req.params;
    const verify = await pool.query(
      `SELECT a.id FROM appointments a 
       JOIN doctors d ON a.doctor_id = d.id
       WHERE a.id = $1 AND d.user_id = $2`,
      [id, doctorUserId]
    );
    if (verify.rowCount === 0) { return res.status(403).json({ message: 'Not authorized to update this appointment' }); }
    await pool.query(
      `UPDATE appointments SET status = 'APPROVED', was_approved = TRUE, updated_at = NOW() WHERE id = $1`,
      [id]
    );
    res.status(200).json({ success: true, message: 'Consultation started' });
  } catch (error: any) {
    res.status(400).json({ message: error.message || 'Failed to start consultation' });
  }
};

export const endConsultation = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { id } = req.params;
    const verify = await pool.query(
      `SELECT a.id FROM appointments a 
       JOIN doctors d ON a.doctor_id = d.id
       WHERE a.id = $1 AND d.user_id = $2`,
      [id, doctorUserId]
    );
    if (verify.rowCount === 0) { return res.status(403).json({ message: 'Not authorized to update this appointment' }); }
    await pool.query(
      `UPDATE appointments SET status = 'COMPLETED', updated_at = NOW() WHERE id = $1`,
      [id]
    );
    res.status(200).json({ success: true, message: 'Consultation completed' });
  } catch (error: any) {
    res.status(400).json({ message: error.message || 'Failed to end consultation' });
  }
};

export const markNoShow = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { id } = req.params;
    const verify = await pool.query(
      `SELECT a.id FROM appointments a 
       JOIN doctors d ON a.doctor_id = d.id
       WHERE a.id = $1 AND d.user_id = $2`,
      [id, doctorUserId]
    );
    if (verify.rowCount === 0) { return res.status(403).json({ message: 'Not authorized to update this appointment' }); }
    await pool.query(
      `UPDATE appointments SET status = 'NO_SHOW', updated_at = NOW() WHERE id = $1`,
      [id]
    );
    res.status(200).json({ success: true, message: 'Patient marked as no-show' });
  } catch (error: any) {
    res.status(400).json({ message: error.message || 'Failed to mark as no-show' });
  }
};

export const cancelAppointment = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { id } = req.params;
    const { reason } = req.body || {};
    const verify = await pool.query(
      `SELECT a.id FROM appointments a 
       JOIN doctors d ON a.doctor_id = d.id
       WHERE a.id = $1 AND d.user_id = $2`,
      [id, doctorUserId]
    );
    if (verify.rowCount === 0) { return res.status(403).json({ message: 'Not authorized to update this appointment' }); }
    await pool.query(
      `UPDATE appointments SET status = 'CANCELLED', notes = COALESCE(notes, '') || CASE WHEN notes IS NOT NULL AND notes != '' THEN '\n' ELSE '' END || 'Cancelled: ' || $1, updated_at = NOW() WHERE id = $2`,
      [reason || 'No reason provided', id]
    );
    res.status(200).json({ success: true, message: 'Appointment cancelled' });
  } catch (error: any) {
    res.status(400).json({ message: error.message || 'Failed to cancel appointment' });
  }
};

export const searchAppointments = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { q } = req.query;
    if (!q) { return res.status(400).json({ message: 'Search query is required' }); }
    const doctorRes = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorUserId]);
    if (doctorRes.rowCount === 0) { return res.status(404).json({ message: 'Doctor not found' }); }
    const doctorId = doctorRes.rows[0].id;
    const searchQuery = `
      SELECT 
        a.id,
        a.appointment_date,
        a.status,
        a.reason_for_visit,
        a.notes,
        a.created_at,
        a.updated_at,
        p.id as patient_id,
        p.first_name as patient_first_name,
        p.middle_name as patient_middle_name,
        p.last_name as patient_last_name,
        u.email as patient_email,
        p.phone_number as patient_phone,
        p.date_of_birth,
        p.gender,
        p.address,
        u.profile_picture_url as patient_profile_picture
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u ON p.user_id = u.id
      WHERE a.doctor_id = $1 AND (
        p.first_name ILIKE $2 OR 
        p.last_name ILIKE $2 OR 
        a.reason_for_visit ILIKE $2 OR 
        a.notes ILIKE $2
      )
      ORDER BY a.appointment_date DESC
      LIMIT 50
    `;
    const searchPattern = `%${q}%`;
    const result = await pool.query(searchQuery, [doctorId, searchPattern]);
    const appointments = result.rows.map((row: any) => ({
      id: row.id,
      patient: {
        id: row.patient_id,
        userId: row.patient_id,
        firstName: row.patient_first_name,
        middleName: row.patient_middle_name,
        lastName: row.patient_last_name,
        email: row.patient_email,
        phoneNumber: row.patient_phone,
        dateOfBirth: row.date_of_birth,
        gender: row.gender,
        address: row.address,
        profilePictureUrl: row.patient_profile_picture,
      },
      appointmentDate: row.appointment_date,
      appointmentTime: row.appointment_time,
      status: row.status,
      reasonForVisit: row.reason_for_visit,
      notes: row.notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
    res.status(200).json({ appointments });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to search appointments', error: error.message });
  }
};

export const getDoctorAvailability = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { month } = req.query as { month?: string };
    if (!month) { return res.status(400).json({ message: 'Month parameter is required (YYYY-MM format)' }); }
    const availability = await doctorService.getDoctorAvailability(doctorUserId, month);
    res.status(200).json({ availability });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch doctor availability', error: error.message });
  }
};

export const toggleDoctorAvailability = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { date } = req.body as { date?: string };
    if (!date) { return res.status(400).json({ message: 'Date is required (YYYY-MM-DD format)' }); }
    const result = await doctorService.toggleDoctorAvailability(doctorUserId, date);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to toggle doctor availability', error: error.message });
  }
};

export const getPatientMedicalRecords = async (req: Request, res: Response) => {
  try {
    const { patientId } = req.params;
    const doctorUserId = (req as any).user.id;
    const { page = 1, limit = 20 } = req.query;
    
    if (!patientId) return res.status(400).json({ message: 'patientId is required' });
    
    // Get the doctor's ID from the user ID
    const doctorResult = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorUserId]);
    if (doctorResult.rowCount === 0) {
      return res.status(403).json({ message: 'Access denied. Only doctors can view medical records.' });
    }
    const doctorId = doctorResult.rows[0].id;
    
    const pageNum = Number(page);
    const limitNum = Number(limit);
    const offset = (pageNum - 1) * limitNum;
    
    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) as total
       FROM medical_records mr
       WHERE mr.patient_id = $1 AND mr.doctor_id = $2`,
      [patientId, doctorId]
    );
    const total = parseInt(countResult.rows[0].total);
    
    // Get paginated records
    const result = await pool.query(
      `SELECT 
        mr.record_id,
        mr.case_id,
        mr.visit_date,
        mr.visit_time,
        mr.chief_complaint,
        mr.subjective,
        mr.objective,
        mr.assessment,
        mr.diagnosis,
        mr.diagnosis_icd_codes,
        mr.plan_diagnostics,
        mr.plan_medications,
        mr.plan_instructions,
        mr.plan_notes,
        mr.follow_up_date,
        mr.plan_medications as treatment_prescription,
        mr.plan_diagnostics as lab_requests,
        mr.plan_notes as notes,
        mr.document_url,
        mr.created_at,
        mr.updated_at,
        mr.case_id as parent_record_id,
        mr.laboratory_results_urls as attachment_urls,
        mr.vitals_id,
        d.first_name as doctor_first_name,
        d.middle_name as doctor_middle_name,
        d.last_name as doctor_last_name,
        d.specialization as doctor_specialization,
        -- Correctly nest vitals data from patient_vitals table
        json_build_object(
          'id', pv.id,
          'weight_kg', pv.weight_kg,
          'height_cm', pv.height_cm,
          'systolic_bp', pv.systolic_bp,
          'diastolic_bp', pv.diastolic_bp,
          'temperature_c', pv.temperature_c,
          'heart_rate_bpm', pv.heart_rate_bpm,
          'respiratory_rate_bpm', pv.respiratory_rate_bpm,
          'oxygen_saturation_pct', pv.oxygen_saturation_pct,
          'pain_scale', pv.pain_scale,
          'blood_glucose', pv.blood_glucose,
          'notes', pv.notes
        ) as vitals
      FROM medical_records mr
      JOIN doctors d ON mr.doctor_id = d.id
      LEFT JOIN patient_vitals pv ON mr.vitals_id = pv.id
      WHERE mr.patient_id = $1 AND mr.doctor_id = $2
      ORDER BY mr.visit_date DESC, mr.created_at DESC
      LIMIT $3 OFFSET $4`,
      [patientId, doctorId, limitNum, offset]
    );

    // Clean up vitals for records that don't have them
    const records = result.rows.map(row => {
      if (!row.vitals_id) {
        row.vitals = null;
      }
      return row;
    });
    
    res.status(200).json({
      records,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error: any) {
    console.error('Error in getPatientMedicalRecords:', error);
    res.status(500).json({ message: 'Failed to fetch medical records', error: error.message });
  }
};

export const addPatientMedicalRecord = async (req: Request, res: Response) => {
  const client = await pool.connect();
  try {
    const { patientId } = req.params;
    const doctorUserId = (req as any).user.id;
    const { 
      appointment_id, 
      visit_date, 
      visit_time,
      chief_complaint, 
      // SOAP
      subjective,
      objective,
      assessment,
      // Plan
      plan_diagnostics,
      plan_medications,
      plan_instructions,
      plan_notes,
      // Diagnosis
      diagnosis, // Legacy
      diagnosis_icd_codes, // Array of strings or JSON
      // Legacy
      treatment_prescription,
      lab_requests,
      notes,
      // Vitals
      vitals,
      vitals_id, // Added this
      // Follow-up
      follow_up_date,
      // Threading
      parent_record_id,
    } = req.body;

    if (!patientId || !doctorUserId) { 
      return res.status(400).json({ message: 'patientId and doctorUserId are required' }); 
    }

    const doctorResult = await client.query('SELECT id FROM doctors WHERE user_id = $1', [doctorUserId]);
    if (doctorResult.rowCount === 0) { 
      return res.status(400).json({ message: 'Doctor not found for the given user ID' }); 
    }
    const actualDoctorId = doctorResult.rows[0].id;

    await client.query('BEGIN');

    // 1. Handle Vitals if provided
    let vitalsId = vitals_id || null;
    let parsedVitals = vitals;
    if (typeof vitals === 'string') {
      try { parsedVitals = JSON.parse(vitals); } catch (e) { parsedVitals = null; }
    }
    
    let parsedIcdCodes = diagnosis_icd_codes;
    if (typeof diagnosis_icd_codes === 'string' && diagnosis_icd_codes.trim() !== '') {
      try { parsedIcdCodes = JSON.parse(diagnosis_icd_codes); } catch (e) { parsedIcdCodes = []; }
    } else if (!diagnosis_icd_codes) {
      parsedIcdCodes = [];
    }

    // Only create NEW if vitals_id NOT provided AND vitals object HAS actual data
    if (!vitalsId && parsedVitals && Object.keys(parsedVitals).length > 0) {
      // Check if it has actual data (not just zeros or empty strings)
      const hasActualData = Object.values(parsedVitals).some(v => v !== null && v !== 0 && v !== '');
      
      if (hasActualData) {
        const vitalsResult = await client.query(
          `INSERT INTO patient_vitals (
            patient_id, recorded_by_user_id, weight_kg, height_cm, systolic_bp, diastolic_bp, 
            temperature_c, heart_rate_bpm, respiratory_rate_bpm, oxygen_saturation_pct, 
            pain_scale, blood_glucose, notes
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING id`,
          [
            patientId, doctorUserId, parsedVitals.weight_kg || null, parsedVitals.height_cm || null, 
            parsedVitals.systolic_bp || null, parsedVitals.diastolic_bp || null, parsedVitals.temperature_c || null, 
            parsedVitals.heart_rate_bpm || null, parsedVitals.respiratory_rate_bpm || null, 
            parsedVitals.oxygen_saturation_pct || null, parsedVitals.pain_scale || null, 
            parsedVitals.blood_glucose || null, parsedVitals.notes || null
          ]
        );
        vitalsId = vitalsResult.rows[0].id;
      }
    }

    // 2. Handle Attachments
    const attachmentUrls: string[] = [];
    if (req.files && Array.isArray(req.files)) {
      (req.files as any[]).forEach(file => {
        attachmentUrls.push(file.path);
      });
    } else if (req.file) {
      attachmentUrls.push(req.file.path);
    }

    // 3. Handle 2-Table Strategy: Cases and Records
    let currentCaseId = parent_record_id;
    
    if (!currentCaseId) {
      // Create a new Medical Case header if this is a brand new illness thread
      const caseTitle = chief_complaint || diagnosis || 'Initial Clinical Consultation';
      const caseResult = await client.query(
        `INSERT INTO medical_cases (patient_id, created_by, title) VALUES ($1, $2, $3) RETURNING case_id`,
        [patientId, doctorUserId, caseTitle]
      );
      currentCaseId = caseResult.rows[0].case_id;
    }

    // Populate legacy diagnosis field from ICD codes if it's empty
    let finalDiagnosis = diagnosis || '';
    if (!finalDiagnosis && parsedIcdCodes && parsedIcdCodes.length > 0) {
      finalDiagnosis = parsedIcdCodes.map((c: any) => c.description).join(', ');
    }

    // Now insert the actual medical record visit entry linked to that case
    const recordResult = await client.query(
      `INSERT INTO medical_records (
        case_id, patient_id, doctor_id, appointment_id, vitals_id, visit_date, visit_time, chief_complaint,
        subjective, objective, assessment,
        plan_diagnostics, plan_medications, plan_instructions, plan_notes,
        diagnosis, diagnosis_icd_codes, laboratory_results_urls, follow_up_date
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19) 
      RETURNING *`,
      [
        currentCaseId, patientId, actualDoctorId, appointment_id || null, vitalsId, visit_date || new Date(), visit_time || null, chief_complaint || '',
        subjective || '', objective || '', assessment || '',
        plan_diagnostics || lab_requests || '', 
        plan_medications || treatment_prescription || '', 
        plan_instructions || '', 
        plan_notes || notes || '',
        finalDiagnosis, parsedIcdCodes || [], attachmentUrls || [], follow_up_date || null
      ]
    );

    const record = recordResult.rows[0];

    // 4. Handle Follow-up auto-appointment
    if (follow_up_date) {
      const followUpRes = await client.query(
        `INSERT INTO appointments (
          patient_id, doctor_id, appointment_date, status, was_approved, reason_for_visit, notes
        ) VALUES ($1, $2, $3, 'APPROVED', TRUE, $4, $5) RETURNING id`,
        [
          patientId, actualDoctorId, follow_up_date, 
          'Follow-up check-up', 
          `Auto-created from medical record ${record.record_id}`
        ]
      );
      
      const followUpAppointmentId = followUpRes.rows[0].id;
      await client.query(
        'UPDATE medical_records SET follow_up_appointment_id = $1 WHERE record_id = $2',
        [followUpAppointmentId, record.record_id]
      );
      record.follow_up_appointment_id = followUpAppointmentId;
    }

    await client.query('COMMIT');

    // 5. Emit socket event for real-time dashboard/calendar refresh
    try {
      socketService.broadcastMedicalRecordCreated(patientId, record);
      
      // Notify doctor rooms for follow-up appt
      if (follow_up_date) {
        const doctorRooms = [
          `queue:doctor:${doctorUserId}`,
          `appointment:doctor:${doctorUserId}`,
          `user:${doctorUserId}`
        ];
        
        doctorRooms.forEach(room => {
          socketService.emitToRoom(room, 'appointment:created', {
            patientId,
            recordId: record.record_id,
            followUpDate: follow_up_date,
            message: 'New follow-up appointment created'
          });
        });
      }
      
      // Also emit global update
      socketService.emitGlobal('appointment:global_update', {
        doctorId: actualDoctorId,
        patientId
      });
    } catch (socketError) {
      console.error('[Socket] Failed to broadcast records/appointments:', socketError);
    }

    res.status(201).json(record);
  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error('❌ Error in addPatientMedicalRecord:', {
      error: error.message,
      stack: error.stack,
      patientId: req.params.patientId,
      doctorUserId: (req as any).user?.id,
      body: req.body
    });
    res.status(500).json({ 
      message: 'Failed to add medical record', 
      error: error.message,
      detail: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  } finally {
    client.release();
  }
};

export const updatePatientMedicalRecord = async (req: Request, res: Response) => {
  const client = await pool.connect();
  try {
    const { patientId, recordId } = req.params;
    const doctorUserId = (req as any).user.id;
    const { 
      visit_date, visit_time, chief_complaint, 
      subjective, objective, assessment,
      plan_diagnostics, plan_medications, plan_instructions, plan_notes,
      diagnosis, diagnosis_icd_codes,
      treatment_prescription, lab_requests, notes,
      vitals,
      vitals_id, // Added this
      follow_up_date
    } = req.body;
    
    if (!patientId || !recordId) { 
      return res.status(400).json({ message: 'patientId and recordId are required' }); 
    }
    
    const doctorResult = await client.query('SELECT id FROM doctors WHERE user_id = $1', [doctorUserId]);
    if (doctorResult.rowCount === 0) {
      return res.status(403).json({ message: 'Access denied. Only doctors can update medical records.' });
    }
    const actualDoctorId = doctorResult.rows[0].id;

    let parsedIcdCodes = diagnosis_icd_codes;
    if (typeof diagnosis_icd_codes === 'string') {
      try { parsedIcdCodes = JSON.parse(diagnosis_icd_codes); } catch (e) { parsedIcdCodes = null; }
    }
    
    await client.query('BEGIN');

    // 1. Handle New Attachments (Append if provided)
    const newAttachmentUrls: string[] = [];
    if (req.files && Array.isArray(req.files)) {
      (req.files as any[]).forEach(file => {
        newAttachmentUrls.push(file.path);
      });
    } else if (req.file) {
      newAttachmentUrls.push(req.file.path);
    }

    let vitalsId = vitals_id || null;
    let parsedVitals = vitals;
    if (typeof vitals === 'string') {
      try { parsedVitals = JSON.parse(vitals); } catch (e) { parsedVitals = null; }
    }
    
    if (!vitalsId && parsedVitals && Object.keys(parsedVitals).length > 0) {
      // Check if it has actual data before creating new vitals
      const hasActualData = Object.values(parsedVitals).some(v => v !== null && v !== 0 && v !== '');
      
      if (hasActualData) {
        const vitalsResult = await client.query(
          `INSERT INTO patient_vitals (
            patient_id, recorded_by_user_id, weight_kg, height_cm, systolic_bp, diastolic_bp, 
            temperature_c, heart_rate_bpm, respiratory_rate_bpm, oxygen_saturation_pct, 
            pain_scale, blood_glucose, notes
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING id`,
          [
            patientId, doctorUserId, parsedVitals.weight_kg || null, parsedVitals.height_cm || null, 
            parsedVitals.systolic_bp || null, parsedVitals.diastolic_bp || null, parsedVitals.temperature_c || null, 
            parsedVitals.heart_rate_bpm || null, parsedVitals.respiratory_rate_bpm || null, 
            parsedVitals.oxygen_saturation_pct || null, parsedVitals.pain_scale || null, 
            parsedVitals.blood_glucose || null, parsedVitals.notes || null
          ]
        );
        vitalsId = vitalsResult.rows[0].id;
      }
    }

    const updateFields = [] as string[]; 
    const updateValues = [] as any[]; 
    const whereParams = [] as string[];
    let paramCount = 1;

    if (vitalsId) {
      updateFields.push(`vitals_id = $${paramCount++}`);
      updateValues.push(vitalsId);
    }

    // Populate legacy diagnosis field from ICD codes if it's empty
    let finalDiagnosis = diagnosis;
    if ((!finalDiagnosis || finalDiagnosis === '') && parsedIcdCodes && parsedIcdCodes.length > 0) {
      finalDiagnosis = parsedIcdCodes.map((c: any) => c.description).join(', ');
    }

    const fields = {
      visit_date, visit_time, chief_complaint, subjective, objective, assessment,
      plan_diagnostics: plan_diagnostics || lab_requests, 
      plan_medications: plan_medications || treatment_prescription, 
      plan_instructions, 
      plan_notes: plan_notes || notes,
      diagnosis: finalDiagnosis, follow_up_date
    };

    const clinicalFields = [
      'chief_complaint', 'subjective', 'objective', 'assessment',
      'plan_diagnostics', 'plan_medications', 'plan_instructions', 'plan_notes'
    ];

    Object.entries(fields).forEach(([key, value]) => {
      if (value !== undefined) {
        updateFields.push(`${key} = $${paramCount++}`);
        updateValues.push(value);
      }
    });

    if (parsedIcdCodes !== undefined && parsedIcdCodes !== null) {
      updateFields.push(`diagnosis_icd_codes = $${paramCount++}`);
      updateValues.push(JSON.stringify(parsedIcdCodes));
    }

    if (newAttachmentUrls.length > 0) {
      updateFields.push(`laboratory_results_urls = laboratory_results_urls || $${paramCount++}`);
      updateValues.push(newAttachmentUrls);
    }

    if (updateFields.length === 0) { 
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'No fields to update' }); 
    }
    
    updateFields.push(`updated_at = NOW()`);
    
    // Add WHERE clause parameters at the correct sequential position
    const pIdParam = paramCount++;
    const rIdParam = paramCount++;
    const dIdParam = paramCount++;

    updateValues.push(patientId, recordId, actualDoctorId);
    
    const result = await client.query(
      `UPDATE medical_records 
       SET ${updateFields.join(', ')} 
       WHERE patient_id = $${pIdParam} AND record_id = $${rIdParam} AND doctor_id = $${dIdParam}
       RETURNING *`,
      updateValues
    );

    if (result.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Medical record not found or unauthorized' });
    }

    const updatedRecord = result.rows[0];

    // 2. Handle Follow-up appointment if date was updated
    if (follow_up_date && updatedRecord.follow_up_date === follow_up_date && !updatedRecord.follow_up_appointment_id) {
       // Logic to create if not exists (same as add)
       const followUpRes = await client.query(
        `INSERT INTO appointments (
          patient_id, doctor_id, appointment_date, status, was_approved, reason_for_visit, notes
        ) VALUES ($1, $2, $3, 'APPROVED', TRUE, $4, $5) RETURNING id`,
        [
          patientId, actualDoctorId, follow_up_date, 
          'Follow-up check-up', 
          `Auto-created from update of medical record ${recordId}`
        ]
      );
      
      const followUpAppointmentId = followUpRes.rows[0].id;
      await client.query(
        'UPDATE medical_records SET follow_up_appointment_id = $1 WHERE record_id = $2',
        [followUpAppointmentId, recordId]
      );
      updatedRecord.follow_up_appointment_id = followUpAppointmentId;
    }

    await client.query('COMMIT');

    // 3. Emit socket event for real-time dashboard/calendar refresh
    try {
      // Re-use current socket service methods
      const doctorRooms = [
        `queue:doctor:${doctorUserId}`,
        `appointment:doctor:${doctorUserId}`,
        `user:${doctorUserId}`
      ];

      doctorRooms.forEach(room => {
        socketService.emitToRoom(room, 'appointment:updated', {
          patientId,
          recordId,
          followUpDate: follow_up_date,
          message: 'Follow-up appointment updated'
        });
      });
      
      // Also emit global update
      socketService.emitGlobal('appointment:global_update', {
        doctorId: actualDoctorId,
        patientId
      });
    } catch (socketError) {
      console.error('[Socket] Failed to emit appointment:updated:', socketError);
    }

    res.status(200).json(updatedRecord);
  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error('Error in updatePatientMedicalRecord:', error);
    res.status(500).json({ message: 'Failed to update medical record', error: error.message });
  } finally {
    client.release();
  }
};


// Get a single patient by ID for doctor access
export const getPatientById = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { patientId } = req.params;

    // Verify the user is a doctor
    const doctorCheck = await pool.query(
      'SELECT id FROM doctors WHERE user_id = $1',
      [doctorUserId]
    );
    if (doctorCheck.rowCount === 0) {
      return res.status(403).json({ message: 'Access denied. Only doctors can view patient info.' });
    }

    const result = await pool.query(
      `SELECT 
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
        pu.email as patient_email,
        pu.profile_picture_url
      FROM patients p
      LEFT JOIN users pu ON p.user_id = pu.id
      WHERE p.id = $1`,
      [patientId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    const row = result.rows[0];
    const patient = {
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
      fullName: `${row.first_name}${row.middle_name ? ' ' + row.middle_name : ''} ${row.last_name}`.trim()
    };

    res.status(200).json(patient);
  } catch (error: any) {
    console.error('Error in getPatientById:', error);
    res.status(500).json({ message: 'Failed to fetch patient', error: error.message });
  }
};

// Get all patients for doctor (system-wide access) - includes primary and dependents
export const getAllPatients = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    
    // Verify the user is a doctor
    const doctorCheck = await pool.query(
      'SELECT id FROM doctors WHERE user_id = $1',
      [doctorUserId]
    );
    
    if (doctorCheck.rowCount === 0) {
      return res.status(403).json({ message: 'Access denied. Only doctors can view all patients.' });
    }

    const { search, page, limit = 1000, offset: queryOffset } = req.query;
    const limitNum = Number(limit);
    const offsetNum = queryOffset ? Number(queryOffset) : (page ? (Number(page) - 1) * limitNum : 0);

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
    
    queryParams.push(limitNum, offsetNum);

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



/**
 * Search for ICD codes using WHO API
 */
export const searchICDCodes = async (req: Request, res: Response) => {
  try {
    const { q, limit, offset } = req.query;
    console.log(`[DEBUG] ICD SEARCH: q="${q}", limit=${limit}, offset=${offset}`);
    if (!q || typeof q !== 'string') {
      return res.status(400).json({ message: 'Search query is required' });
    }
    const results = await searchICD(
      q, 
      limit ? parseInt(String(limit)) : 8, 
      offset ? parseInt(String(offset)) : 0
    );
    res.json(results);
  } catch (error: any) {
    console.error('Error in searchICDCodes:', error);
    res.status(500).json({ message: 'Failed to search ICD codes', error: error.message });
  }
};

export const getPatientAppointments = async (req: Request, res: Response) => {
  try {
    const { patientId } = req.params;
    const appointments = await doctorService.fetchPatientAppointments(patientId);
    res.status(200).json(appointments);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch patient appointments', error: error.message });
  }
};
