import * as queueModel from '../models/queue.model';
import { pool } from '../../config/database';

export const getDoctorQueue = async (doctorId: string) => {
  return await queueModel.getQueueByDoctorId(doctorId);
};

export const getWalkInQueue = async (doctorId: string) => {
  return await queueModel.getWalkInQueueByDoctorId(doctorId);
};

export const getScheduledQueue = async (doctorId: string) => {
  return await queueModel.getScheduledQueueByDoctorId(doctorId);
};

// Mark current patient as finished (without calling next patient)
export const markCurrentPatientAsFinished = async (doctorId: string) => {
  // 1. Get the current queue using the same query as getDoctorQueue
  const queue = await getDoctorQueueDirect(doctorId);
  console.log('[markCurrentPatientAsFinished] Current queue:', queue.map(q => ({id: q.id, status: q.status, patient: q.patient_name, queue_number: q.queue_number})));

  // 2. Find the current patient in consultation
  const currentPatientIndex = queue.findIndex(p => p.status === 'IN_CONSULTATION');

  if (currentPatientIndex === -1) {
    console.log('[markCurrentPatientAsFinished] No patient currently in consultation');
    return queue; // Return current queue unchanged
  }

  // 3. Mark current patient as finished
  const currentPatient = queue[currentPatientIndex];
  console.log('[markCurrentPatientAsFinished] Marking patient as finished:', currentPatient.patient_name, currentPatient.queue_number);
  await queueModel.updateQueueStatus(
    currentPatient.id,
    'FINISHED',
    currentPatient.queue_type
  );

  // 4. Return the updated queue
  const updatedQueue = await getDoctorQueueDirect(doctorId);
  console.log('[markCurrentPatientAsFinished] Updated queue:', updatedQueue.map(q => ({id: q.id, status: q.status, patient: q.patient_name, queue_number: q.queue_number})));
  return updatedQueue;
};

export const advanceQueue = async (doctorId: string) => {
  // 1. Get the current queue using the same query as getDoctorQueue
  const queue = await getDoctorQueueDirect(doctorId);
  console.log('[advanceQueue] Current queue:', queue.map(q => ({id: q.id, status: q.status, patient: q.patient_name, queue_number: q.queue_number})));

  // 2. Find the current and next patients
  const currentPatientIndex = queue.findIndex(p => p.status === 'IN_CONSULTATION');
  const nextPatientIndex = queue.findIndex(p => p.status === 'WAITING');

  // 3. Update their statuses in the database
  if (currentPatientIndex === -1 && nextPatientIndex !== -1) {
    // No one in consultation yet, call the first waiting patient
    const nextPatient = queue[nextPatientIndex];
    console.log('[advanceQueue] No one in consultation. Calling first patient:', nextPatient.patient_name, nextPatient.queue_number);
    await queueModel.updateQueueStatus(
      nextPatient.id,
      'IN_CONSULTATION',
      nextPatient.queue_type
    );
  } else if (currentPatientIndex !== -1) {
    // Someone is in consultation, finish them
    const currentPatient = queue[currentPatientIndex];
    console.log('[advanceQueue] Finishing current patient:', currentPatient.patient_name, currentPatient.queue_number);
    await queueModel.updateQueueStatus(
      currentPatient.id,
      'FINISHED',
      currentPatient.queue_type
    );
    if (nextPatientIndex !== -1) {
      // Call the next waiting patient
      const nextPatient = queue[nextPatientIndex];
      console.log('[advanceQueue] Calling next patient:', nextPatient.patient_name, nextPatient.queue_number);
      await queueModel.updateQueueStatus(
        nextPatient.id,
        'IN_CONSULTATION',
        nextPatient.queue_type
      );
    }
  } else {
    console.log('[advanceQueue] No patients to advance.');
  }

  // 4. Return the updated queue using the same query
  const updatedQueue = await getDoctorQueueDirect(doctorId);
  console.log('[advanceQueue] Updated queue:', updatedQueue.map(q => ({id: q.id, status: q.status, patient: q.patient_name, queue_number: q.queue_number})));
  return updatedQueue;
};

