import { pool } from '../../../config/database.js';

export interface QueueEntry {
  id: string;
  queue_type: 'walk-in' | 'appointment';
  appointment_id?: string;
  patient_id?: string;
  patient_name: string;
  patient_first_name?: string;
  patient_last_name?: string;
  relationship_to_user?: string;
  date_of_birth?: string;
  gender?: string;
  patient_email?: string;
  primary_user_first_name?: string;
  primary_user_last_name?: string;
  doctor_id: string;
  doctor_user_id?: string;
  doctor_first_name?: string;
  doctor_last_name?: string;
  queue_number: number;
  status: string;
  reason_for_visit?: string;
  check_in_time: Date;
  consultation_start_time?: Date;
  consultation_end_time?: Date;
  handled_by_staff_id?: string;
  created_by_staff_id?: string;
  created_at: Date;
  updated_at: Date;
}

// Singleton guard: run once per calendar day, then skip for the rest of the day.
let _lastExpireDate: string | null = null;

export const autoExpireOldQueues = async (): Promise<void> => {
  try {
    // Get today's date from the DATABASE (avoids timezone mismatch with JS)
    const todayResult = await pool.query('SELECT CURRENT_DATE::text as today');
    const todayStr = todayResult.rows[0].today;

    // If already expired for today, skip (singleton per day)
    if (_lastExpireDate === todayStr) return;

    const result = await pool.query(
      `UPDATE queue 
       SET status = 'CANCELLED', updated_at = CURRENT_TIMESTAMP 
       WHERE queue_date < CURRENT_DATE 
       AND status NOT IN ('DONE', 'CANCELLED')
       RETURNING id`
    );

    if (result.rowCount && result.rowCount > 0) {
      console.log(`[AutoExpire] Expired ${result.rowCount} old queue entries for dates before ${todayStr}`);
    }

    _lastExpireDate = todayStr;
  } catch (error) {
    console.error('Error auto-expiring old queues:', error);
  }
};

export const getQueueByDoctorId = async (doctorId: string): Promise<QueueEntry[]> => {
  const { rows } = await pool.query(
    `SELECT * FROM combined_queue_status 
     WHERE doctor_id = $1 AND queue_date = CURRENT_DATE
     ORDER BY queue_number ASC`,
    [doctorId]
  );
  return rows;
};

export const getWalkInQueueByDoctorId = async (doctorId: string): Promise<QueueEntry[]> => {
  const { rows } = await pool.query(
    `SELECT 
      q.id,
      q.queue_type,
      q.appointment_id,
      q.patient_id,
      CASE 
        WHEN p.middle_name IS NOT NULL THEN p.first_name || ' ' || p.middle_name || ' ' || p.last_name
        ELSE p.first_name || ' ' || p.last_name
      END as patient_name,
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
      q.updated_at
     FROM queue q
     JOIN patients p ON q.patient_id = p.id
     WHERE q.doctor_id = $1 AND q.queue_date = CURRENT_DATE AND q.queue_type = 'walk-in'
     ORDER BY q.queue_number ASC`,
    [doctorId]
  );
  return rows;
};

export const getScheduledQueueByDoctorId = async (doctorId: string): Promise<QueueEntry[]> => {
  const { rows } = await pool.query(
    `SELECT 
      q.id,
      q.queue_type,
      q.appointment_id,
      q.patient_id,
      CASE 
        WHEN p.middle_name IS NOT NULL THEN p.first_name || ' ' || p.middle_name || ' ' || p.last_name
        ELSE p.first_name || ' ' || p.last_name
      END as patient_name,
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
      q.updated_at
     FROM queue q
     JOIN patients p ON q.patient_id = p.id
     WHERE q.doctor_id = $1 AND q.queue_date = CURRENT_DATE AND q.queue_type = 'appointment'
     ORDER BY q.queue_number ASC`,
    [doctorId]
  );
  return rows;
};

