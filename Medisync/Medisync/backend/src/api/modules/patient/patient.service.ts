import { pool } from '../../../config/database.js';

export const getPatientActivity = async (patientId: string) => {
  const result = await pool.query(
    `SELECT id, title, message as description, created_at as time
    FROM notifications
    WHERE user_id = $1
    ORDER BY created_at DESC
    LIMIT 10`,
    [patientId]
  );
  return result.rows.map((row: any) => ({
    id: row.id,
    title: row.title,
    time: new Date(row.time).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }),
    description: row.description,
  }));
};

export const getPatientHealthTips = async () => {
  return [
    { id: 'tip-1', title: 'Stay Hydrated', content: 'Drink at least 8 glasses of water a day.' },
    { id: 'tip-2', title: 'Regular Exercise', content: 'Aim for 30 minutes of moderate activity daily.' },
    { id: 'tip-3', title: 'Balanced Diet', content: 'Include fruits, vegetables, and lean proteins.' },
  ];
};

export const getPatientAppointments = async (patientIds: string | string[], filters: any = {}) => {
  
  // Handle both single patient ID and array of patient IDs
  const patientIdArray = Array.isArray(patientIds) ? patientIds : [patientIds];
  const patientIdPlaceholders = patientIdArray.map((_, index) => `$${index + 1}`).join(',');
  
  let query = `
    SELECT 
      a.id,
      TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as appointment_date,
      a.status,
      d.id as doctor_id,
      d.user_id as doctor_user_id,
      d.first_name as doctor_first_name,
      d.middle_name as doctor_middle_name,
      d.last_name as doctor_last_name,
      du.profile_picture_url as doctor_profile_picture_url,
      d.specialization as doctor_specialization,
      a.reason_for_visit,
      p.first_name as patient_first_name,
      p.middle_name as patient_middle_name,
      p.last_name as patient_last_name,
      p.relationship_to_user,
      p.date_of_birth as patient_date_of_birth,
      p.gender as patient_gender,
      p.address as patient_address,
      primary_patient.first_name as primary_user_first_name,
      primary_patient.last_name as primary_user_last_name
    FROM appointments a
    JOIN patients p ON a.patient_id = p.id
    JOIN doctors d ON a.doctor_id = d.id
    JOIN users du ON d.user_id = du.id
    LEFT JOIN patients primary_patient ON p.user_id = primary_patient.user_id AND primary_patient.relationship_to_user = 'SELF'
    WHERE p.id IN (${patientIdPlaceholders})
  `;
  
  const params = [...patientIdArray];
  let paramCount = patientIdArray.length;
  
  // Add status filter
  if (filters.status) {
    // Normalize input to array (handle string, array, and comma-separated string)
    const rawStatuses = Array.isArray(filters.status) ? filters.status : [filters.status];
    const statuses = rawStatuses.flatMap((s: any) => 
      typeof s === 'string' && s.includes(',') ? s.split(',').map((x: string) => x.trim()) : s
    );

    // Use IN clause for everything (works for single or multiple)
    if (statuses.length > 0) {
      const statusPlaceholders = statuses.map(() => `$${++paramCount}`).join(', ');
      query += ` AND a.status IN (${statusPlaceholders})`;
      params.push(...statuses);
    }
  }
  
  // Add date range filters
  if (filters.dateFrom) {
    paramCount++;
    query += ` AND a.appointment_date >= $${paramCount}`;
    params.push(filters.dateFrom);
  }
  
  if (filters.dateTo) {
    paramCount++;
    query += ` AND a.appointment_date <= $${paramCount}`;
    params.push(filters.dateTo);
  }
  
  // Add doctor name filter
  if (filters.doctorName) {
    paramCount++;
    query += ` AND (d.first_name ILIKE $${paramCount} OR d.last_name ILIKE $${paramCount})`;
    params.push(`%${filters.doctorName}%`);
  }
  
  // Add search filter
  if (filters.searchQuery) {
    paramCount++;
    query += ` AND (d.first_name ILIKE $${paramCount} OR d.last_name ILIKE $${paramCount} OR a.reason_for_visit ILIKE $${paramCount})`;
    params.push(`%${filters.searchQuery}%`);
  }
  
  // Add upcoming/past filters
  if (filters.showUpcoming === true) {
    query += ` AND a.appointment_date >= CURRENT_DATE`;
  } else if (filters.showPast === true) {
    // For "Past" filter, show all completed/rejected appointments regardless of date
    // The date filter is handled by dateTo parameter if provided
  } else if (filters.showUpcoming === false && filters.showPast === false) {
    // Show all (no date filter)
  } else if (filters.dateFrom && filters.dateTo) {
    // Specific date range (like "today" tab)
    // Don't add additional date filters since dateFrom and dateTo are already handled
  } else if (filters.status) {
    // If filtering by status only, don't add date filter
  } else {
    // Default: show upcoming appointments (only when no other filters)
    query += ` AND a.appointment_date >= CURRENT_DATE`;
  }
  
  query += ` ORDER BY a.appointment_date ASC`;
  
  const result = await pool.query(query, params);
  
  return result.rows.map((row: any) => ({
    id: row.id,
    appointment_date: row.appointment_date,
    reason_for_visit: row.reason_for_visit,
    doctor_first_name: row.doctor_first_name,
    doctor_middle_name: row.doctor_middle_name,
    doctor_last_name: row.doctor_last_name,
    appointmentDate: row.appointment_date,
    status: row.status,
    reasonForVisit: row.reason_for_visit,
    doctor: {
      // Expose both doctor row ID and doctor user ID so mobile can derive doctorUserId
      id: row.doctor_id,
      userId: row.doctor_user_id,
      first_name: row.doctor_first_name,
      middle_name: row.doctor_middle_name,
      last_name: row.doctor_last_name,
      specialization: row.doctor_specialization,
      profile_picture_url: row.doctor_profile_picture_url,
    },
    patient: {
      first_name: row.patient_first_name,
      middle_name: row.patient_middle_name,
      last_name: row.patient_last_name,
      relationship_to_user: row.relationship_to_user,
      date_of_birth: row.patient_date_of_birth,
      gender: row.patient_gender,
      address: row.patient_address,
      primary_user_first_name: row.primary_user_first_name,
      primary_user_last_name: row.primary_user_last_name,
    },
  }));
};

