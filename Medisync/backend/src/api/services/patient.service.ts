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
      a.status,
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
  return result.rows.map((row: any) => ({
    id: row.id,
    // Raw DB fields (verbatim)
    appointment_date: row.appointment_date,         // 'YYYY-MM-DD'
    appointment_time: row.appointment_time,         // 'HH:MM:SS'
    reason_for_visit: row.reason_for_visit,
    doctor_first_name: row.doctor_first_name,
    doctor_last_name: row.doctor_last_name,

    // Normalized fields expected by clients
    appointmentDate: row.appointment_date,
    appointmentTime: row.appointment_time,
    status: row.status,
    reasonForVisit: row.reason_for_visit,
    doctor: {
      first_name: row.doctor_first_name,
      last_name: row.doctor_last_name,
    },
  }));
};

export const bookPatientAppointment = async (
  patientUserId: string,
  doctorUserId: string | undefined,
  appointmentDate: string,
  appointmentTime: string,
  reasonForVisit?: string,
  doctorIdDirect?: string
) => {
  // Resolve patient_id and doctor_id from provided identifiers
  const patientRes = await pool.query(
    `SELECT id FROM patients WHERE user_id = $1`,
    [patientUserId]
  );
  if (patientRes.rowCount === 0) {
    throw new Error('Patient profile not found for current user');
  }
  const patientIdDb = patientRes.rows[0].id as string;

  let doctorIdDb: string | undefined = undefined;
  if (doctorIdDirect) {
    doctorIdDb = doctorIdDirect;
  } else if (doctorUserId) {
    const doctorRes = await pool.query(
      `SELECT id FROM doctors WHERE user_id = $1`,
      [doctorUserId]
    );
    if (doctorRes.rowCount === 0) {
      throw new Error('Doctor not found');
    }
    doctorIdDb = doctorRes.rows[0].id as string;
  } else {
    throw new Error('Doctor identifier is required');
  }

  // Check for conflicts (doctor)
  const conflictDoctor = await pool.query(
    `SELECT 1 FROM appointments 
     WHERE doctor_id = $1 AND appointment_date = $2 AND appointment_time = $3
       AND status NOT IN ('CANCELLED','REJECTED')
     LIMIT 1`,
    [doctorIdDb, appointmentDate, appointmentTime]
  );
  const conflictDoctorCount = conflictDoctor?.rowCount || 0;
  if (conflictDoctorCount > 0) {
    throw new Error('Selected time is not available for the doctor');
  }

  // Check for conflicts (patient)
  const conflictPatient = await pool.query(
    `SELECT 1 FROM appointments 
     WHERE patient_id = $1 AND appointment_date = $2 AND appointment_time = $3
       AND status NOT IN ('CANCELLED','REJECTED')
     LIMIT 1`,
    [patientIdDb, appointmentDate, appointmentTime]
  );
  const conflictPatientCount = conflictPatient?.rowCount || 0;
  if (conflictPatientCount > 0) {
    throw new Error('You already have an appointment at this time');
  }

  // Create appointment with default PENDING
  const insertRes = await pool.query(
    `INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, status, reason_for_visit)
     VALUES ($1, $2, $3, $4, 'PENDING', $5)
     RETURNING id, appointment_date, appointment_time` ,
    [patientIdDb, doctorIdDb, appointmentDate, appointmentTime, reasonForVisit || null]
  );

  return insertRes.rows[0];
};

export const cancelPatientAppointment = async (
  patientUserId: string,
  appointmentId: string
) => {
  // Verify ownership and status
  const verify = await pool.query(
    `SELECT a.id
     FROM appointments a
     JOIN patients p ON a.patient_id = p.id
     WHERE a.id = $1 AND p.user_id = $2 AND a.status = 'PENDING'`,
    [appointmentId, patientUserId]
  );
  if (verify.rowCount === 0) {
    throw new Error('Appointment not cancellable or not owned by patient');
  }

  await pool.query(
    `UPDATE appointments SET status = 'CANCELLED', updated_at = NOW() WHERE id = $1`,
    [appointmentId]
  );

  return { id: appointmentId, status: 'CANCELLED' };
};
