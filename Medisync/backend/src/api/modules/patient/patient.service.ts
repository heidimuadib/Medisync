import { pool } from '../../../config/database';

export const getPatientActivity = async (patientId: string) => {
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
  return [
    { id: 'tip-1', title: 'Stay Hydrated', content: 'Drink at least 8 glasses of water a day.' },
    { id: 'tip-2', title: 'Regular Exercise', content: 'Aim for 30 minutes of moderate activity daily.' },
    { id: 'tip-3', title: 'Balanced Diet', content: 'Include fruits, vegetables, and lean proteins.' },
  ];
};

export const getPatientAppointments = async (patientId: string) => {
  const result = await pool.query(
    `SELECT 
      a.id,
      a.appointment_date,
      a.appointment_time,
      a.status,
      d.first_name as doctor_first_name,
      d.middle_name as doctor_middle_name,
      d.last_name as doctor_last_name,
      du.profile_picture_url as doctor_profile_picture_url,
      d.specialization as doctor_specialization,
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
    appointment_date: row.appointment_date,
    appointment_time: row.appointment_time,
    reason_for_visit: row.reason_for_visit,
    doctor_first_name: row.doctor_first_name,
    doctor_middle_name: row.doctor_middle_name,
    doctor_last_name: row.doctor_last_name,
    appointmentDate: row.appointment_date,
    appointmentTime: row.appointment_time,
    status: row.status,
    reasonForVisit: row.reason_for_visit,
    doctor: { 
      first_name: row.doctor_first_name,
      middle_name: row.doctor_middle_name,
      last_name: row.doctor_last_name,
      specialization: row.doctor_specialization,
      profile_picture_url: row.doctor_profile_picture_url
    },
  }));
};

function normalizeTimeToHms(t?: string): string {
  if (!t) return '';
  if (/^\d{2}:\d{2}:\d{2}$/.test(t)) return t;
  if (/^\d{2}:\d{2}$/.test(t)) return `${t}:00`;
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
  reasonForVisit?: string,
  doctorIdDirect?: string
) => {
  console.log('bookPatientAppointment called with:', {
    patientUserId,
    doctorUserId,
    appointmentDate,
    reasonForVisit,
    doctorIdDirect
  });

  const patientRes = await pool.query(`SELECT id FROM patients WHERE user_id = $1`, [patientUserId]);
  if (patientRes.rowCount === 0) { 
    console.log('Patient not found for user:', patientUserId);
    throw new Error('Patient profile not found for current user'); 
  }
  const patientIdDb = patientRes.rows[0].id as string;
  console.log('Found patient ID:', patientIdDb);
  
  let doctorIdDb: string | undefined = undefined;
  if (doctorIdDirect) { 
    doctorIdDb = doctorIdDirect; 
    console.log('Using direct doctor ID:', doctorIdDb);
  }
  else if (doctorUserId) {
    console.log('Looking up doctor by user ID:', doctorUserId);
    const doctorRes = await pool.query(`SELECT id FROM doctors WHERE user_id = $1`, [doctorUserId]);
    if (doctorRes.rowCount === 0) { 
      console.log('Doctor not found for user ID:', doctorUserId);
      throw new Error('Doctor not found'); 
    }
    doctorIdDb = doctorRes.rows[0].id as string;
    console.log('Found doctor ID:', doctorIdDb);
  } else { 
    console.log('No doctor identifier provided');
    throw new Error('Doctor identifier is required'); 
  }
  // For date-only bookings, check if patient already has an appointment on this date
  console.log('Checking for existing appointment on date:', { patientIdDb, appointmentDate });
  const conflictPatient = await pool.query(
    `SELECT 1 FROM appointments 
     WHERE patient_id = $1 AND appointment_date = $2
       AND status NOT IN ('CANCELLED','REJECTED')
     LIMIT 1`,
    [patientIdDb, appointmentDate]
  );
  if ((conflictPatient?.rowCount || 0) > 0) { 
    throw new Error('You already have an appointment on this date'); 
  }
  
  // Insert appointment with date only (no time) - use default time of 09:00:00
  const insertRes = await pool.query(
    `INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, status, reason_for_visit)
     VALUES ($1, $2, $3, '09:00:00', 'PENDING', $4)
     RETURNING id, appointment_date, appointment_time`,
    [patientIdDb, doctorIdDb, appointmentDate, reasonForVisit || null]
  );
  return insertRes.rows[0];
};

export const cancelPatientAppointment = async (
  patientUserId: string,
  appointmentId: string
) => {
  const verify = await pool.query(
    `SELECT a.id
     FROM appointments a
     JOIN patients p ON a.patient_id = p.id
     WHERE a.id = $1 AND p.user_id = $2 AND a.status = 'PENDING'`,
    [appointmentId, patientUserId]
  );
  if (verify.rowCount === 0) { throw new Error('Appointment not cancellable or not owned by patient'); }
  await pool.query(`UPDATE appointments SET status = 'CANCELLED', updated_at = NOW() WHERE id = $1`, [appointmentId]);
  return { id: appointmentId, status: 'CANCELLED' };
};

export const getDoctorAvailabilityForDateRange = async (
  doctorIdOrUserId: string,
  startDate: string,
  endDate: string
) => {
  let actualDoctorId = doctorIdOrUserId;
  const doctorCheck = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorIdOrUserId]);
  if (doctorCheck.rowCount && doctorCheck.rowCount > 0) { actualDoctorId = doctorCheck.rows[0].id; }
  const result = await pool.query(
    `SELECT 
      date_series::date as date,
      is_doctor_available($1, date_series::date) as is_available
    FROM generate_series($2::date, $3::date, '1 day'::interval) as date_series
    ORDER BY date_series`,
    [actualDoctorId, startDate, endDate]
  );
  return result.rows.map((row: any) => ({ date: row.date, isAvailable: row.is_available }));
};

export const getDoctorAvailabilityForDate = async (
  doctorIdOrUserId: string,
  date: string
) => {
  let actualDoctorId = doctorIdOrUserId;
  const doctorCheck = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorIdOrUserId]);
  if (doctorCheck.rowCount && doctorCheck.rowCount > 0) { 
    actualDoctorId = doctorCheck.rows[0].id; 
  }
  
  // For date-only bookings, check if doctor has any exceptions for this date
  const result = await pool.query(
    `SELECT is_available, reason
     FROM doctor_exceptions
     WHERE doctor_id = $1 AND exception_date = $2`,
    [actualDoctorId, date]
  );
  
  // If there's an exception, use that; otherwise assume available (for date-only bookings)
  if (result.rows.length > 0) {
    return {
      date,
      isAvailable: result.rows[0].is_available
    };
  }
  
  // For date-only bookings, doctor is available every day including weekends
  return {
    date,
    isAvailable: true
  };
};

export const getDoctorExceptionDatesForMonth = async (
  doctorIdOrUserId: string,
  month: string
) => {
  let actualDoctorId = doctorIdOrUserId;
  const doctorCheck = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorIdOrUserId]);
  if (doctorCheck.rowCount && doctorCheck.rowCount > 0) { actualDoctorId = doctorCheck.rows[0].id; }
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


