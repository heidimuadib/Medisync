import { Request, Response } from 'express';
import { pool } from '../../../config/database';
import { socketService } from '../../../services/socket.service';
import { sendPushNotification, getBestUserPushToken } from '../notifications/notifications.controller';
import { sendAppointmentApprovalEmail } from '../../../services/email.service';
import * as doctorService from '../doctor/doctor.service';

export const getAllAppointments = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    // Allow both STAFF and ADMIN roles to access appointments
    if (user.role !== 'STAFF' && user.role !== 'ADMIN') { 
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
      // If this is a dependent and we don't have complete primary patient info
      if (row.patient_relationship_to_user && 
          row.patient_relationship_to_user !== 'SELF') {
        
        // Always try to find primary patient if not found or incomplete
        const needsPrimaryData = !row.primary_user_first_name || !row.primary_user_phone || !row.primary_user_address;
        
        if (needsPrimaryData) {
          console.log('🔍 DEBUG: Looking for primary patient for dependent:', {
            relationship: row.patient_relationship_to_user,
            patient_user_id: row.patient_user_id,
            patient_email: row.patient_email,
            patient_email_direct: row.patient_email_direct,
            has_primary_name: !!row.primary_user_first_name,
            has_primary_phone: !!row.primary_user_phone,
          });
        
        // Strategy 1: If dependent has user_id, find primary by user_id
        if (row.patient_user_id) {
          const primaryByUserIdRes = await pool.query(
            `SELECT first_name, last_name, email, phone_number, address, date_of_birth, gender, user_id
             FROM patients 
             WHERE user_id = $1 
             AND relationship_to_user = 'SELF'
             LIMIT 1`,
            [row.patient_user_id]
          );
          
          if (primaryByUserIdRes.rowCount && primaryByUserIdRes.rowCount > 0) {
            const primary = primaryByUserIdRes.rows[0];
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
            
            console.log('✅ DEBUG: Found primary patient via user_id:', {
              name: `${primary.first_name} ${primary.last_name}`,
              email: primaryEmail || primary.email,
              phone: primary.phone_number,
            });
          }
        }
        
        // Strategy 2: If still no primary found and dependent has NULL user_id (partial patient), find by email
        if ((!row.primary_user_first_name || !row.primary_user_phone) && !row.patient_user_id) {
          console.log('🔍 DEBUG: Trying to find primary by email (partial patient)');
          const emailToSearch = row.patient_email || row.patient_email_direct;
          if (emailToSearch) {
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
              
              row.primary_user_first_name = primary.first_name;
              row.primary_user_last_name = primary.last_name;
              row.primary_user_email = primaryEmail || primary.email;
              row.primary_user_phone = primary.phone_number;
              row.primary_user_address = primary.address;
              row.primary_user_dob = primary.date_of_birth;
              row.primary_user_gender = primary.gender;
              
              console.log('✅ DEBUG: Found primary patient via email:', {
                name: `${primary.first_name} ${primary.last_name}`,
                email: primaryEmail || primary.email,
                phone: primary.phone_number,
              });
            } else {
              console.log('❌ DEBUG: No primary patient found by email:', emailToSearch);
            }
          } else {
            console.log('❌ DEBUG: No email to search for primary patient');
            
            // Strategy 3: If no email, try to find primary patient created on the same day or recently
            // For partial patients created by staff, primary and dependent are usually created on the same day
            if (row.created_at) {
              console.log('🔍 DEBUG: Trying to find primary by creation time (partial patient fallback)');
              
              // Try to find primary created on the same day (primary and dependent are usually created together)
              const appointmentDate = new Date(row.created_at);
              const startOfDay = new Date(appointmentDate);
              startOfDay.setHours(0, 0, 0, 0);
              const endOfDay = new Date(appointmentDate);
              endOfDay.setHours(23, 59, 59, 999);
              
              console.log('🔍 DEBUG: Searching for primary patient created between:', {
                start: startOfDay.toISOString(),
                end: endOfDay.toISOString(),
                appointment_created: row.created_at
              });
              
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
                
                console.log('✅ DEBUG: Found primary patient via creation time (fallback):', {
                  name: `${primary.first_name} ${primary.last_name}`,
                  email: primaryEmail || primary.email,
                  phone: primary.phone_number,
                });
              } else {
                console.log('❌ DEBUG: No primary patient found by creation time');
                
                // Strategy 4: Last resort - find any primary patient (SELF, user_id = NULL) with email
                // This is a fallback for cases where we can't determine the exact primary
                console.log('🔍 DEBUG: Trying last resort - find any primary patient with email');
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
                  
                  console.log('✅ DEBUG: Found primary patient (last resort):', {
                    name: `${primary.first_name} ${primary.last_name}`,
                    email: primaryEmail || primary.email,
                    phone: primary.phone_number,
                  });
                }
              }
            }
          }
        }
        
        // Final check - log what we have
        if (row.patient_relationship_to_user !== 'SELF') {
          console.log('📊 DEBUG: Final primary patient data for dependent:', {
            primary_user_first_name: row.primary_user_first_name,
            primary_user_last_name: row.primary_user_last_name,
            primary_user_email: row.primary_user_email,
            primary_user_phone: row.primary_user_phone,
            primary_user_address: row.primary_user_address,
          });
        }
        } // Close if (needsPrimaryData)
      }
      return row;
    }));
    
    res.json(processedRows);
  } catch (error: any) {
    console.error('Error fetching appointments:', error);
    res.status(500).json({ message: 'Failed to fetch appointments', error: error.message });
  }
};

