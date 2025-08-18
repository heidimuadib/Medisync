import * as queueModel from '../models/queue.model';

export const getDoctorQueue = async (doctorId: string) => {
  return await queueModel.getQueueByDoctorId(doctorId);
};

export const advanceQueue = async (doctorId: string) => {
  // 1. Get the current queue
  const queue = await queueModel.getQueueByDoctorId(doctorId);

  // 2. Find the current and next patients
  const currentPatientIndex = queue.findIndex(p => p.status === 'IN_CONSULTATION');
  const nextPatientIndex = queue.findIndex(p => p.status === 'WAITING');

  // 3. Update their statuses in the database
  if (currentPatientIndex !== -1) {
    await queueModel.updateQueueStatus(queue[currentPatientIndex].id, 'FINISHED');
  }
  if (nextPatientIndex !== -1) {
    await queueModel.updateQueueStatus(queue[nextPatientIndex].id, 'IN_CONSULTATION');
  }

  // 4. Return the updated queue
  return await queueModel.getQueueByDoctorId(doctorId);
};
