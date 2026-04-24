import * as queueModel from './queue.model.js';
import { QueueEntry } from './queue.model.js';
import { pool } from '../../../config/database.js';

// Function to sync appointment status with queue status
export const syncAppointmentStatusWithQueue = async (queueId: string, queueStatus: string) => {
  try {
    // Get the appointment_id from the queue entry
    const queueResult = await pool.query(
      'SELECT appointment_id FROM queue WHERE id = $1',
      [queueId]
    );
    
    if (queueResult.rowCount === 0 || !queueResult.rows[0].appointment_id) {
      return; // No appointment linked to this queue entry
    }
    
    const appointmentId = queueResult.rows[0].appointment_id;
    let appointmentStatus: string;
    
    // Map queue status to appointment status
    switch (queueStatus) {
      case 'SERVING':
        appointmentStatus = 'IN_PROGRESS';
        break;
      case 'DONE':
        appointmentStatus = 'COMPLETED';
        break;
      case 'CANCELLED':
        appointmentStatus = 'CANCELLED';
        break;
      default:
        // For WAITING, ARRIVED, CALLING - keep appointment as APPROVED
        appointmentStatus = 'APPROVED';
        break;
    }
    
    // Update the appointment status
    // Use separate parameters for status to avoid type deduction conflicts ($1 vs $2)
    await pool.query(
      `UPDATE appointments 
       SET status = $1, 
           was_approved = CASE WHEN ($2)::text = 'APPROVED' THEN TRUE ELSE was_approved END,
           updated_at = NOW() 
       WHERE id = $3`,
      [appointmentStatus, appointmentStatus, appointmentId]
    );
    
  } catch (error) {
    console.error('Error syncing appointment status with queue:', error);
  }
};

export const getDoctorQueue = async (doctorId: string) => {
  return await queueModel.getQueueByDoctorId(doctorId);
};

export const getWalkInQueue = async (doctorId: string) => {
  return await queueModel.getWalkInQueueByDoctorId(doctorId);
};

export const getScheduledQueue = async (doctorId: string) => {
  return await queueModel.getScheduledQueueByDoctorId(doctorId);
};



const getDoctorQueueDirect = async (doctorUserId: string) => {
  const doctorResult = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorUserId]);
  if (doctorResult.rowCount === 0) { return []; }
  const doctorId = doctorResult.rows[0].id;
  const result = await pool.query(
    `SELECT 
      q.queue_type,
      q.id,
      p.first_name as patient_first_name,
      p.middle_name as patient_middle_name,
      p.last_name as patient_last_name,
      q.queue_number,
      q.status,
      q.check_in_time,
      q.consultation_start_time,
      q.consultation_end_time,
      q.reason_for_visit,
      q.patient_id,
      q.appointment_id,
      q.handled_by_staff_id,
      q.created_by_staff_id,
      q.created_at,
      q.updated_at
    FROM queue q
    JOIN patients p ON q.patient_id = p.id
    WHERE q.doctor_id = $1 AND q.queue_date = CURRENT_DATE 
      AND q.status IN ('WAITING', 'ARRIVED', 'CALLING', 'SERVING', 'DONE', 'CANCELLED', 'SKIPPED')
    ORDER BY q.queue_number ASC`,
    [doctorId]
  );
  return result.rows.map((row: any) => ({
    id: row.id,
    queue_type: row.queue_type,
    patient_name: `${row.patient_first_name} ${row.patient_middle_name ? row.patient_middle_name + ' ' : ''}${row.patient_last_name}`,
    queue_number: row.queue_number,
    status: row.status,
    check_in_time: row.check_in_time,
    consultation_start_time: row.consultation_start_time,
    consultation_end_time: row.consultation_end_time,
    reason_for_visit: row.reason_for_visit,
    doctor_id: doctorId,
    patient_id: row.patient_id,
    appointment_id: row.appointment_id,
    handled_by_staff_id: row.handled_by_staff_id,
    created_by_staff_id: row.created_by_staff_id,
    created_at: row.created_at,
    updated_at: row.updated_at
  }));
};

export const addPatientToWalkInQueue = async (patientId: string, doctorId: string, reasonForVisit?: string) => {
  return await queueModel.addPatientToWalkInQueue(patientId, doctorId, reasonForVisit);
};

export const addPatientToQueue = async (patientId: string, doctorId: string, queueType: 'walk-in' | 'appointment', reasonForVisit?: string, appointmentId?: string, initialStatus?: string) => {
  return await queueModel.addPatientToQueue(patientId, doctorId, queueType, reasonForVisit, appointmentId, initialStatus);
};

