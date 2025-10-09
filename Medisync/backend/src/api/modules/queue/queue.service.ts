import * as queueModel from './queue.model';
import { pool } from '../../../config/database';

export const getDoctorQueue = async (doctorId: string) => {
  return await queueModel.getQueueByDoctorId(doctorId);
};

export const getWalkInQueue = async (doctorId: string) => {
  return await queueModel.getWalkInQueueByDoctorId(doctorId);
};

export const getScheduledQueue = async (doctorId: string) => {
  return await queueModel.getScheduledQueueByDoctorId(doctorId);
};

export const markCurrentPatientAsFinished = async (doctorId: string) => {
  const queue = await getDoctorQueueDirect(doctorId);
  const currentPatientIndex = queue.findIndex(p => p.status === 'IN_CONSULTATION');
  if (currentPatientIndex === -1) { return queue; }
  const currentPatient = queue[currentPatientIndex];
  await queueModel.updateQueueStatus(currentPatient.id, 'FINISHED', currentPatient.queue_type);
  const updatedQueue = await getDoctorQueueDirect(doctorId);
  return updatedQueue;
};

export const advanceQueue = async (doctorId: string) => {
  const queue = await getDoctorQueueDirect(doctorId);
  const currentPatientIndex = queue.findIndex(p => p.status === 'IN_CONSULTATION');
  const nextPatientIndex = queue.findIndex(p => p.status === 'WAITING');
  if (currentPatientIndex === -1 && nextPatientIndex !== -1) {
    const nextPatient = queue[nextPatientIndex];
    await queueModel.updateQueueStatus(nextPatient.id, 'IN_CONSULTATION', nextPatient.queue_type);
  } else if (currentPatientIndex !== -1) {
    const currentPatient = queue[currentPatientIndex];
    await queueModel.updateQueueStatus(currentPatient.id, 'FINISHED', currentPatient.queue_type);
    if (nextPatientIndex !== -1) {
      const nextPatient = queue[nextPatientIndex];
      await queueModel.updateQueueStatus(nextPatient.id, 'IN_CONSULTATION', nextPatient.queue_type);
    }
  }
  const updatedQueue = await getDoctorQueueDirect(doctorId);
  return updatedQueue;
};

const getDoctorQueueDirect = async (doctorUserId: string) => {
  const doctorResult = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorUserId]);
  if (doctorResult.rowCount === 0) { return []; }
  const doctorId = doctorResult.rows[0].id;
  const result = await pool.query(
    `SELECT 
      q.queue_type,
      q.id,
      pu.first_name as patient_first_name,
      pu.last_name as patient_last_name,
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
    JOIN users pu ON p.user_id = pu.id
    WHERE q.doctor_id = $1 AND q.queue_date = CURRENT_DATE
    ORDER BY q.queue_number ASC`,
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
    inConsultation: combinedQueue.filter(p => p.status === 'IN_CONSULTATION').length,
    finished: combinedQueue.filter(p => p.status === 'FINISHED').length,
    walkInCount: combinedQueue.filter(p => p.queue_type === 'walk_in').length,
    scheduledCount: combinedQueue.filter(p => p.queue_type === 'scheduled').length
  };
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


