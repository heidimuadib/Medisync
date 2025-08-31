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

  // 2. Find the current and next patients
  const currentPatientIndex = queue.findIndex(p => p.status === 'IN_CONSULTATION');
  const nextPatientIndex = queue.findIndex(p => p.status === 'WAITING');

  // 3. Update their statuses in the database
  if (currentPatientIndex !== -1) {
    const currentPatient = queue[currentPatientIndex];
    await queueModel.updateQueueStatus(
      currentPatient.id, 
      'FINISHED', 
      currentPatient.queue_type
    );
  }
  
  if (nextPatientIndex !== -1) {
    const nextPatient = queue[nextPatientIndex];
    await queueModel.updateQueueStatus(
      nextPatient.id, 
      'IN_CONSULTATION', 
      nextPatient.queue_type
    );
  }

  // 4. Return the updated queue
  return await queueModel.getQueueByDoctorId(doctorId);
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