export const getQueueByType = async (doctorId: string, queueType: 'walk-in' | 'appointment') => {
  return await queueModel.getQueueByType(doctorId, queueType);
};

export const removePatientFromWalkInQueue = async (patientId: string) => {
  await queueModel.removePatientFromWalkInQueue(patientId);
};


export const getPatientQueueStatus = async (patientUserId?: string, email?: string, patientId?: string): Promise<QueueEntry | null> => {
  return await queueModel.getPatientQueueStatus(patientUserId, email, patientId);
};

export const getQuickQueueStats = async (doctorId: string) => {
  const result = await pool.query(
    `SELECT 
      COUNT(*) FILTER (WHERE status = 'WAITING') as waiting,
      COUNT(*) FILTER (WHERE status = 'ARRIVED') as arrived,
      COUNT(*) FILTER (WHERE status = 'SERVING') as serving,
      COUNT(*) FILTER (WHERE status = 'DONE') as done,
      COUNT(*) FILTER (WHERE status = 'CANCELLED') as cancelled,
      COUNT(*) FILTER (WHERE status = 'SKIPPED') as skipped,
      COUNT(*) FILTER (WHERE queue_type = 'walk-in') as walk_in_count,
      COUNT(*) FILTER (WHERE queue_type = 'appointment') as scheduled_count
     FROM queue 
     WHERE doctor_id = $1 AND queue_date = CURRENT_DATE`,
    [doctorId]
  );
  
  const stats = result.rows[0];
  return {
    total: parseInt(stats.waiting) + parseInt(stats.arrived) + parseInt(stats.serving) + parseInt(stats.done) + parseInt(stats.cancelled) + parseInt(stats.skipped),
    waiting: parseInt(stats.waiting),
    arrived: parseInt(stats.arrived),
    serving: parseInt(stats.serving),
    done: parseInt(stats.done),
    cancelled: parseInt(stats.cancelled),
    skipped: parseInt(stats.skipped),
    walkInCount: parseInt(stats.walk_in_count),
    scheduledCount: parseInt(stats.scheduled_count)
  };
};

export const getQueueStats = async (doctorId: string) => {
  return await getQuickQueueStats(doctorId);
};

export const confirmPatientAttendance = async (queueId: string) => {
  try {
    // Use the proper updateQueueStatus function to handle was_arrived_before_skip flag
    const { updateQueueStatus } = await import('./queue.model.js');
    await updateQueueStatus(queueId, 'ARRIVED', 'walk-in');
    
    const result = await pool.query(
      'SELECT * FROM queue WHERE id = $1',
      [queueId]
    );
    return result;
  } catch (error) {
    console.error('Error confirming patient attendance:', error);
    throw error;
  }
};

export const removeFromQueueIfCancelled = async (appointmentId: string) => {
  try {
    // Get queue entry before deletion for real-time updates
    const queueEntry = await pool.query(
      `SELECT q.*, p.first_name, p.last_name, d.user_id as doctor_user_id 
       FROM queue q 
       JOIN patients p ON q.patient_id = p.id 
       JOIN doctors d ON q.doctor_id = d.id 
       WHERE q.appointment_id = $1`,
      [appointmentId]
    );

    // Remove from queue if appointment is cancelled
    await pool.query(
      `DELETE FROM queue WHERE appointment_id = $1`,
      [appointmentId]
    );

    // Emit real-time queue removal event
    if (queueEntry.rows.length > 0) {
      try {
        const { socketService } = await import('../../../services/socket.service.js');
        const emitData = {
          queueId: queueEntry.rows[0].id,
          doctorUserId: queueEntry.rows[0].doctor_user_id,
          patientName: `${queueEntry.rows[0].first_name} ${queueEntry.rows[0].last_name}`,
          reason: 'appointment_cancelled',
          ts: Date.now()
        };
        
        socketService.emitToRoom('staff:all', 'queue:patient_left', emitData);
        socketService.emitGlobal('queue:patient_left', emitData);
      } catch (socketError) {
        console.error('[Queue] Socket emission failed for queue removal:', socketError);
      }
    }
  } catch (error) {
    console.error('Error removing from queue:', error);
  }
};