export const getAllQueueData = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    // Allow both STAFF and ADMIN roles to update appointment status
    if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }

    const query = `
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
        p.email as patient_email,
        d.first_name as doctor_first_name,
        d.middle_name as doctor_middle_name,
        d.last_name as doctor_last_name,
        d.specialization as doctor_specialization
        FROM queue q
      LEFT JOIN patients p ON q.patient_id = p.id
      LEFT JOIN doctors d ON q.doctor_id = d.id
      ORDER BY q.created_at DESC
    `;

    const result = await pool.query(query);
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
    if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }

    const { id } = req.params;
    const { status, reason } = req.body;
    
    console.log('🔍 Staff updating appointment status:', {
      appointmentId: id,
      status,
      reason,
      user_id: user.id
    });

    // Build the update query dynamically
    let updateQuery = 'UPDATE appointments SET status = $1, updated_at = NOW()';
    const queryParams = [status, id];
    let paramCount = 1;

    // Add reason to notes if provided
    if (reason && reason.trim()) {
      paramCount++;
      updateQuery += `, notes = COALESCE(notes, '') || $${paramCount}`;
      queryParams.splice(1, 0, `Rejection reason: ${reason.trim()}`);
    }

    updateQuery += ' WHERE id = $' + (paramCount + 1) + ' RETURNING *';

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
        // Global broadcast
        io.emit('appointment:updated', { appointment: full });
      } catch (socketError: any) {
        console.error('Error sending socket notifications:', socketError);
      }
    }

    // After updating appointment status
    if (status === 'APPROVED') {
      try {
        const { autoJoinQueueIfToday } = await import('../queue/queue.service');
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

            // Only send email if we have an email address
            if (patientEmail) {
              try {
                const doctorName = `${appointment.doctor_first_name || ''} ${appointment.doctor_middle_name || ''} ${appointment.doctor_last_name || ''}`.trim();
                const appointmentDate = appointment.appointment_date;
                // No specific time stored, appointments are date-only
                const appointmentTime: string | null = null;
                const doctorSpecialization = appointment.doctor_specialization;
                const reasonForVisit = appointment.reason_for_visit;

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
                // Log error but don't fail the request
                console.error('Error sending approval email:', emailError);
              }
            }
          } catch (error: any) {
            console.error('Error in email notification process:', error);
          }
        });
      }
    } else if (status === 'CANCELLED') {
      try {
        const { removeFromQueueIfCancelled } = await import('../queue/queue.service');
        await removeFromQueueIfCancelled(id);
      } catch (error: any) {
        console.error('⚠️ Error removing from queue:', error);
      }
    }
    
    // Send response immediately
    res.json(result.rows[0]);
  } catch (error: any) {
    console.error('Error updating appointment status:', error);
    res.status(500).json({ message: 'Failed to update appointment status', error: error.message });
  }
};

