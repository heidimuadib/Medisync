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

// Helper to normalize time string to 'HH:MM:SS'
function normalizeTimeToHms(t?: string): string {
  if (!t) return '';
  if (/^\d{2}:\d{2}:\d{2}$/.test(t)) return t;
  if (/^\d{2}:\d{2}$/.test(t)) return `${t}:00`;
  // Try to parse as date
  const d = new Date(`2000-01-01T${t}`);
  if (!isNaN(d.getTime())) {
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }
  return t;
}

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

  // Check if doctor is available on this date using the database function
  const availabilityRes = await pool.query(
    `SELECT is_doctor_available($1, $2::date) as is_available`,
    [doctorIdDb, appointmentDate]
  );
  
  if (availabilityRes.rowCount === 0 || !availabilityRes.rows[0].is_available) {
    throw new Error('Doctor is not available on this date');
  }

  // Check if the requested time slot is within doctor's available hours
  const slotsRes = await pool.query(
    `SELECT * FROM get_doctor_available_slots($1, $2::date)`,
    [doctorIdDb, appointmentDate]
  );

  if (slotsRes.rowCount === 0) {
    throw new Error('No available time slots for this date');
  }

  const availableSlot = slotsRes.rows[0];
  // Normalize all times to 'HH:MM:SS'
  const normalizedAppointmentTime = normalizeTimeToHms(appointmentTime);
  const normalizedStartTime = normalizeTimeToHms(availableSlot.start_time);
  const normalizedEndTime = normalizeTimeToHms(availableSlot.end_time);

  const appointmentTimeObj = new Date(`2000-01-01T${normalizedAppointmentTime}`);
  const startTimeObj = new Date(`2000-01-01T${normalizedStartTime}`);
  const endTimeObj = new Date(`2000-01-01T${normalizedEndTime}`);

  if (appointmentTimeObj < startTimeObj || appointmentTimeObj >= endTimeObj) {
    throw new Error('Selected time is outside doctor\'s available hours');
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

export const getDoctorAvailabilityForDateRange = async (
  doctorIdOrUserId: string,
  startDate: string,
  endDate: string
) => {
  // First, try to find the doctor_id from the provided ID (could be user_id or doctor_id)
  let actualDoctorId = doctorIdOrUserId;
  
  // Check if the provided ID is a user_id by looking in the doctors table
  const doctorCheck = await pool.query(
    'SELECT id FROM doctors WHERE user_id = $1',
    [doctorIdOrUserId]
  );
  
  if (doctorCheck.rowCount && doctorCheck.rowCount > 0) {
    // The provided ID is a user_id, use the corresponding doctor_id
    actualDoctorId = doctorCheck.rows[0].id;
  }
  
  const result = await pool.query(
    `SELECT 
      date_series::date as date,
      is_doctor_available($1, date_series::date) as is_available
    FROM generate_series($2::date, $3::date, '1 day'::interval) as date_series
    ORDER BY date_series`,
    [actualDoctorId, startDate, endDate]
  );

  return result.rows.map((row: any) => ({
    date: row.date,
    isAvailable: row.is_available
  }));
};

export const getDoctorExceptionDatesForMonth = async (
  doctorIdOrUserId: string,
  month: string
) => {
  // month: 'YYYY-MM'
  // First, try to find the doctor_id from the provided ID (could be user_id or doctor_id)
  let actualDoctorId = doctorIdOrUserId;
  
  // Check if the provided ID is a user_id by looking in the doctors table
  const doctorCheck = await pool.query(
    'SELECT id FROM doctors WHERE user_id = $1',
    [doctorIdOrUserId]
  );
  
  if (doctorCheck.rowCount && doctorCheck.rowCount > 0) {
    // The provided ID is a user_id, use the corresponding doctor_id
    actualDoctorId = doctorCheck.rows[0].id;
  }
  
  const result = await pool.query(
    `SELECT to_char(exception_date, 'YYYY-MM-DD') as date, is_available, start_time, end_time, reason
     FROM doctor_exceptions
     WHERE doctor_id = $1
       AND to_char(exception_date, 'YYYY-MM') = $2
     ORDER BY exception_date`,
    [actualDoctorId, month]
  );
  return result.rows;
};
