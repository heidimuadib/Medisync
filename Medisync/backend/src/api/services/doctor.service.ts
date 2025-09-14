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
  // Get the doctor's actual ID from the user ID
  const doctorResult = await pool.query(
    'SELECT id FROM doctors WHERE user_id = $1',
    [doctorUserId]
  );
  
  if (doctorResult.rowCount === 0) {
    return [];
  }
  
  const doctorId = doctorResult.rows[0].id;
  
  // Query both scheduled and walk-in queues
  const result = await pool.query(
    `SELECT 
      'scheduled' as queue_type,
      q.id,
      pu.first_name as patient_first_name,
      pu.last_name as patient_last_name,
      q.queue_number,
      q.status,
      q.check_in_time,
      q.consultation_start_time,
      q.consultation_end_time,
      a.reason_for_visit,
      a.patient_id,
      a.id as appointment_id,
      NULL as walk_in_reason
    FROM queue q
    JOIN appointments a ON q.appointment_id = a.id
    JOIN patients p ON a.patient_id = p.id
    JOIN users pu ON p.user_id = pu.id
    WHERE q.doctor_id = $1 AND q.queue_date = CURRENT_DATE
    
    UNION ALL
    
    SELECT 
      'walk_in' as queue_type,
      wq.id,
      pu.first_name as patient_first_name,
      pu.last_name as patient_last_name,
      wq.queue_number,
      wq.status,
      wq.check_in_time,
      wq.consultation_start_time,
      wq.consultation_end_time,
      NULL as appointment_reason,
      wq.patient_id,
      NULL as appointment_id,
      wq.reason_for_visit as walk_in_reason
    FROM walk_in_queue wq
    JOIN patients p ON wq.patient_id = p.id
    JOIN users pu ON p.user_id = pu.id
    WHERE wq.doctor_id = $1 AND wq.queue_date = CURRENT_DATE
    
    ORDER BY queue_number ASC`,
    [doctorId]
  );
  
  return result.rows.map((row: any) => ({
    id: row.id,
    queue_type: row.queue_type,
    patient_name: `${row.patient_first_name} ${row.patient_last_name}`,
    queue_number: row.queue_number,
    status: row.status,
    check_in_time: row.check_in_time,
    consultation_start_time: row.consultation_start_time,
    consultation_end_time: row.consultation_end_time,
    reason_for_visit: row.walk_in_reason || row.reason_for_visit,
    doctor_id: doctorId,
    patient_id: row.patient_id || null,
    appointment_id: row.appointment_id || null
  }));
};