function normalizeTimeToHms(t?: string): string {
  if (!t) return '';
  if (/^\d{2}:\d{2}:\d{2}$/.test(t)) return t;
  if (/^\d{2}:\d{2}$/.test(t)) return `${t}:00`;
  const d = new Date(`2000-01-01T${t}`);
  if (!isNaN(d.getTime())) {
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }
  return t;
}

export const bookPatientAppointment = async (
  patientIdOrUserId: string,
  doctorUserId: string | undefined,
  appointmentDate: string,
  reasonForVisit?: string,
  doctorIdDirect?: string
) => {
  console.log('bookPatientAppointment called with:', {
    patientIdOrUserId,
    doctorUserId,
    appointmentDate,
    reasonForVisit,
    doctorIdDirect
  });

  // Check if the input is a patient ID (UUID format) or user ID
  let patientIdDb: string;
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(patientIdOrUserId);
  
  if (isUUID) {
    // Direct patient ID provided
    patientIdDb = patientIdOrUserId;
    console.log('Using direct patient ID:', patientIdDb);
  } else {
    // User ID provided, look up patient
    const patientRes = await pool.query(`SELECT id FROM patients WHERE user_id = $1`, [patientIdOrUserId]);
    if (patientRes.rowCount === 0) { 
      console.log('Patient not found for user:', patientIdOrUserId);
      throw new Error('Patient profile not found for current user'); 
    }
    patientIdDb = patientRes.rows[0].id as string;
    console.log('Found patient ID:', patientIdDb);
  }
  
  let doctorIdDb: string | undefined = undefined;
  if (doctorIdDirect) { 
    doctorIdDb = doctorIdDirect; 
    console.log('Using direct doctor ID:', doctorIdDb);
  }
  else if (doctorUserId) {
    console.log('Looking up doctor by user ID:', doctorUserId);
    const doctorRes = await pool.query(`SELECT id FROM doctors WHERE user_id = $1`, [doctorUserId]);
    if (doctorRes.rowCount === 0) { 
      console.log('Doctor not found for user ID:', doctorUserId);
      throw new Error('Doctor not found'); 
    }
    doctorIdDb = doctorRes.rows[0].id as string;
    console.log('Found doctor ID:', doctorIdDb);
  } else { 
    console.log('No doctor identifier provided');
    throw new Error('Doctor identifier is required'); 
  }

  // Block booking if doctor is marked as closed on this date
  const closedResult = await pool.query(
    'SELECT is_closed, reason FROM doctor_exceptions WHERE doctor_id = $1 AND exception_date = $2',
    [doctorIdDb, appointmentDate]
  );
  if (closedResult.rowCount && closedResult.rowCount > 0 && closedResult.rows[0].is_closed) {
    throw new Error(`The doctor is marked as CLOSED on ${appointmentDate}${closedResult.rows[0].reason ? ': ' + closedResult.rows[0].reason : ''}. Please choose another date or contact the clinic.`);
  }

  // For date-only bookings, check if patient already has an appointment on this date
  console.log('Checking for existing appointment on date:', { patientIdDb, appointmentDate });
  const conflictPatient = await pool.query(
    `SELECT 1 FROM appointments 
     WHERE patient_id = $1 AND appointment_date = $2
       AND status NOT IN ('CANCELLED','REJECTED')
     LIMIT 1`,
    [patientIdDb, appointmentDate]
  );
  if ((conflictPatient?.rowCount || 0) > 0) { 
    // Instead of throwing error, return existing appointment info
    const existingAppointment = await pool.query(
      `SELECT a.id, a.appointment_date, a.status, a.reason_for_visit,
              d.first_name as doctor_first_name, d.last_name as doctor_last_name, d.specialization
       FROM appointments a
       JOIN doctors d ON a.doctor_id = d.id
       WHERE a.patient_id = $1 AND a.appointment_date = $2
         AND a.status NOT IN ('CANCELLED','REJECTED')
       ORDER BY a.appointment_date ASC
       LIMIT 1`,
      [patientIdDb, appointmentDate]
    );
    
    if (existingAppointment.rows.length > 0) {
      const existing = existingAppointment.rows[0];
      throw new Error(`You already have an appointment on ${appointmentDate} with Dr. ${existing.doctor_first_name} ${existing.doctor_last_name}. Please choose a different date or cancel the existing appointment first.`);
    }
  }
  
  // Insert appointment with date only (no time)
  const insertRes = await pool.query(
    `INSERT INTO appointments (patient_id, doctor_id, appointment_date, status, reason_for_visit)
     VALUES ($1, $2, $3::date, 'PENDING', $4)
     RETURNING id, appointment_date`,
    [patientIdDb, doctorIdDb, appointmentDate, reasonForVisit || null]
  );
  return insertRes.rows[0];
};