export const autoJoinQueueIfToday = async (appointmentId: string) => {
  try {
    
    // Simple check: DATE(appointment_date) = CURRENT_DATE AND status = 'APPROVED'
  const { rows } = await pool.query(
      `SELECT id, appointment_date, status, patient_id, doctor_id, reason_for_visit
       FROM appointments 
       WHERE id = $1 
         AND status = 'APPROVED'
         AND DATE(appointment_date) = CURRENT_DATE`,
    [appointmentId]
  );
  if (!rows.length) {
      return;
  }
  const a = rows[0];
  
  // Skip auto-join if doctor is marked as closed for today
  const closedCheck = await pool.query(
    'SELECT is_closed FROM doctor_exceptions WHERE doctor_id = $1 AND exception_date = CURRENT_DATE',
    [a.doctor_id]
  );
  if (closedCheck.rowCount && closedCheck.rowCount > 0 && closedCheck.rows[0].is_closed) {
    console.log(`[Queue] Auto-join skipped for appointment ${appointmentId}: Doctor is marked as CLOSED today.`);
    return;
  }
  
    // Get today's date string for queue_date
    const todayResult = await pool.query('SELECT CURRENT_DATE as today');
    const todayStr = todayResult.rows[0].today;
    
  
    // Appointment is already confirmed to be APPROVED and for today from the query
    // No need to check again
    // No need to check again

  // Check if already in queue for this appointment & date
  const exists = await pool.query(
    `SELECT 1 FROM queue WHERE appointment_id = $1 AND queue_date = $2`,
    [appointmentId, todayStr]
  );
  if ((exists?.rowCount || 0) > 0) {
    return; // already in queue for this appointment
  }

  // If there is already an active queue entry today for this patient+doctor
  // (walk-in or otherwise), do NOT auto-join the appointment to avoid
  // changing the existing entry type or creating duplicates.
  const existingForPatient = await pool.query(
    `SELECT id FROM queue
     WHERE doctor_id = $1
       AND patient_id = $2
       AND queue_date = $3
       AND status IN ('WAITING','ARRIVED','CALLING','SERVING','SKIPPED')
     ORDER BY created_at DESC
     LIMIT 1`,
    [a.doctor_id, a.patient_id, todayStr]
  );

  if (existingForPatient.rowCount && existingForPatient.rowCount > 0) {
    // Patient is already in today's queue for this doctor; respect the
    // existing entry (e.g. walk-in) and do not auto-create/convert it.
    return;
  }

  // Insert new appointment queue entry (no existing active queue found)
  const getQueueNum = await pool.query(
    `SELECT get_next_queue_number($1, $2) as n`,
    [a.doctor_id, todayStr]
  );
  const num = getQueueNum.rows[0].n;

  const queueInsert = await pool.query(
    `INSERT INTO queue
      (patient_id, doctor_id, appointment_id, queue_type, queue_date, queue_number, status, reason_for_visit, created_at, updated_at)
      VALUES ($1, $2, $3, 'appointment', $4, $5, 'WAITING', $6, NOW(), NOW())
      RETURNING id, queue_number`,
    [a.patient_id, a.doctor_id, appointmentId, todayStr, num, a.reason_for_visit || 'Appointment today']
  );
  const queueId: string = queueInsert.rows[0].id;
  const queueNumber: number = queueInsert.rows[0].queue_number;

  // Emit real-time queue addition event for staff dashboards
  const { socketService } = await import('../../../services/socket.service.js');
  const doctorUser = await pool.query('SELECT user_id FROM doctors WHERE id = $1', [a.doctor_id]);
  
  if (doctorUser.rows.length > 0) {
    const patientInfo = await pool.query('SELECT first_name, last_name FROM patients WHERE id = $1', [a.patient_id]);
    const patientName = patientInfo.rows.length > 0 
      ? `${patientInfo.rows[0].first_name} ${patientInfo.rows[0].last_name}`
      : 'Unknown Patient';

    const payload = {
      queueId,
      doctorUserId: doctorUser.rows[0].user_id,
      patientName,
      queueNumber,
      reason: 'auto_join_appointment',
      ts: Date.now()
    };

    // Keep room-scoped emit (for any existing listeners)
    socketService.emitToRoom('staff:all', 'queue:patient_joined', payload);
    // Also emit globally so StaffQueueContainer's socket listeners receive it
    socketService.emitGlobal('queue:patient_joined', payload);
    }
  } catch (error: any) {
    console.error('❌ Error in autoJoinQueueIfToday:', error);
    throw error;
  }
};