export const updateQueueStatus = async (queueId: string, status: string, queueType: 'walk-in' | 'appointment'): Promise<void> => {
  // Fetch current status and was_arrived_before_skip flag to determine flag behavior when skipping
  const currentResult = await pool.query(
    'SELECT status, was_arrived_before_skip FROM queue WHERE id = $1',
    [queueId]
  );
  const currentStatus: string | null = currentResult.rows?.[0]?.status || null;
  const currentWasArrivedBeforeSkip: boolean = currentResult.rows?.[0]?.was_arrived_before_skip || false;

  if (status === 'SKIPPED') {
    // CRITICAL FIX: Preserve was_arrived_before_skip flag if it was already true
    // OR set it to true if current status is ARRIVED
    const shouldSetFlag = currentWasArrivedBeforeSkip || currentStatus === 'ARRIVED';
    await pool.query(
      'UPDATE queue SET status = $1, was_arrived_before_skip = $2, updated_at = NOW() WHERE id = $3',
      [status, shouldSetFlag, queueId]
    );
  } else if (status === 'ARRIVED') {
    // When marking as arrived, set the flag to true
    await pool.query(
      'UPDATE queue SET status = $1, was_arrived_before_skip = TRUE, updated_at = NOW() WHERE id = $2',
      [status, queueId]
    );
  } else {
    // For other status transitions, preserve the flag (don't reset it)
    await pool.query(
      'UPDATE queue SET status = $1, updated_at = NOW() WHERE id = $2',
      [status, queueId]
    );
  }
  
  // Import and call the sync function
  const { syncAppointmentStatusWithQueue } = await import('./queue.service.js');
  await syncAppointmentStatusWithQueue(queueId, status);
};

export const addPatientToWalkInQueue = async (
  patientId: string,
  doctorId: string,
  reasonForVisit?: string
): Promise<QueueEntry> => {
  return await addPatientToQueue(patientId, doctorId, 'walk-in', reasonForVisit);
};

export const addPatientToQueue = async (
  patientId: string,
  doctorId: string,
  queueType: 'walk-in' | 'appointment',
  reasonForVisit?: string,
  appointmentId?: string,
  initialStatus: string = 'WAITING'
): Promise<QueueEntry> => {
  let retryCount = 0;
  const maxRetries = 3;

  while (retryCount < maxRetries) {
    try {
      // Use database CURRENT_DATE to avoid timezone mismatches
      const queueNumberResult = await pool.query('SELECT get_next_queue_number($1, CURRENT_DATE) as next_number', [doctorId]);
      const nextQueueNumber = queueNumberResult.rows[0].next_number;
      const insertResult = await pool.query(
        `INSERT INTO queue (
           patient_id, doctor_id, appointment_id, queue_type, queue_date, queue_number, status, reason_for_visit, created_at, updated_at, was_arrived_before_skip
         ) VALUES (
           $1, $2, $3, $4, CURRENT_DATE, $5, $6, $7, NOW(), NOW(), $8
         ) RETURNING id, check_in_time, consultation_start_time, consultation_end_time, created_at, updated_at`,
        [patientId, doctorId, appointmentId, queueType, nextQueueNumber, initialStatus, reasonForVisit, initialStatus === 'ARRIVED']
      );
      const patientResult = await pool.query(`SELECT p.first_name, p.last_name FROM patients p WHERE p.id = $1`, [patientId]);
      return {
        id: insertResult.rows[0].id,
        queue_type: queueType,
        patient_id: patientId,
        patient_name: `${patientResult.rows[0].first_name} ${patientResult.rows[0].last_name}`,
        doctor_id: doctorId,
        queue_number: nextQueueNumber,
        status: initialStatus,
        reason_for_visit: reasonForVisit,
        check_in_time: insertResult.rows[0].check_in_time,
        consultation_start_time: insertResult.rows[0].consultation_start_time,
        consultation_end_time: insertResult.rows[0].consultation_end_time,
        appointment_id: appointmentId,
        handled_by_staff_id: undefined,
        created_by_staff_id: undefined,
        created_at: insertResult.rows[0].created_at,
        updated_at: insertResult.rows[0].updated_at,
      } as any;
    } catch (error: any) {
      if (error.code === '23505' && retryCount < maxRetries - 1) { retryCount++; await new Promise(r => setTimeout(r, 100)); continue; }
      throw error;
    }
  }
  throw new Error('Failed to add patient to queue after maximum retries');
};

export const removePatientFromWalkInQueue = async (patientId: string): Promise<void> => {
  // Mark as CANCELLED so history/audit remains, and they must rejoin to get a new number
  await pool.query(
    `UPDATE queue SET status = 'CANCELLED', updated_at = NOW()
     WHERE patient_id = $1 AND queue_date = CURRENT_DATE AND queue_type = 'walk-in'`,
    [patientId]
  );
};