export const cancelPatientAppointment = async (
  patientUserId: string,
  appointmentId: string,
  reason?: string
) => {
  const verify = await pool.query(
    `SELECT a.id, a.appointment_date, a.status 
     FROM appointments a
     JOIN patients p ON a.patient_id = p.id
     WHERE a.id = $1 AND p.user_id = $2 AND a.status NOT IN ('CANCELLED', 'REJECTED', 'COMPLETED', 'IN_PROGRESS', 'EXPIRED')`,
    [appointmentId, patientUserId]
  );
  if (verify.rowCount === 0) { 
    throw new Error('Appointment cannot be cancelled. It might be finished, already started, or already cancelled.'); 
  }

  const { appointment_date: aptDate } = verify.rows[0];
  const today = new Date();
  today.setHours(0,0,0,0);
  const appointmentDate = new Date(aptDate);
  appointmentDate.setHours(0,0,0,0);

  // 1. Same-day / Past-date restriction
  if (appointmentDate <= today) {
    throw new Error('You cannot cancel an appointment on the same day or a past date. Please contact the clinic directly.');
  }

  // 2. Queue check
  const queueCheck = await pool.query(
    `SELECT 1 FROM queue WHERE appointment_id = $1 AND status NOT IN ('WAITING', 'CANCELLED', 'EXPIRED') LIMIT 1`,
    [appointmentId]
  );
  if ((queueCheck?.rowCount || 0) > 0) {
    throw new Error('You have already checked in to the clinic. Cancellation is no longer allowed.');
  }
  
  // Update appointment with cancellation reason
  await pool.query(
    `UPDATE appointments 
     SET status = 'CANCELLED', 
         notes = COALESCE(notes, '') || CASE WHEN notes IS NOT NULL AND notes != '' THEN '\n' ELSE '' END || 'Cancelled by patient: ' || $1, 
         updated_at = NOW() 
     WHERE id = $2`, 
    [reason || 'No reason provided', appointmentId]
  );
  
  // Remove from queue if appointment was cancelled
  const { removeFromQueueIfCancelled } = await import('../queue/queue.service.js');
  await removeFromQueueIfCancelled(appointmentId);
  
  return { id: appointmentId, status: 'CANCELLED' };
};