// Create appointment by staff (auto-approve + realtime emit)
export const createAppointmentByStaff = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    // Allow both STAFF and ADMIN roles to create appointments
    if (!user || (user.role !== 'STAFF' && user.role !== 'ADMIN')) {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }

    // New multi-form support: accept both primary and dependent blocks
    const {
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
      reasonForVisit
    } = req.body || {};

    console.log('DEBUG: Received appointment data:', {
      target,
      primary_first_name,
      primary_last_name,
      primary_phone,
      primary_gender,
      primary_dob,
      primary_address,
      dependent_first_name,
      dependent_last_name,
      dependent_relationship,
      dependent_gender,
      dependent_dob,
      dependent_phone,
      dependent_address,
    });

    if (!patientEmail || !appointmentDate || (!doctorUserId && !doctorId) || !target) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Make sure we always have a user and primary patient (SELF)
    let patientUserId: string | null = null;
    let primaryPatientId: string | null = null;

    // 1. Check if user exists first
    const userRes = await pool.query(`SELECT id FROM users WHERE email ILIKE $1 LIMIT 1`, [patientEmail]);
    if ((userRes?.rowCount || 0) > 0) {
      patientUserId = userRes.rows[0].id;
    } else {
      // For partial emails, don't create user account - create patient records with user_id = NULL
      // This allows for future merging when the user actually signs up
      patientUserId = null;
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
      // No user exists - check if there's already a patient record with this email
      const existingPatientRes = await pool.query(
        `SELECT id FROM patients WHERE email = $1 LIMIT 1`,
        [patientEmail]
      );
      
      if ((existingPatientRes?.rowCount || 0) > 0) {
        // Patient record already exists - use it
        primaryPatientId = existingPatientRes.rows[0].id;
        console.log('DEBUG: Using existing patient record:', primaryPatientId);
      } else {
        // No patient record exists - create partial patient record with user_id = NULL for future merging
        if (!primary_first_name || !primary_last_name) {
          return res.status(400).json({ message: 'Primary patient first name and last name are required.' });
        }
        
        console.log('DEBUG: Creating primary patient with params:', {
          user_id: null,
          first_name: primary_first_name,
          last_name: primary_last_name,
          phone_number: primary_phone || null,
          gender: primary_gender || null,
          date_of_birth: primary_dob || null,
          address: primary_address || null,
          email: patientEmail
        });
        
        const insPrimary = await pool.query(
          `INSERT INTO patients (user_id, first_name, middle_name, last_name, phone_number, gender, date_of_birth, address, relationship_to_user, profile_completed, email, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'SELF', false, $9, NOW(), NOW()) RETURNING id`,
          [null, primary_first_name, primary_middle_name || null, primary_last_name, primary_phone || null, primary_gender || null, primary_dob || null, primary_address || null, patientEmail]
        );
        primaryPatientId = insPrimary.rows[0].id;
      }
    }

    // If appointment is for primary/self
    if (target === 'SELF') {
      // Create the appointment for primary patient
      const doctorIdDb = doctorId ? doctorId : (doctorUserId
        ? (await pool.query('SELECT id FROM doctors WHERE user_id = $1 LIMIT 1', [doctorUserId])).rows[0]?.id : null);
      if (!doctorIdDb || !primaryPatientId) {
        return res.status(400).json({ message: 'Unable to resolve doctor or patient (self).' });
      }
      // Use string with ::date cast to avoid timezone issues
      const apptInsert = await pool.query(
        `INSERT INTO appointments (patient_id, doctor_id, appointment_date, status, reason_for_visit, created_at, updated_at)
         VALUES ($1, $2, $3::date, 'APPROVED', $4, NOW(), NOW()) RETURNING *`,
        [primaryPatientId, doctorIdDb, appointmentDate, reasonForVisit || null]
      );

      // 🔥 REAL-TIME: Emit appointment created event for primary patient
      const { socketService } = await import('../../../services/socket.service');
      socketService.broadcastAppointmentCreated(apptInsert.rows[0]);
      
      // 🔥 REAL-TIME: Emit to staff room for real-time dashboard updates
      socketService.emitToRoom('staff:all', 'appointment:staff_created', {
        ...apptInsert.rows[0],
        createdBy: 'staff',
        patientType: 'SELF',
        patientName: `${primary_first_name} ${primary_last_name}`,
        ts: Date.now()
      });
      // Auto-join logic
      const { autoJoinQueueIfToday } = await import('../queue/queue.service');
      await autoJoinQueueIfToday(apptInsert.rows[0].id);

      return res.status(201).json({ success: true, appointment: apptInsert.rows[0], patientType: 'SELF' });
    }

    // If appointment is for a dependent
    if (target === 'DEPENDENT') {
      // Validate required dependent fields
      if (!dependent_first_name || !dependent_last_name || !dependent_gender || !dependent_dob || !dependent_relationship) {
        return res.status(400).json({ message: 'Missing required dependent information.' });
      }
      
      console.log('DEBUG: Creating dependent patient with params:', {
        user_id: patientUserId,
        first_name: dependent_first_name,
        last_name: dependent_last_name,
        phone_number: dependent_phone || null,
        gender: dependent_gender,
        date_of_birth: dependent_dob,
        address: dependent_address || null,
        relationship_to_user: dependent_relationship,
        email: null // Dependents don't have their own email
      });
      
      // Create dependent patient record (no email - dependents don't have their own email)
      const insDep = await pool.query(
        `INSERT INTO patients (user_id, first_name, middle_name, last_name, phone_number, gender, date_of_birth, address, relationship_to_user, profile_completed, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, false, NOW(), NOW()) RETURNING id`,
        [patientUserId, dependent_first_name, dependent_middle_name || null, dependent_last_name, dependent_phone || null, dependent_gender, dependent_dob, dependent_address || null, dependent_relationship]
      );
      const dependentPatientId = insDep.rows[0].id;
      const doctorIdDb = doctorId ? doctorId : (doctorUserId
        ? (await pool.query('SELECT id FROM doctors WHERE user_id = $1 LIMIT 1', [doctorUserId])).rows[0]?.id : null);
      if (!doctorIdDb || !dependentPatientId) {
        return res.status(400).json({ message: 'Unable to resolve doctor or dependent patient.' });
      }
    // Use string with ::date cast to avoid timezone issues
    const apptInsert = await pool.query(
      `INSERT INTO appointments (patient_id, doctor_id, appointment_date, status, reason_for_visit, created_at, updated_at)
       VALUES ($1, $2, $3::date, 'APPROVED', $4, NOW(), NOW()) RETURNING *`,
        [dependentPatientId, doctorIdDb, appointmentDate, reasonForVisit || null]
      );

      // 🔥 REAL-TIME: Emit appointment created event for dependent patient
      const { socketService } = await import('../../../services/socket.service');
      socketService.broadcastAppointmentCreated(apptInsert.rows[0]);
      
      // 🔥 REAL-TIME: Emit to staff room for real-time dashboard updates
      socketService.emitToRoom('staff:all', 'appointment:staff_created', {
        ...apptInsert.rows[0],
        createdBy: 'staff',
        patientType: 'DEPENDENT',
        patientName: `${dependent_first_name} ${dependent_last_name}`,
        relationship: dependent_relationship,
        ts: Date.now()
      });
      const { autoJoinQueueIfToday } = await import('../queue/queue.service');
      await autoJoinQueueIfToday(apptInsert.rows[0].id);

      return res.status(201).json({ success: true, appointment: apptInsert.rows[0], patientType: 'DEPENDENT' });
    }

    return res.status(400).json({ message: 'Unknown appointment target.' });
  } catch (error: any) {
    console.error('Error creating appointment by staff:', error);
    return res.status(500).json({ message: 'Failed to create appointment', error: error.message });
  }
};

