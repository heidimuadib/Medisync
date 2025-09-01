import * as queueModel from '../models/queue.model';

export const getDoctorQueue = async (doctorId: string) => {
  return await queueModel.getQueueByDoctorId(doctorId);
};

export const getWalkInQueue = async (doctorId: string) => {
  return await queueModel.getWalkInQueueByDoctorId(doctorId);
};

export const getScheduledQueue = async (doctorId: string) => {
  return await queueModel.getScheduledQueueByDoctorId(doctorId);
};

export const advanceQueue = async (doctorId: string) => {
  // 1. Get the current combined queue
  const queue = await queueModel.getQueueByDoctorId(doctorId);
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

  // 4. Return the updated queue
  const updatedQueue = await queueModel.getQueueByDoctorId(doctorId);
  console.log('[advanceQueue] Updated queue:', updatedQueue.map(q => ({id: q.id, status: q.status, patient: q.patient_name, queue_number: q.queue_number})));
  return updatedQueue;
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
  const combinedQueue = await queueModel.getQueueByDoctorId(doctorId);
  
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
