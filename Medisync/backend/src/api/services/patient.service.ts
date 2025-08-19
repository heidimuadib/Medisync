import { pool } from '../../config/database';

export const getPatientActivity = async (patientId: string) => {
  // Use notifications as an activity feed for the user
  const result = await pool.query(
    `SELECT id, title, message as description, created_at as time
    FROM notifications
    WHERE user_id = $1
    ORDER BY created_at DESC
    LIMIT 10`,
    [patientId]
  );
  return result.rows.map((row: any) => ({
    id: row.id,
    title: row.title,
    time: new Date(row.time).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }),
    description: row.description,
  }));
};

export const getPatientHealthTips = async () => {
  // Temporary static tips until a health_tips table is introduced
  return [
    { id: 'tip-1', title: 'Stay Hydrated', content: 'Drink at least 8 glasses of water a day.' },
    { id: 'tip-2', title: 'Regular Exercise', content: 'Aim for 30 minutes of moderate activity daily.' },
    { id: 'tip-3', title: 'Balanced Diet', content: 'Include fruits, vegetables, and lean proteins.' },
  ];
};

export const getPatientAppointments = async (patientId: string) => {
  // patientId here is actually the authenticated user's id
  const result = await pool.query(
    `SELECT 
      a.id,
      a.appointment_date,
      a.appointment_time,
      du.first_name as doctor_first_name,
      du.last_name as doctor_last_name,
      a.reason_for_visit
    FROM appointments a
    JOIN patients p ON a.patient_id = p.id
    JOIN doctors d ON a.doctor_id = d.id
    JOIN users du ON d.user_id = du.id
    WHERE p.user_id = $1 AND a.appointment_date >= CURRENT_DATE
    ORDER BY a.appointment_date ASC, a.appointment_time ASC`,
    [patientId]
  );
  return result.rows.map((row: any) => {
    const dateStr = row.appointment_date; // e.g., '2025-01-01'
    const timeStr = row.appointment_time; // e.g., '10:00:00'
    const dateTime = new Date(`${dateStr}T${timeStr}`);
    return {
      id: row.id,
      appointmentTime: isNaN(dateTime.getTime())
        ? `${dateStr} ${timeStr}`
        : dateTime.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }),
      doctorName: `Dr. ${row.doctor_first_name} ${row.doctor_last_name}`,
      appointmentReason: row.reason_for_visit,
      appointmentLocation: 'Clinic',
    };
  });
};