export const reschedulePatientAppointment = async (
  patientUserId: string,
  appointmentId: string,
  newDate: string
) => {
  // Verify ownership and status
  const verify = await pool.query(
    `SELECT a.id, a.doctor_id, a.patient_id, a.appointment_date, a.status
     FROM appointments a
     JOIN patients p ON a.patient_id = p.id
     WHERE a.id = $1 AND p.user_id = $2 AND a.status NOT IN ('CANCELLED', 'REJECTED', 'COMPLETED', 'IN_PROGRESS', 'EXPIRED')`,
    [appointmentId, patientUserId]
  );
  if (verify.rowCount === 0) { 
    throw new Error('Appointment record not found or status does not allow rescheduling.'); 
  }
  
  const { doctor_id: doctorId, patient_id: patientId, appointment_date: aptDate } = verify.rows[0];

  const today = new Date();
  today.setHours(0,0,0,0);
  const appointmentDate = new Date(aptDate);
  appointmentDate.setHours(0,0,0,0);

  // 1. Same-day / Past-date restriction
  if (appointmentDate <= today) {
    throw new Error('Rescheduling is not allowed on the same day or past dates. Please contact the clinic helpdesk.');
  }

  // 2. Queue check
  const queueCheck = await pool.query(
    `SELECT 1 FROM queue WHERE appointment_id = $1 AND status NOT IN ('WAITING', 'CANCELLED', 'EXPIRED') LIMIT 1`,
    [appointmentId]
  );
  if ((queueCheck?.rowCount || 0) > 0) {
    throw new Error('You have already arrived at the clinic. Rescheduling is disabled once you are in the queue.');
  }

  // Conflict check for the same patient on the new date
  const conflict = await pool.query(
    `SELECT 1 FROM appointments 
     WHERE patient_id = $1 AND appointment_date = $2::date AND id != $3
       AND status NOT IN ('CANCELLED', 'REJECTED')
     LIMIT 1`,
    [patientId, newDate, appointmentId]
  );
  if ((conflict?.rowCount || 0) > 0) {
    throw new Error(`You already have an appointment on ${newDate}. Please choose a different date.`);
  }

  const result = await pool.query(
    `UPDATE appointments 
     SET appointment_date = $1::date, 
         status = 'PENDING',
         updated_at = NOW() 
     WHERE id = $2
     RETURNING id, appointment_date, status`,
    [newDate, appointmentId]
  );
  
  return result.rows[0];
};

export const getDoctorAvailabilityForDateRange = async (
  doctorIdOrUserId: string,
  startDate: string,
  endDate: string
) => {
  let actualDoctorId = doctorIdOrUserId;
  const doctorCheck = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorIdOrUserId]);
  if (doctorCheck.rowCount && doctorCheck.rowCount > 0) { actualDoctorId = doctorCheck.rows[0].id; }
  const result = await pool.query(
    `SELECT 
      date_series::date as date,
      is_doctor_available($1, date_series::date) as is_available
    FROM generate_series($2::date, $3::date, '1 day'::interval) as date_series
    ORDER BY date_series`,
    [actualDoctorId, startDate, endDate]
  );
  return result.rows.map((row: any) => ({ date: row.date, isAvailable: row.is_available }));
};

export const getDoctorAvailabilityForDate = async (
  doctorIdOrUserId: string,
  date: string
) => {
  let actualDoctorId = doctorIdOrUserId;
  const doctorCheck = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorIdOrUserId]);
  if (doctorCheck.rowCount && doctorCheck.rowCount > 0) { 
    actualDoctorId = doctorCheck.rows[0].id; 
  }
  
  // For date-only bookings, check if doctor has any exceptions for this date
  const result = await pool.query(
    `SELECT is_available, is_closed, reason
     FROM doctor_exceptions
     WHERE doctor_id = $1 AND exception_date = $2`,
    [actualDoctorId, date]
  );
  
  // If there's an exception, use that; otherwise assume available (for date-only bookings)
  if (result.rows.length > 0) {
    return {
      date,
      isAvailable: result.rows[0].is_available && !result.rows[0].is_closed,
      reason: result.rows[0].reason
    };
  }
  
  // For date-only bookings, doctor is available every day including weekends
  return {
    date,
    isAvailable: true
  };
};