export const getQueueByType = async (doctorId: string, queueType: 'walk-in' | 'appointment'): Promise<QueueEntry[]> => {
  const { rows } = await pool.query(
    `SELECT 
      q.id,
      q.queue_type,
      q.appointment_id,
      q.patient_id,
      CASE 
        WHEN p.middle_name IS NOT NULL THEN p.first_name || ' ' || p.middle_name || ' ' || p.last_name
        ELSE p.first_name || ' ' || p.last_name
      END as patient_name,
      q.doctor_id,
      q.queue_number,
      q.status,
      q.reason_for_visit,
      q.check_in_time,
      q.consultation_start_time,
      q.consultation_end_time,
      q.handled_by_staff_id,
      q.created_by_staff_id,
      q.was_arrived_before_skip,
      q.created_at,
      q.updated_at
     FROM queue q
     JOIN patients p ON q.patient_id = p.id
     WHERE q.doctor_id = $1 AND q.queue_date = CURRENT_DATE AND q.queue_type = $2
       AND q.status IN ('ARRIVED', 'CALLING', 'SERVING', 'DONE')
     ORDER BY q.queue_number ASC`,
    [doctorId, queueType]
  );
  return rows;
};

export const getPatientQueueStatus = async (patientUserId?: string, email?: string, patientId?: string): Promise<QueueEntry | null> => {
  try {
    let query = `SELECT 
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
        p.last_name as patient_last_name,
        p.relationship_to_user,
        p.date_of_birth,
        p.gender,
        p.email as patient_email,
        primary_patient.first_name as primary_user_first_name,
        primary_patient.last_name as primary_user_last_name,
        d.first_name as doctor_first_name,
        d.last_name as doctor_last_name,
        du.id as doctor_user_id
       FROM queue q
       JOIN patients p ON q.patient_id = p.id
       LEFT JOIN users u ON p.user_id = u.id
       LEFT JOIN patients primary_patient ON p.user_id = primary_patient.user_id AND primary_patient.relationship_to_user = 'SELF'
       LEFT JOIN users primary_user ON primary_patient.user_id = primary_user.id
       LEFT JOIN doctors d ON q.doctor_id = d.id
       LEFT JOIN users du ON d.user_id = du.id
       WHERE q.queue_date = CURRENT_DATE
         AND q.status IN ('WAITING','ARRIVED','CALLING','SERVING','SKIPPED')`;
    
    const params: any[] = [];
    const searchConditions: string[] = [];
    
    if (patientUserId) {
      params.push(patientUserId);
      searchConditions.push(`(p.user_id = $${params.length} OR primary_patient.user_id = $${params.length})`);
    }
    
    if (email) {
      params.push((email as string).trim().toLowerCase());
      searchConditions.push(`(LOWER(p.email::text) = $${params.length} OR LOWER(u.email) = $${params.length} OR LOWER(primary_patient.email::text) = $${params.length} OR LOWER(primary_user.email) = $${params.length})`);
    }
    
    if (patientId) {
      params.push(patientId);
      searchConditions.push(`q.patient_id = $${params.length}`);
    }

    if (searchConditions.length === 0) {
      return null;
    }

    query += ` AND (${searchConditions.join(' OR ')})`;
    query += ` ORDER BY q.created_at DESC LIMIT 1`;
    
    const result = await pool.query(query, params);
    
    if (result.rows.length > 0) {
      const row = result.rows[0];
      return { 
        id: row.id, 
        queue_type: row.queue_type, 
        appointment_id: row.appointment_id,
        patient_id: row.patient_id, 
        patient_name: `${row.patient_first_name || ''} ${row.patient_last_name || ''}`.trim(), 
        patient_first_name: row.patient_first_name,
        patient_last_name: row.patient_last_name,
        relationship_to_user: row.relationship_to_user,
        date_of_birth: row.date_of_birth,
        gender: row.gender,
        primary_user_first_name: row.primary_user_first_name,
        primary_user_last_name: row.primary_user_last_name,
        doctor_id: row.doctor_id, 
        queue_number: row.queue_number, 
        status: row.status, 
        reason_for_visit: row.reason_for_visit, 
        check_in_time: row.check_in_time, 
        consultation_start_time: row.consultation_start_time, 
        consultation_end_time: row.consultation_end_time,
        handled_by_staff_id: row.handled_by_staff_id,
        created_by_staff_id: row.created_by_staff_id,
        created_at: row.created_at,
        updated_at: row.updated_at
      } as any;
    }
    
    return null;
  } catch (error) {
    console.error('getPatientQueueStatus: Error:', error);
    return null;
  }
};

export const moveWalkInToEnd = async (queueId: string): Promise<void> => {
  await pool.query(
    `UPDATE queue AS q
     SET queue_number = get_next_queue_number(q.doctor_id, CURRENT_DATE)
     WHERE q.id = $1 AND q.queue_type = 'walk-in'`,
    [queueId]
  );
};