// Get today's appointments
export const getTodaysAppointments = async (doctorUserId: string) => {
  const result = await pool.query(
    `SELECT 
      a.id,
      a.appointment_date,
      a.appointment_time,
      a.status,
      a.reason_for_visit,
      a.notes,
      a.created_at,
      a.updated_at,
      p.id as patient_id,
      u.first_name as patient_first_name,
      u.last_name as patient_last_name,
      u.email as patient_email,
      u.phone_number as patient_phone,
      p.date_of_birth,
      p.gender,
      p.address,
      u.profile_picture_url as patient_profile_picture
    FROM appointments a
    JOIN patients p ON a.patient_id = p.id
    JOIN users u ON p.user_id = u.id
    JOIN doctors d ON a.doctor_id = d.id
    WHERE d.user_id = $1 AND a.appointment_date = CURRENT_DATE
    ORDER BY a.appointment_time ASC`,
    [doctorUserId]
  );

  return result.rows.map((row: any) => ({
    id: row.id,
    patient: {
      id: row.patient_id,
      userId: row.patient_id,
      firstName: row.patient_first_name,
      lastName: row.patient_last_name,
      email: row.patient_email,
      phoneNumber: row.patient_phone,
      dateOfBirth: row.date_of_birth,
      gender: row.gender,
      address: row.address,
      profilePictureUrl: row.patient_profile_picture,
    },
    appointmentDate: row.appointment_date,
    appointmentTime: row.appointment_time,
    status: row.status,
    reasonForVisit: row.reason_for_visit,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
};

// Get upcoming appointments (next 7 days)
export const getUpcomingAppointments = async (doctorUserId: string) => {
  const result = await pool.query(
    `SELECT 
      a.id,
      a.appointment_date,
      a.appointment_time,
      a.status,
      a.reason_for_visit,
      a.notes,
      a.created_at,
      a.updated_at,
      p.id as patient_id,
      u.first_name as patient_first_name,
      u.last_name as patient_last_name,
      u.email as patient_email,
      u.phone_number as patient_phone,
      p.date_of_birth,
      p.gender,
      p.address,
      u.profile_picture_url as patient_profile_picture
    FROM appointments a
    JOIN patients p ON a.patient_id = p.id
    JOIN users u ON p.user_id = u.id
    JOIN doctors d ON a.doctor_id = d.id
    WHERE d.user_id = $1 
      AND a.appointment_date >= CURRENT_DATE 
      AND a.appointment_date <= CURRENT_DATE + INTERVAL '7 days'
      AND a.status IN ('SCHEDULED', 'IN_PROGRESS')
    ORDER BY a.appointment_date ASC, a.appointment_time ASC`,
    [doctorUserId]
  );

  return result.rows.map((row: any) => ({
    id: row.id,
    patient: {
      id: row.patient_id,
      userId: row.patient_id,
      firstName: row.patient_first_name,
      lastName: row.patient_last_name,
      email: row.patient_email,
      phoneNumber: row.patient_phone,
      dateOfBirth: row.date_of_birth,
      gender: row.gender,
      address: row.address,
      profilePictureUrl: row.patient_profile_picture,
    },
    appointmentDate: row.appointment_date,
    appointmentTime: row.appointment_time,
    status: row.status,
    reasonForVisit: row.reason_for_visit,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
};

// Get doctor availability for a given month
export const getDoctorAvailability = async (doctorUserId: string, month: string) => {
  // Get doctor ID from user ID
  const doctorRes = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorUserId]);
  if (doctorRes.rowCount === 0) {
    throw new Error('Doctor not found');
  }
  const doctorId = doctorRes.rows[0].id;

  // Parse month to get start and end dates
  const [year, monthNum] = month.split('-').map(Number);
  const startDate = new Date(year, monthNum - 1, 1);
  const endDate = new Date(year, monthNum, 0); // Last day of the month

  // Query doctor_exceptions for the month
  const result = await pool.query(
    `SELECT exception_date, is_available, reason, start_time, end_time
     FROM doctor_exceptions
     WHERE doctor_id = $1 
       AND exception_date >= $2 
       AND exception_date <= $3
     ORDER BY exception_date`,
    [doctorId, startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]]
  );

  return result.rows.map((row: any) => ({
    date: row.exception_date,
    isAvailable: row.is_available,
    reason: row.reason,
    startTime: row.start_time,
    endTime: row.end_time,
  }));
};

// Toggle doctor availability for a specific date
export const toggleDoctorAvailability = async (doctorUserId: string, date: string) => {
  // Get doctor ID from user ID
  const doctorRes = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorUserId]);
  if (doctorRes.rowCount === 0) {
    throw new Error('Doctor not found');
  }
  const doctorId = doctorRes.rows[0].id;

  // Check if exception exists for this date
  const existingRes = await pool.query(
    'SELECT id, is_available FROM doctor_exceptions WHERE doctor_id = $1 AND exception_date = $2',
    [doctorId, date]
  );

  if (existingRes.rowCount && existingRes.rowCount > 0) {
    const existing = existingRes.rows[0];
    if (existing.is_available) {
      // If currently available override, delete the exception (return to default)
      await pool.query('DELETE FROM doctor_exceptions WHERE id = $1', [existing.id]);
      return { date, isAvailable: null, action: 'deleted' }; // null means default (available)
    } else {
      // If currently unavailable, make it available override
      await pool.query(
        'UPDATE doctor_exceptions SET is_available = true, updated_at = NOW() WHERE id = $1',
        [existing.id]
      );
      return { date, isAvailable: true, action: 'updated' };
    }
  } else {
    // No exception exists, create one marking the date as unavailable
    await pool.query(
      'INSERT INTO doctor_exceptions (doctor_id, exception_date, is_available, reason) VALUES ($1, $2, false, $3)',
      [doctorId, date, 'Marked unavailable by doctor']
    );
    return { date, isAvailable: false, action: 'created' };
  }
};
