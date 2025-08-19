import { pool } from '../../config/database';

export const getPatientActivity = async (patientId: string) => {
  const result = await pool.query(
    `SELECT id, title, time, description
    FROM activities
    WHERE patient_id = $1
    ORDER BY time DESC`,
    [patientId]
  );
  return result.rows;
};

export const getPatientHealthTips = async () => {
  // Health tips might be general, not patient-specific
  const result = await pool.query(
    `SELECT id, title, content
    FROM health_tips
    ORDER BY id ASC`
  );
  return result.rows;
};

export const getPatientAppointments = async (patientId: string) => {
  const result = await pool.query(
    `SELECT 
      a.id, 
      a.appointment_time, 
      u.first_name as doctor_first_name, 
      u.last_name as doctor_last_name, 
      a.reason, 
      a.location
    FROM appointments a
    JOIN users u ON a.doctor_id = u.id
    WHERE a.patient_id = $1 AND a.appointment_date >= CURRENT_DATE
    ORDER BY a.appointment_time ASC`,
    [patientId]
  );
  return result.rows.map(row => ({
    id: row.id,
    appointmentTime: new Date(row.appointment_time).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }),
    doctorName: `Dr. ${row.doctor_first_name} ${row.doctor_last_name}`,
    appointmentReason: row.reason,
    appointmentLocation: row.location,
  }));
};
