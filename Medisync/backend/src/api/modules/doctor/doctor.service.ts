import { pool } from '../../../config/database';

export const getDoctorAppointments = async (doctorUserId: string) => {
  const result = await pool.query(
    `SELECT 
      a.id,
      p.first_name as patient_first_name,
      p.middle_name as patient_middle_name,
      p.last_name as patient_last_name,
      a.appointment_time,
      a.reason_for_visit,
      a.status
    FROM appointments a
    JOIN patients p ON a.patient_id = p.id
    JOIN doctors d ON a.doctor_id = d.id
    WHERE d.user_id = $1 AND a.appointment_date = CURRENT_DATE
    ORDER BY a.appointment_date ASC`,
    [doctorUserId]
  );
  return result.rows.map((row: any) => ({
    id: row.id,
    patientName: `${row.patient_first_name} ${row.patient_middle_name ? row.patient_middle_name + ' ' : ''}${row.patient_last_name}`,
    appointmentTime: new Date(`1970-01-01T${row.appointment_time}`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    reason: row.reason_for_visit,
    status: row.status,
  }));
};

export const getDoctorQueue = async (doctorUserId: string) => {
  const doctorResult = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorUserId]);
  if (doctorResult.rowCount === 0) { 
    return []; 
  }
  const doctorId = doctorResult.rows[0].id;
  
  const result = await pool.query(
    `SELECT 
      q.queue_type,
      q.id,
      p.first_name as patient_first_name,
      p.middle_name as patient_middle_name,
      p.last_name as patient_last_name,
      p.relationship_to_user,
      p.date_of_birth,
      p.gender,
      p.address,
      p.email as patient_email,
      p.phone_number as patient_phone,
      primary_patient.first_name as primary_user_first_name,
      primary_patient.last_name as primary_user_last_name,
      q.queue_number,
      q.status,
      q.check_in_time,
      q.consultation_start_time,
      q.consultation_end_time,
      q.reason_for_visit,
      q.patient_id,
      q.appointment_id,
      q.handled_by_staff_id,
      q.created_by_staff_id,
      q.created_at,
      q.updated_at
    FROM queue q
    JOIN patients p ON q.patient_id = p.id
    LEFT JOIN patients primary_patient ON p.user_id = primary_patient.user_id AND primary_patient.relationship_to_user = 'SELF'
    WHERE q.doctor_id = $1 AND DATE(q.created_at) = CURRENT_DATE 
      AND q.status IN ('WAITING', 'ARRIVED', 'CALLING', 'SERVING')
    ORDER BY q.queue_number ASC`,
    [doctorId]
  );
  
  return result.rows.map((row: any) => ({
    id: row.id,
    queue_type: row.queue_type,
    patient_name: `${row.patient_first_name} ${row.patient_middle_name ? row.patient_middle_name + ' ' : ''}${row.patient_last_name}`,
    queue_number: row.queue_number,
    status: row.status,
    check_in_time: row.check_in_time,
    consultation_start_time: row.consultation_start_time,
    consultation_end_time: row.consultation_end_time,
    reason_for_visit: row.reason_for_visit,
    doctor_id: doctorId,
    patient_id: row.patient_id,
    appointment_id: row.appointment_id,
    handled_by_staff_id: row.handled_by_staff_id,
    created_by_staff_id: row.created_by_staff_id,
    created_at: row.created_at,
    updated_at: row.updated_at,
    // Add the expected patient object structure for UI compatibility
    patient: {
      id: row.patient_id,
      firstName: row.patient_first_name,
      lastName: row.patient_last_name,
      email: row.patient_email,
      phoneNumber: row.patient_phone,
      relationshipToUser: row.relationship_to_user,
      dateOfBirth: row.date_of_birth,
      gender: row.gender,
      address: row.address,
      primaryUserFirstName: row.primary_user_first_name,
      primaryUserLastName: row.primary_user_last_name,
    },
    // Add other expected fields for UI compatibility
    queueNumber: row.queue_number,
    checkInTime: row.check_in_time,
    reasonForVisit: row.reason_for_visit,
    type: row.queue_type === 'walk-in' ? 'WALK_IN' : 'SCHEDULED'
  }));
};