export const addPatientToQueue = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    // Allow both STAFF and ADMIN roles to update appointment status
    if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }

    const { patientId, doctorId, queueType, reasonForVisit } = req.body;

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
      [queueType, patientId, doctorId, nextQueueNumber, reasonForVisit, user.id]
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
    if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }

    // Update queue status from WAITING to ARRIVED using proper function to handle was_arrived_before_skip flag
    const { updateQueueStatus } = await import('../queue/queue.model');
    await updateQueueStatus(queueEntryId, 'ARRIVED', 'walk-in');
    
    const result = await pool.query(
      'SELECT * FROM queue WHERE id = $1',
      [queueEntryId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }

    const queueEntry = result.rows[0];
    
    // Get doctor info for notifications
    const doctorResult = await pool.query(
      'SELECT d.user_id FROM doctors d WHERE d.id = $1',
      [queueEntry.doctor_id]
    );
      
      // Emit socket events
      try {
        const io = (global as any).io;
      if (io && doctorResult.rows.length > 0) {
        const doctorUserId = doctorResult.rows[0].user_id;
        
        // Notify doctor that patient has arrived
          io.to(`queue:doctor:${doctorUserId}`).emit('queue:patient_arrived', {
            queueEntry,
            message: `Patient Q-${queueEntry.queue_number} has arrived`
          });
        
        // Broadcast full queue to doctor for real-time UI update
        const fullQueue = await doctorService.getDoctorQueue(doctorUserId);
        io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', fullQueue);
        
        // Global broadcast for staff
        io.emit('queue:global_update', {
          message: `Patient Q-${queueEntry.queue_number} has arrived`,
          queueEntry,
          timestamp: new Date().toISOString()
        });
        }
      } catch (socketError) {
        console.error('Socket emission failed:', socketError);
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
    // Allow both STAFF and ADMIN roles to update appointment status
    if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }
    // Fetch queue entry status first
    const currentQueueResult = await pool.query(
      'SELECT * FROM queue WHERE id = $1',
      [queueEntryId]
    );
    if (currentQueueResult.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }
    const currentQueueEntry = currentQueueResult.rows[0];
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
            io.to(`queue:patient:${patientUserId}`).emit('queue:patient_recalled', {
              queueEntry: currentQueueEntry,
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
            
            io.emit('queue:global_update', {
              message: `Recall: Q-${currentQueueEntry.queue_number}`,
              queueEntry: currentQueueEntry,
              timestamp: new Date().toISOString()
            });
            
            const doctorResult = await pool.query('SELECT d.user_id FROM doctors d WHERE d.id = $1', [currentQueueEntry.doctor_id]);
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
      
      return res.status(200).json({
        success: true,
        message: `Recall sent for Q-${currentQueueEntry.queue_number} (already in CALLING status)`,
        queueEntry: currentQueueEntry
      });
    }
    
    // Proceed with normal call operation if not already calling using proper function to preserve was_arrived_before_skip flag
    const { updateQueueStatus } = await import('../queue/queue.model');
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
          io.to(`queue:patient:${patientUserId}`).emit('queue:patient_called', {
            queueEntry,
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
          
          const doctorResult = await pool.query('SELECT d.user_id FROM doctors d WHERE d.id = $1', [queueEntry.doctor_id]);
          if (doctorResult.rows.length > 0) {
            const doctorUserId = doctorResult.rows[0].user_id;
            io.to(`queue:doctor:${doctorUserId}`).emit('queue:patient_called', {
              queueEntry,
              message: `Now Calling: Q-${queueEntry.queue_number}`
            });
            const fullQueue = await doctorService.getDoctorQueue(doctorUserId);
            io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', fullQueue);
          }
          
          io.emit('queue:global_update', {
            message: `Now Calling: Q-${queueEntry.queue_number}`,
            queueEntry,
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
    
    // Allow both STAFF and ADMIN roles to update appointment status
    if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }

    // Get current queue entry
    const result = await pool.query(
      'SELECT * FROM queue WHERE id = $1',
      [queueEntryId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }

    const queueEntry = result.rows[0];
    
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
          
          io.emit('queue:global_update', {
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

// Mark patient as no show (CALLING → CANCELLED)
export const markPatientAsNoShow = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    const { queueEntryId } = req.params;
    
    // Allow both STAFF and ADMIN roles to update appointment status
    if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Access denied. Staff or Admin role required.' });
    }

    // Update queue status from CALLING to CANCELLED using proper function to preserve was_arrived_before_skip flag
    const { updateQueueStatus } = await import('../queue/queue.model');
    await updateQueueStatus(queueEntryId, 'CANCELLED', 'walk-in');
    
    const result = await pool.query(
      'SELECT * FROM queue WHERE id = $1',
      [queueEntryId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }

    const queueEntry = result.rows[0];
    
    // Get doctor info for notifications
    const doctorResult = await pool.query(
      'SELECT d.user_id FROM doctors d WHERE d.id = $1',
      [queueEntry.doctor_id]
    );
    
    // Emit socket events
    try {
      const io = (global as any).io;
      if (io && doctorResult.rows.length > 0) {
        const doctorUserId = doctorResult.rows[0].user_id;
        io.to(`queue:doctor:${doctorUserId}`).emit('queue:patient_no_show', {
          queueEntry,
          message: `Q-${queueEntry.queue_number} marked as no show`
        });
        
        // Global broadcast for staff
        io.emit('queue:global_update', {
          message: `Q-${queueEntry.queue_number} marked as no show`,
          queueEntry,
          timestamp: new Date().toISOString()
        });
      }
    } catch (socketError) {
      console.error('Socket emission failed:', socketError);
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