import { pool } from '../../../config/database';

export interface QueueEntry {
  id: string;
  queue_type: 'scheduled' | 'walk_in';
  appointment_id?: string;
  patient_id?: string;
  patient_name: string;
  doctor_id: string;
  queue_number: number;
  status: string;
  reason_for_visit?: string;
  check_in_time: Date;
  consultation_start_time?: Date;
  consultation_end_time?: Date;
}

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
      wq.id,
      'walk_in' as queue_type,
      NULL as appointment_id,
      wq.patient_id,
      u.first_name || ' ' || u.last_name as patient_name,
      wq.doctor_id,
      wq.queue_number,
      wq.status,
      wq.reason_for_visit,
      wq.check_in_time,
      wq.consultation_start_time,
      wq.consultation_end_time
     FROM walk_in_queue wq
     JOIN patients p ON wq.patient_id = p.id
     JOIN users u ON p.user_id = u.id
     WHERE wq.doctor_id = $1 AND wq.queue_date = CURRENT_DATE
     ORDER BY wq.queue_number ASC`,
    [doctorId]
  );
  return rows;
};

export const getScheduledQueueByDoctorId = async (doctorId: string): Promise<QueueEntry[]> => {
  const { rows } = await pool.query(
    `SELECT 
      q.id,
      'scheduled' as queue_type,
      q.appointment_id,
      NULL as patient_id,
      u.first_name || ' ' || u.last_name as patient_name,
      q.doctor_id,
      q.queue_number,
      q.status,
      NULL as reason_for_visit,
      q.check_in_time,
      q.consultation_start_time,
      q.consultation_end_time
     FROM queue q
     JOIN appointments a ON q.appointment_id = a.id
     JOIN patients p ON a.patient_id = p.id
     JOIN users u ON p.user_id = u.id
     WHERE q.doctor_id = $1 AND q.queue_date = CURRENT_DATE
     ORDER BY q.queue_number ASC`,
    [doctorId]
  );
  return rows;
};

export const updateQueueStatus = async (queueId: string, status: string, queueType: 'scheduled' | 'walk_in'): Promise<void> => {
  if (queueType === 'walk_in') {
    await pool.query('UPDATE walk_in_queue SET status = $1 WHERE id = $2', [status, queueId]);
  } else {
    await pool.query('UPDATE queue SET status = $1 WHERE id = $2', [status, queueId]);
  }
};

export const addPatientToWalkInQueue = async (
  patientId: string,
  doctorId: string,
  reasonForVisit?: string
): Promise<QueueEntry> => {
  let retryCount = 0;
  const maxRetries = 3;
  while (retryCount < maxRetries) {
    try {
      const queueNumberResult = await pool.query('SELECT get_next_queue_number($1, CURRENT_DATE) as next_number', [doctorId]);
      const nextQueueNumber = queueNumberResult.rows[0].next_number;
      await pool.query(
        `INSERT INTO walk_in_queue (patient_id, doctor_id, queue_date, queue_number, status, reason_for_visit)
         VALUES ($1, $2, CURRENT_DATE, $3, 'WAITING', $4)`,
        [patientId, doctorId, nextQueueNumber, reasonForVisit]
      );
      const patientResult = await pool.query(`SELECT u.first_name, u.last_name FROM patients p JOIN users u ON p.user_id = u.id WHERE p.id = $1`, [patientId]);
      return {
        id: (await pool.query('SELECT currval(pg_get_serial_sequence(\'walk_in_queue\', \'id\')) as id')).rows[0].id,
        queue_type: 'walk_in',
        patient_id: patientId,
        patient_name: `${patientResult.rows[0].first_name} ${patientResult.rows[0].last_name}`,
        doctor_id: doctorId,
        queue_number: nextQueueNumber,
        status: 'WAITING',
        reason_for_visit: reasonForVisit,
        check_in_time: new Date() as any,
        consultation_start_time: undefined,
        consultation_end_time: undefined,
      } as any;
    } catch (error: any) {
      if (error.code === '23505' && retryCount < maxRetries - 1) { retryCount++; await new Promise(r => setTimeout(r, 100)); continue; }
      throw error;
    }
  }
  throw new Error('Failed to add patient to queue after maximum retries');
};

export const removePatientFromWalkInQueue = async (patientId: string): Promise<void> => {
  await pool.query('DELETE FROM walk_in_queue WHERE patient_id = $1 AND queue_date = CURRENT_DATE', [patientId]);
};

export const getPatientQueueStatus = async (patientUserId: string): Promise<QueueEntry | null> => {
  try {
    const walkInResult = await pool.query(
      `SELECT 
        wq.id,
        'walk_in' as queue_type,
        wq.patient_id,
        wq.doctor_id,
        wq.queue_number,
        wq.status,
        wq.reason_for_visit,
        wq.check_in_time,
        wq.consultation_start_time,
        wq.consultation_end_time
       FROM walk_in_queue wq
       JOIN patients p ON wq.patient_id = p.id
       WHERE p.user_id = $1 AND wq.queue_date = CURRENT_DATE AND wq.status <> 'FINISHED'
       LIMIT 1`,
      [patientUserId]
    );
    if (walkInResult.rows.length > 0) {
      const row = walkInResult.rows[0];
      return { id: row.id, queue_type: row.queue_type, patient_id: row.patient_id, patient_name: '', doctor_id: row.doctor_id, queue_number: row.queue_number, status: row.status, reason_for_visit: row.reason_for_visit, check_in_time: row.check_in_time, consultation_start_time: row.consultation_start_time, consultation_end_time: row.consultation_end_time } as any;
    }
    const scheduledResult = await pool.query(
      `SELECT 
        q.id,
        'scheduled' as queue_type,
        q.appointment_id,
        q.doctor_id,
        q.queue_number,
        q.status,
        q.check_in_time,
        q.consultation_start_time,
        q.consultation_end_time
       FROM queue q
       JOIN appointments a ON q.appointment_id = a.id
       JOIN patients p ON a.patient_id = p.id
       WHERE p.user_id = $1 AND q.queue_date = CURRENT_DATE AND q.status <> 'FINISHED'
       LIMIT 1`,
      [patientUserId]
    );
    if (scheduledResult.rows.length > 0) {
      const row = scheduledResult.rows[0];
      return { id: row.id, queue_type: row.queue_type, appointment_id: row.appointment_id, patient_id: undefined, patient_name: '', doctor_id: row.doctor_id, queue_number: row.queue_number, status: row.status, reason_for_visit: undefined, check_in_time: row.check_in_time, consultation_start_time: row.consultation_start_time, consultation_end_time: row.consultation_end_time } as any;
    }
    return null;
  } catch {
    return null;
  }
};

export const moveWalkInToEnd = async (queueId: string): Promise<void> => {
  await pool.query(
    `UPDATE walk_in_queue AS wq
     SET queue_number = get_next_queue_number(wq.doctor_id, CURRENT_DATE)
     WHERE wq.id = $1`,
    [queueId]
  );
};


