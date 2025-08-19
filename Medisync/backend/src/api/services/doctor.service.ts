import { pool } from '../../config/database';

export const getDoctorAppointments = async (doctorUserId: string) => {
  const result = await pool.query(
    `SELECT 
      a.id,
      pu.first_name as patient_first_name,
      pu.last_name as patient_last_name,
      a.appointment_time,
      a.reason_for_visit,
      a.status
    FROM appointments a
    JOIN patients p ON a.patient_id = p.id
    JOIN users pu ON p.user_id = pu.id
    JOIN doctors d ON a.doctor_id = d.id
    WHERE d.user_id = $1 AND a.appointment_date = CURRENT_DATE
    ORDER BY a.appointment_time ASC`,
    [doctorUserId]
  );
  return result.rows.map((row: any) => ({
    id: row.id,
    patientName: `${row.patient_first_name} ${row.patient_last_name}`,
    appointmentTime: new Date(`1970-01-01T${row.appointment_time}`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    reason: row.reason_for_visit,
    status: row.status,
  }));
};

export const getDoctorQueue = async (doctorUserId: string) => {
  const result = await pool.query(
    `SELECT 
      q.id,
      pu.first_name as patient_first_name,
      pu.last_name as patient_last_name,
      q.queue_number,
      q.status,
      q.check_in_time
    FROM queue q
    JOIN appointments a ON q.appointment_id = a.id
    JOIN patients p ON a.patient_id = p.id
    JOIN users pu ON p.user_id = pu.id
    JOIN doctors d ON q.doctor_id = d.id
    WHERE d.user_id = $1 AND q.queue_date = CURRENT_DATE AND q.status IN ('WAITING', 'IN_CONSULTATION')
    ORDER BY q.queue_number ASC`,
    [doctorUserId]
  );
  return result.rows.map((row: any) => ({
    id: row.id,
    patientName: `${row.patient_first_name} ${row.patient_last_name}`,
    queueNumber: row.queue_number,
    status: row.status,
    checkInTime: new Date(row.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  }));
};
