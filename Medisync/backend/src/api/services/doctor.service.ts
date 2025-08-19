import { pool } from '../../config/database';

export const getDoctorAppointments = async (doctorId: string) => {
  const result = await pool.query(
    `SELECT 
      a.id, 
      u.first_name as patient_first_name, 
      u.last_name as patient_last_name, 
      a.appointment_time, 
      a.reason, 
      a.status
    FROM appointments a
    JOIN users u ON a.patient_id = u.id
    WHERE a.doctor_id = $1 AND a.appointment_date = CURRENT_DATE
    ORDER BY a.appointment_time ASC`,
    [doctorId]
  );
  return result.rows.map(row => ({
    id: row.id,
    patientName: `${row.patient_first_name} ${row.patient_last_name}`,
    appointmentTime: new Date(row.appointment_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    reason: row.reason,
    status: row.status,
  }));
};

export const getDoctorQueue = async (doctorId: string) => {
  const result = await pool.query(
    `SELECT 
      q.id, 
      u.first_name as patient_first_name, 
      u.last_name as patient_last_name, 
      q.queue_number, 
      q.status, 
      q.check_in_time
    FROM queue q
    JOIN users u ON q.patient_id = u.id
    WHERE q.doctor_id = $1 AND q.status IN ('WAITING', 'IN_CONSULTATION')
    ORDER BY q.queue_number ASC`,
    [doctorId]
  );
  return result.rows.map(row => ({
    id: row.id,
    patientName: `${row.patient_first_name} ${row.patient_last_name}`,
    queueNumber: row.queue_number,
    status: row.status,
    checkInTime: new Date(row.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  }));
};