export const getDoctorExceptionDatesForMonth = async (
  doctorIdOrUserId: string,
  month: string
) => {
  let actualDoctorId = doctorIdOrUserId;
  const doctorCheck = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorIdOrUserId]);
  if (doctorCheck.rowCount && doctorCheck.rowCount > 0) { actualDoctorId = doctorCheck.rows[0].id; }
  const result = await pool.query(
    `SELECT to_char(exception_date, 'YYYY-MM-DD') as date, is_available, start_time, end_time, reason
     FROM doctor_exceptions
     WHERE doctor_id = $1
       AND to_char(exception_date, 'YYYY-MM') = $2
     ORDER BY exception_date`,
    [actualDoctorId, month]
  );
  return result.rows;
};

/**
 * Returns patient info object if email is attached to user/patient, else null. 
 * (You may want to join users, patients for richer info.)
 */
export async function getPatientByEmail(email: string) {
  // Try matching user by email (if user linked to patient)
  const userRes = await pool.query(`SELECT id FROM users WHERE email = $1 LIMIT 1`, [email]);
  if ((userRes.rowCount || 0) > 0) {
    const userId = userRes.rows[0].id as string;
    // Now get patient info for this user, if exists:
    const patRes = await pool.query(`SELECT * FROM patients WHERE user_id = $1 LIMIT 1`, [userId]);
    if ((patRes.rowCount || 0) > 0) {
      return patRes.rows[0];
    }
    // Maybe their user exists but no patient record yet
    return { user_id: userId };
  }
  // Fallback: see if a patient record is present directly by patient.email
  const patByEmail = await pool.query(`SELECT * FROM patients WHERE email = $1 LIMIT 1`, [email]);
  if ((patByEmail.rowCount || 0) > 0) {
    return patByEmail.rows[0];
  }
  return null;
}

/**
 * AUTOMATIC STATUS TRANSITIONS
 * 
 * 1. PENDING -> EXPIRED: If today > appointment date AND status is still PENDING.
 *    Why? Staff didn't approve in time, or patient didn't update.
 * 
 * 2. APPROVED -> NO_SHOW: If appointment day has passed (date < today) AND status is APPROVED.
 *    Why? Patient didn't arrive and wasn't marked as arrived/completed.
 */
export const checkAndExpireAppointments = async () => {
  try {
    // 1. Ensure EXPIRED and RESCHEDULED status exists in enum (Lazy Migration)
    try {
      await pool.query("ALTER TYPE appointment_status ADD VALUE IF NOT EXISTS 'EXPIRED'");
      await pool.query("ALTER TYPE appointment_status ADD VALUE IF NOT EXISTS 'RESCHEDULED'");
      await pool.query("ALTER TYPE appointment_status ADD VALUE IF NOT EXISTS 'SCHEDULED'");
    } catch (err: any) {
      // Ignore if it fails (likely exists or permission issue), log warning
      if (!err.message.includes('already exists') && !err.message.includes('not exist')) {
        console.warn('[Auto-Status] Note: Could not add enum values:', err.message);
      }
    }

    // 2. PENDING -> CANCELLED (Expired in user's terms)
    const cancelledResult = await pool.query(`
      UPDATE appointments 
      SET status = 'CANCELLED', updated_at = NOW()
      WHERE status = 'PENDING' 
      AND appointment_date < CURRENT_DATE
      RETURNING id
    `);
    
    if (cancelledResult.rowCount && cancelledResult.rowCount > 0) {
      console.log(`[Auto-Status] Automatically cancelled ${cancelledResult.rowCount} overdue pending appointments.`);
    }

    // 2. APPROVED -> NO_SHOW
    const noShowResult = await pool.query(`
      UPDATE appointments 
      SET status = 'NO_SHOW', updated_at = NOW()
      WHERE status = 'APPROVED' 
      AND appointment_date < CURRENT_DATE
      RETURNING id
    `);

    if (noShowResult.rowCount && noShowResult.rowCount > 0) {
      console.log(`[Auto-Status] Marked ${noShowResult.rowCount} approved appointments as NO_SHOW.`);
    }

  } catch (error) {
    console.error('[Auto-Status] Error checking appointments:', error);
  }
};