export const getTodaysAppointments = async (doctorUserId: string) => {
  const result = await pool.query(
    `SELECT 
      a.id,
      TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as appointment_date,
      a.status,
      a.reason_for_visit,
      a.notes,
      a.created_at,
      a.updated_at,
      p.id as patient_id,
      p.first_name as patient_first_name,
      p.middle_name as patient_middle_name,
      p.last_name as patient_last_name,
      u.email as patient_email,
      p.phone_number as patient_phone,
      p.date_of_birth,
      p.gender,
      p.address,
      p.relationship_to_user,
      u.profile_picture_url as patient_profile_picture,
      primary_patient.first_name as primary_user_first_name,
      primary_patient.last_name as primary_user_last_name
    FROM appointments a
    JOIN patients p ON a.patient_id = p.id
    JOIN users u ON p.user_id = u.id
    JOIN doctors d ON a.doctor_id = d.id
    LEFT JOIN patients primary_patient ON p.user_id = primary_patient.user_id AND primary_patient.relationship_to_user = 'SELF'
    WHERE d.user_id = $1 AND a.appointment_date = CURRENT_DATE
    ORDER BY a.appointment_date ASC`,
    [doctorUserId]
  );
  return result.rows.map((row: any) => ({
    id: row.id,
    patient: { 
      id: row.patient_id, 
      userId: row.patient_id, 
      firstName: row.patient_first_name, 
      middleName: row.patient_middle_name,
      lastName: row.patient_last_name, 
      email: row.patient_email, 
      phoneNumber: row.patient_phone, 
      dateOfBirth: row.date_of_birth, 
      gender: row.gender, 
      address: row.address, 
      relationshipToUser: row.relationship_to_user,
      profilePictureUrl: row.patient_profile_picture,
      primaryUserFirstName: row.primary_user_first_name,
      primaryUserLastName: row.primary_user_last_name
    },
    appointmentDate: row.appointment_date,
    status: row.status,
    reasonForVisit: row.reason_for_visit,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
};

export const getUpcomingAppointments = async (doctorUserId: string) => {
  const result = await pool.query(
    `SELECT 
      a.id,
      TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as appointment_date,
      a.status,
      a.reason_for_visit,
      a.notes,
      a.created_at,
      a.updated_at,
      p.id as patient_id,
      p.first_name as patient_first_name,
      p.middle_name as patient_middle_name,
      p.last_name as patient_last_name,
      u.email as patient_email,
      p.phone_number as patient_phone,
      p.date_of_birth,
      p.gender,
      p.address,
      p.relationship_to_user,
      u.profile_picture_url as patient_profile_picture,
      primary_patient.first_name as primary_user_first_name,
      primary_patient.last_name as primary_user_last_name
    FROM appointments a
    JOIN patients p ON a.patient_id = p.id
    JOIN users u ON p.user_id = u.id
    JOIN doctors d ON a.doctor_id = d.id
    LEFT JOIN patients primary_patient ON p.user_id = primary_patient.user_id AND primary_patient.relationship_to_user = 'SELF'
    WHERE d.user_id = $1 
      AND a.appointment_date >= CURRENT_DATE 
      AND a.appointment_date <= CURRENT_DATE + INTERVAL '7 days'
      AND a.status IN ('SCHEDULED', 'IN_PROGRESS')
    ORDER BY a.appointment_date ASC`,
    [doctorUserId]
  );
  return result.rows.map((row: any) => ({
    id: row.id,
    patient: { 
      id: row.patient_id, 
      userId: row.patient_id, 
      firstName: row.patient_first_name, 
      middleName: row.patient_middle_name,
      lastName: row.patient_last_name, 
      email: row.patient_email, 
      phoneNumber: row.patient_phone, 
      dateOfBirth: row.date_of_birth, 
      gender: row.gender, 
      address: row.address, 
      relationshipToUser: row.relationship_to_user,
      profilePictureUrl: row.patient_profile_picture,
      primaryUserFirstName: row.primary_user_first_name,
      primaryUserLastName: row.primary_user_last_name
    },
    appointmentDate: row.appointment_date,
    status: row.status,
    reasonForVisit: row.reason_for_visit,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
};

export const getDoctorAvailability = async (doctorUserId: string, month: string) => {
  const doctorRes = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorUserId]);
  if (doctorRes.rowCount === 0) { throw new Error('Doctor not found'); }
  const doctorId = doctorRes.rows[0].id;
  const [year, monthNum] = month.split('-').map(Number);
  const startDate = new Date(year, monthNum - 1, 1);
  const endDate = new Date(year, monthNum, 0);
  const result = await pool.query(
    `SELECT exception_date, is_available, reason, start_time, end_time
     FROM doctor_exceptions
     WHERE doctor_id = $1 
       AND exception_date >= $2 
       AND exception_date <= $3
     ORDER BY exception_date`,
    [doctorId, startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]]
  );
  return result.rows.map((row: any) => ({ date: row.exception_date, isAvailable: row.is_available, reason: row.reason, startTime: row.start_time, endTime: row.end_time }));
};

export const toggleDoctorAvailability = async (doctorUserId: string, date: string) => {
  const doctorRes = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorUserId]);
  if (doctorRes.rowCount === 0) { throw new Error('Doctor not found'); }
  const doctorId = doctorRes.rows[0].id;
  const existingRes = await pool.query('SELECT id, is_available FROM doctor_exceptions WHERE doctor_id = $1 AND exception_date = $2', [doctorId, date]);
  if (existingRes.rowCount && existingRes.rowCount > 0) {
    const existing = existingRes.rows[0];
    if (existing.is_available) { await pool.query('DELETE FROM doctor_exceptions WHERE id = $1', [existing.id]); return { date, isAvailable: null, action: 'deleted' }; }
    await pool.query('UPDATE doctor_exceptions SET is_available = true, updated_at = NOW() WHERE id = $1', [existing.id]);
    return { date, isAvailable: true, action: 'updated' };
  }
  await pool.query('INSERT INTO doctor_exceptions (doctor_id, exception_date, is_available, reason) VALUES ($1, $2, false, $3)', [doctorId, date, 'Marked unavailable by doctor']);
  return { date, isAvailable: false, action: 'created' };
};