// Auto-join all approved appointments for today that aren't in queue yet
export const autoJoinAllApprovedTodayAppointments = async () => {
  try {
    // Find all APPROVED appointments where DATE(appointment_date) = CURRENT_DATE
    // and they're not already in queue
    const { rows: approvedAppointments } = await pool.query(
      `SELECT 
        a.id,
        a.appointment_date,
        a.status,
        a.patient_id,
        a.doctor_id,
        a.reason_for_visit,
        DATE(a.appointment_date) as appointment_date_only,
        CURRENT_DATE as today_date
      FROM appointments a
      WHERE a.status = 'APPROVED'
        AND DATE(a.appointment_date) = CURRENT_DATE
        AND NOT EXISTS (
          SELECT 1 FROM queue q 
          WHERE q.appointment_id = a.id 
          AND q.queue_date = CURRENT_DATE
        )
      ORDER BY a.appointment_date ASC`,
      []
    );

    if (approvedAppointments.length === 0) {
      return { joined: 0, skipped: 0 };
    }

    let joined = 0;
    let skipped = 0;

    for (const appointment of approvedAppointments) {
      try {
        // Use the existing autoJoinQueueIfToday function for each appointment
        await autoJoinQueueIfToday(appointment.id);
        joined++;
      } catch (error: any) {
        console.error(`❌ Failed to auto-join appointment ${appointment.id}:`, error.message);
        skipped++;
      }
    }

    return { joined, skipped };
  } catch (error: any) {
    console.error('❌ Error in autoJoinAllApprovedTodayAppointments:', error);
    return { joined: 0, skipped: 0, error: error.message };
  }
};




export const getClinicWideQueue = async () => {
  try {
    const result = await pool.query(
      `SELECT 
        q.id,
        q.queue_number,
        q.status,
        q.queue_type,
        q.reason_for_visit,
        q.check_in_time,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        d.first_name as doctor_first_name,
        d.last_name as doctor_last_name,
        d.specialization as doctor_specialization,
        d.room_number,
        d.id as doctor_id
       FROM queue q
       JOIN patients p ON q.patient_id = p.id
       JOIN doctors d ON q.doctor_id = d.id
       WHERE (q.queue_date = CURRENT_DATE OR (q.status IN ('WAITING', 'ARRIVED', 'CALLING', 'SERVING') AND q.queue_date >= CURRENT_DATE - INTERVAL '1 day'))
         AND q.status IN ('WAITING', 'ARRIVED', 'CALLING', 'SERVING', 'SKIPPED')
       ORDER BY q.queue_number ASC`
    );
    return result.rows.map((row: any) => ({
      id: row.id,
      queueNumber: row.queue_number,
      status: row.status,
      patientName: `${row.patient_first_name} ${row.patient_last_name}`,
      doctorName: `Dr. ${row.doctor_first_name} ${row.doctor_last_name}`,
      specialization: row.doctor_specialization,
      roomInfo: row.room_number || 'Clinic',
      doctorId: row.doctor_id,
      checkInTime: row.check_in_time
    }));
  } catch (error: any) {
    console.error('Error in getClinicWideQueue:', error.message);
    
    // Fallback query without room_number if it fails (e.g. column missing)
    const fallbackResult = await pool.query(
      `SELECT 
        q.id,
        q.queue_number,
        q.status,
        q.queue_type,
        q.reason_for_visit,
        q.check_in_time,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        d.first_name as doctor_first_name,
        d.last_name as doctor_last_name,
        d.specialization as doctor_specialization,
        d.id as doctor_id
       FROM queue q
       JOIN patients p ON q.patient_id = p.id
       JOIN doctors d ON q.doctor_id = d.id
       WHERE (q.queue_date = CURRENT_DATE OR (q.status IN ('WAITING', 'ARRIVED', 'CALLING', 'SERVING') AND q.queue_date >= CURRENT_DATE - INTERVAL '1 day'))
         AND q.status IN ('WAITING', 'ARRIVED', 'CALLING', 'SERVING', 'SKIPPED')
       ORDER BY q.queue_number ASC`
    );
    
    return fallbackResult.rows.map((row: any) => ({
      id: row.id,
      queueNumber: row.queue_number,
      status: row.status,
      patientName: `${row.patient_first_name} ${row.patient_last_name}`,
      doctorName: `Dr. ${row.doctor_first_name} ${row.doctor_last_name}`,
      specialization: row.doctor_specialization,
      roomInfo: 'Clinic', // Fallback value
      doctorId: row.doctor_id,
      checkInTime: row.check_in_time
    }));
  }
};