// Helper function to get doctor queue using the same query as doctor.service.ts
const getDoctorQueueDirect = async (doctorUserId: string) => {
  // Get the doctor's actual ID from the user ID
  const doctorResult = await pool.query(
    'SELECT id FROM doctors WHERE user_id = $1',
    [doctorUserId]
  );
  
  if (doctorResult.rowCount === 0) {
    return [];
  }
  
  const doctorId = doctorResult.rows[0].id;
  
  // Query both scheduled and walk-in queues
  const result = await pool.query(
    `SELECT 
      'scheduled' as queue_type,
      q.id,
      pu.first_name as patient_first_name,
      pu.last_name as patient_last_name,
      q.queue_number,
      q.status,
      q.check_in_time,
      q.consultation_start_time,
      q.consultation_end_time,
      a.reason_for_visit,
      a.patient_id,
      a.id as appointment_id,
      NULL as walk_in_reason
    FROM queue q
    JOIN appointments a ON q.appointment_id = a.id
    JOIN patients p ON a.patient_id = p.id
    JOIN users pu ON p.user_id = pu.id
    WHERE q.doctor_id = $1 AND q.queue_date = CURRENT_DATE
    
    UNION ALL
    
    SELECT 
      'walk_in' as queue_type,
      wq.id,
      pu.first_name as patient_first_name,
      pu.last_name as patient_last_name,
      wq.queue_number,
      wq.status,
      wq.check_in_time,
      wq.consultation_start_time,
      wq.consultation_end_time,
      NULL as appointment_reason,
      wq.patient_id,
      NULL as appointment_id,
      wq.reason_for_visit as walk_in_reason
    FROM walk_in_queue wq
    JOIN patients p ON wq.patient_id = p.id
    JOIN users pu ON p.user_id = pu.id
    WHERE wq.doctor_id = $1 AND wq.queue_date = CURRENT_DATE
    
    ORDER BY queue_number ASC`,
    [doctorId]
  );
  
  return result.rows.map((row: any) => ({
    id: row.id,
    queue_type: row.queue_type,
    patient_name: `${row.patient_first_name} ${row.patient_last_name}`,
    queue_number: row.queue_number,
    status: row.status,
    check_in_time: row.check_in_time,
    consultation_start_time: row.consultation_start_time,
    consultation_end_time: row.consultation_end_time,
    reason_for_visit: row.walk_in_reason || row.reason_for_visit,
    doctor_id: doctorId,
    patient_id: row.patient_id || null,
    appointment_id: row.appointment_id || null
  }));
};

// Add patient to walk-in queue
export const addPatientToWalkInQueue = async (
  patientId: string, 
  doctorId: string, 
  reasonForVisit?: string
) => {
  return await queueModel.addPatientToWalkInQueue(patientId, doctorId, reasonForVisit);
};

// Remove patient from walk-in queue
export const removePatientFromWalkInQueue = async (patientId: string) => {
  await queueModel.removePatientFromWalkInQueue(patientId);
};

// Get patient's queue status
export const getPatientQueueStatus = async (patientUserId: string) => {
  return await queueModel.getPatientQueueStatus(patientUserId);
};

// Get queue statistics for a doctor
export const getQueueStats = async (doctorId: string) => {
  const combinedQueue = await getDoctorQueueDirect(doctorId);
  
  const stats = {
    total: combinedQueue.length,
    waiting: combinedQueue.filter(p => p.status === 'WAITING').length,
    inConsultation: combinedQueue.filter(p => p.status === 'IN_CONSULTATION').length,
    finished: combinedQueue.filter(p => p.status === 'FINISHED').length,
    walkInCount: combinedQueue.filter(p => p.queue_type === 'walk_in').length,
    scheduledCount: combinedQueue.filter(p => p.queue_type === 'scheduled').length
  };
  
  return stats;
};

export const requestPatientConfirmation = async (queueId: string, queueType: 'scheduled' | 'walk_in') => {
  await queueModel.updateQueueStatus(queueId, 'WAITING', queueType);
};

export const confirmPatientAttendance = async (queueId: string, queueType: 'scheduled' | 'walk_in') => {
  await queueModel.updateQueueStatus(queueId, 'IN_CONSULTATION', queueType);
};

export const moveUnconfirmedWalkInToEnd = async (queueId: string) => {
  await queueModel.moveWalkInToEnd(queueId);
  await queueModel.updateQueueStatus(queueId, 'WAITING', 'walk_in');
};
