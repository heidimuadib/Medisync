import * as queueModel from './queue.model';
import { pool } from '../../../config/database';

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
    await pool.query(
      'UPDATE appointments SET status = $1, updated_at = NOW() WHERE id = $2',
      [appointmentStatus, appointmentId]
    );
    
    console.log(`Synced appointment ${appointmentId} status to ${appointmentStatus} based on queue status ${queueStatus}`);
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
      AND q.status IN ('ARRIVED', 'CALLING', 'SERVING', 'DONE')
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

export const addPatientToQueue = async (patientId: string, doctorId: string, queueType: 'walk-in' | 'appointment', reasonForVisit?: string, appointmentId?: string) => {
  return await queueModel.addPatientToQueue(patientId, doctorId, queueType, reasonForVisit, appointmentId);
};

export const getQueueByType = async (doctorId: string, queueType: 'walk-in' | 'appointment') => {
  return await queueModel.getQueueByType(doctorId, queueType);
};

export const removePatientFromWalkInQueue = async (patientId: string) => {
  await queueModel.removePatientFromWalkInQueue(patientId);
};

export const getPatientQueueStatus = async (patientUserId: string) => {
  return await queueModel.getPatientQueueStatus(patientUserId);
};

export const getQueueStats = async (doctorId: string) => {
  const combinedQueue = await getDoctorQueueDirect(doctorId);
  return {
    total: combinedQueue.length,
    waiting: combinedQueue.filter(p => p.status === 'WAITING').length,
      serving: combinedQueue.filter(p => p.status === 'SERVING').length,
    finished: combinedQueue.filter(p => p.status === 'DONE').length,
    walkInCount: combinedQueue.filter(p => p.queue_type === 'walk-in').length,
    scheduledCount: combinedQueue.filter(p => p.queue_type === 'scheduled').length
  };
};

export const confirmPatientAttendance = async (queueId: string) => {
  try {
    // Use the proper updateQueueStatus function to handle was_arrived_before_skip flag
    const { updateQueueStatus } = await import('./queue.model');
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



