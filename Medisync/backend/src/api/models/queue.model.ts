import { pool } from '../../config/database';

// This is a simplified representation. You'd likely want a more detailed interface.
export interface QueueEntry {
  id: string;
  appointment_id: string;
  patient_name: string; // This would likely be a JOIN in a real query
  queue_number: number;
  status: string;
}

export const getQueueByDoctorId = async (doctorId: string): Promise<QueueEntry[]> => {
  // This query is simplified. In a real application, you would perform a JOIN
  // to get patient details from the appointments and users tables.
  const { rows } = await pool.query(
    `SELECT q.id, q.appointment_id, p.first_name || ' ' || p.last_name as patient_name, q.queue_number, q.status
     FROM queue q
     JOIN appointments a ON q.appointment_id = a.id
     JOIN patients pt ON a.patient_id = pt.id
     JOIN users p ON pt.user_id = p.id
     WHERE q.doctor_id = $1 AND q.queue_date = CURRENT_DATE
     ORDER BY q.queue_number ASC`,
    [doctorId]
  );
  return rows;
};

export const updateQueueStatus = async (queueId: string, status: string): Promise<void> => {
  await pool.query('UPDATE queue SET status = $1 WHERE id = $2', [status, queueId]);
};