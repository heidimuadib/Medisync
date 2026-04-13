import { pool } from '../../../config/database.js';

export const fetchPatientAppointments = async (patientId: string) => {
  const result = await pool.query(
    `SELECT 
      id,
      TO_CHAR(appointment_date, 'YYYY-MM-DD') as visit_date,
      status
    FROM appointments
    WHERE patient_id = $1
    AND status NOT IN ('CANCELLED', 'REJECTED')`,
    [patientId]
  );
  return result.rows;
};

export const getDoctorAppointments = async (doctorUserId: string) => {
  const result = await pool.query(
    `SELECT 
      a.id,
      p.first_name as patient_first_name,
      p.middle_name as patient_middle_name,
      p.last_name as patient_last_name,
      a.appointment_time,
      a.reason_for_visit,
      a.status,
      a.was_approved
    FROM appointments a
    JOIN patients p ON a.patient_id = p.id
    JOIN doctors d ON a.doctor_id = d.id
    WHERE d.user_id = $1 AND a.appointment_date = CURRENT_DATE
    AND (a.status IN ('APPROVED', 'IN_PROGRESS', 'COMPLETED', 'NO_SHOW') OR (a.status = 'CANCELLED' AND a.was_approved = TRUE))
    ORDER BY a.appointment_date ASC`,
    [doctorUserId]
  );
  return result.rows.map((row: any) => ({
    id: row.id,
    patientName: `${row.patient_first_name} ${row.patient_middle_name ? row.patient_middle_name + ' ' : ''}${row.patient_last_name}`,
    appointmentTime: new Date(`1970-01-01T${row.appointment_time}`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    reason: row.reason_for_visit,
    status: row.status,
    was_approved: row.was_approved,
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
    LEFT JOIN latest_patient_vitals lpv ON p.id = lpv.patient_id
    WHERE q.doctor_id = $1 AND q.queue_date = CURRENT_DATE 
      AND q.status IN ('WAITING', 'ARRIVED', 'CALLING', 'SERVING', 'SKIPPED')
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
      // Pass triage vitals
      vitals: {
        weight: row.weight_kg,
        height: row.height_cm,
        sys: row.systolic_bp,
        dia: row.diastolic_bp,
        hr: row.heart_rate_bpm,
        rr: row.respiratory_rate_bpm,
        temp: row.temperature_c,
        spo2: row.oxygen_saturation_pct,
        bmi: row.bmi,
        vitalId: row.vital_id
      }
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
      p.user_id as patient_user_id,
      p.first_name as patient_first_name,
      p.middle_name as patient_middle_name,
      p.last_name as patient_last_name,
      p.email as patient_email_direct,
      u.email as patient_email,
      p.phone_number as patient_phone,
      p.date_of_birth,
      p.gender,
      p.address,
      p.relationship_to_user,
      u.profile_picture_url as patient_profile_picture,
      primary_patient.first_name as primary_user_first_name,
      primary_patient.last_name as primary_user_last_name,
      primary_patient.email as primary_user_email_direct,
      primary_pu.email as primary_user_email,
      primary_patient.phone_number as primary_user_phone,
      primary_patient.address as primary_user_address,
      primary_patient.date_of_birth as primary_user_dob,
      primary_patient.gender as primary_user_gender,
      a.was_approved
    FROM appointments a
    JOIN patients p ON a.patient_id = p.id
    LEFT JOIN users u ON p.user_id = u.id
    JOIN doctors d ON a.doctor_id = d.id
    LEFT JOIN patients primary_patient ON (
      (p.user_id IS NOT NULL AND primary_patient.user_id = p.user_id AND primary_patient.relationship_to_user = 'SELF')
      OR
      (p.user_id IS NULL AND p.email IS NOT NULL AND primary_patient.email = p.email AND primary_patient.relationship_to_user = 'SELF')
    )
    LEFT JOIN users primary_pu ON primary_patient.user_id = primary_pu.id
    WHERE d.user_id = $1 AND a.appointment_date = CURRENT_DATE
    AND (a.status IN ('APPROVED', 'IN_PROGRESS', 'COMPLETED', 'NO_SHOW') OR (a.status = 'CANCELLED' AND a.was_approved = TRUE))
    ORDER BY a.appointment_date ASC`,
    [doctorUserId]
  );
  
  // Post-process rows to ensure primary patient data for dependents (same logic as staff)
  const processedRows = await Promise.all(result.rows.map(async (row: any) => {
    // If this is a dependent and we don't have complete primary patient info
    if (row.relationship_to_user && 
        row.relationship_to_user !== 'SELF' &&
        !row.primary_user_first_name) {
      
      console.log('🔍 [getTodaysAppointments] Looking for primary patient for dependent:', {
        patient_id: row.patient_id,
        patient_user_id: row.patient_user_id,
        relationship: row.relationship_to_user,
        patient_email: row.patient_email_direct,
        patient_phone: row.patient_phone,
      });
      
      // Strategy 1: Try to find by user_id (if dependent has user_id)
      if (row.patient_user_id) {
        console.log('🔍 [getTodaysAppointments] Strategy 1: Searching by user_id:', row.patient_user_id);
        const primaryRes = await pool.query(
          `SELECT p.*, u.email as user_email
           FROM patients p
           LEFT JOIN users u ON p.user_id = u.id
           WHERE p.user_id = $1 AND p.relationship_to_user = 'SELF'
           LIMIT 1`,
          [row.patient_user_id]
        );
        
        console.log('🔍 [getTodaysAppointments] Strategy 1 results:', primaryRes.rowCount);
        
        if (primaryRes.rowCount && primaryRes.rowCount > 0) {
          const primary = primaryRes.rows[0];
          row.primary_user_first_name = primary.first_name;
          row.primary_user_last_name = primary.last_name;
          row.primary_user_email = primary.user_email || primary.email;
          row.primary_user_phone = primary.phone_number;
          row.primary_user_address = primary.address;
          row.primary_user_dob = primary.date_of_birth;
          row.primary_user_gender = primary.gender;
          console.log('✅ [getTodaysAppointments] Found primary via user_id:', {
            name: `${primary.first_name} ${primary.last_name}`,
            email: row.primary_user_email,
          });
        }
      }
      
      // Strategy 2: Try to find by email (if dependent has email)
      if (!row.primary_user_first_name && row.patient_email_direct) {
        console.log('🔍 [getTodaysAppointments] Strategy 2: Searching by email:', row.patient_email_direct);
        const primaryRes = await pool.query(
          `SELECT p.*, u.email as user_email
           FROM patients p
           LEFT JOIN users u ON p.user_id = u.id
           WHERE p.email = $1 AND p.relationship_to_user = 'SELF'
           LIMIT 1`,
          [row.patient_email_direct]
        );
        
        console.log('🔍 [getTodaysAppointments] Strategy 2 results:', primaryRes.rowCount);
        
        if (primaryRes.rowCount && primaryRes.rowCount > 0) {
          const primary = primaryRes.rows[0];
          row.primary_user_first_name = primary.first_name;
          row.primary_user_last_name = primary.last_name;
          row.primary_user_email = primary.user_email || primary.email;
          row.primary_user_phone = primary.phone_number;
          row.primary_user_address = primary.address;
          row.primary_user_dob = primary.date_of_birth;
          row.primary_user_gender = primary.gender;
          console.log('✅ [getTodaysAppointments] Found primary via email:', {
            name: `${primary.first_name} ${primary.last_name}`,
            email: row.primary_user_email,
          });
        }
      }
      
      // Strategy 3: Find by matching phone number (if dependent has phone)
      if (!row.primary_user_first_name && row.patient_phone) {
        console.log('🔍 [getTodaysAppointments] Strategy 3: Searching by phone:', row.patient_phone);
        const primaryRes = await pool.query(
          `SELECT p.*, u.email as user_email
           FROM patients p
           LEFT JOIN users u ON p.user_id = u.id
           WHERE p.phone_number = $1 AND p.relationship_to_user = 'SELF'
           LIMIT 1`,
          [row.patient_phone]
        );
        
        console.log('🔍 [getTodaysAppointments] Strategy 3 results:', primaryRes.rowCount);
        
        if (primaryRes.rowCount && primaryRes.rowCount > 0) {
          const primary = primaryRes.rows[0];
          row.primary_user_first_name = primary.first_name;
          row.primary_user_last_name = primary.last_name;
          row.primary_user_email = primary.user_email || primary.email;
          row.primary_user_phone = primary.phone_number;
          row.primary_user_address = primary.address;
          row.primary_user_dob = primary.date_of_birth;
          row.primary_user_gender = primary.gender;
          console.log('✅ [getTodaysAppointments] Found primary via phone:', {
            name: `${primary.first_name} ${primary.last_name}`,
            email: row.primary_user_email,
          });
        }
      }
      
      if (!row.primary_user_first_name) {
        console.log('❌ [getTodaysAppointments] Could not find primary patient for dependent');
      }
    }
    
    return row;
  }));
  
  return processedRows.map((row: any) => ({
    id: row.id,
    patient: { 
      id: row.patient_id, 
      userId: row.patient_id, 
      firstName: row.patient_first_name, 
      middleName: row.patient_middle_name,
      lastName: row.patient_last_name, 
      email: row.patient_email || row.patient_email_direct, 
      phoneNumber: row.patient_phone, 
      dateOfBirth: row.date_of_birth, 
      gender: row.gender, 
      address: row.address, 
      relationshipToUser: row.relationship_to_user,
      profilePictureUrl: row.patient_profile_picture,
      primaryUserFirstName: row.primary_user_first_name,
      primaryUserLastName: row.primary_user_last_name,
      primaryUserEmail: row.primary_user_email,
      primaryUserPhone: row.primary_user_phone,
      primaryUserAddress: row.primary_user_address,
      primaryUserDOB: row.primary_user_dob,
      primaryUserGender: row.primary_user_gender
    },
    appointmentDate: row.appointment_date,
    status: row.status,
    reasonForVisit: row.reason_for_visit,
    notes: row.notes,
    was_approved: row.was_approved,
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
      a.was_approved,
      a.created_at,
      a.updated_at,
      p.id as patient_id,
      p.user_id as patient_user_id,
      p.first_name as patient_first_name,
      p.middle_name as patient_middle_name,
      p.last_name as patient_last_name,
      p.email as patient_email_direct,
      u.email as patient_email,
      p.phone_number as patient_phone,
      p.date_of_birth,
      p.gender,
      p.address,
      p.relationship_to_user,
      u.profile_picture_url as patient_profile_picture,
      primary_patient.first_name as primary_user_first_name,
      primary_patient.last_name as primary_user_last_name,
      primary_patient.email as primary_user_email_direct,
      primary_pu.email as primary_user_email,
      primary_patient.phone_number as primary_user_phone,
      primary_patient.address as primary_user_address,
      primary_patient.date_of_birth as primary_user_dob,
      primary_patient.gender as primary_user_gender
    FROM appointments a
    JOIN patients p ON a.patient_id = p.id
    LEFT JOIN users u ON p.user_id = u.id
    JOIN doctors d ON a.doctor_id = d.id
    LEFT JOIN patients primary_patient ON (
      (p.user_id IS NOT NULL AND primary_patient.user_id = p.user_id AND primary_patient.relationship_to_user = 'SELF')
      OR
      (p.user_id IS NULL AND p.email IS NOT NULL AND primary_patient.email = p.email AND primary_patient.relationship_to_user = 'SELF')
    )
    LEFT JOIN users primary_pu ON primary_patient.user_id = primary_pu.id
    WHERE d.user_id = $1 
      AND a.appointment_date >= CURRENT_DATE 
      AND a.appointment_date <= CURRENT_DATE + INTERVAL '7 days'
      AND a.status IN ('APPROVED', 'IN_PROGRESS')
    ORDER BY a.appointment_date ASC`,
    [doctorUserId]
  );
  
  // Post-process rows to ensure primary patient data for dependents (same logic as staff)
  const processedRows = await Promise.all(result.rows.map(async (row: any) => {
    // If this is a dependent and we don't have complete primary patient info
    if (row.relationship_to_user && 
        row.relationship_to_user !== 'SELF' &&
        !row.primary_user_first_name) {
      
      console.log('🔍 [getUpcomingAppointments] Looking for primary patient for dependent:', {
        patient_id: row.patient_id,
        patient_user_id: row.patient_user_id,
        relationship: row.relationship_to_user,
        patient_email: row.patient_email_direct,
        patient_phone: row.patient_phone,
      });
      
      // Strategy 1: Try to find by user_id (if dependent has user_id)
      if (row.patient_user_id) {
        console.log('🔍 [getUpcomingAppointments] Strategy 1: Searching by user_id:', row.patient_user_id);
        const primaryRes = await pool.query(
          `SELECT p.*, u.email as user_email
           FROM patients p
           LEFT JOIN users u ON p.user_id = u.id
           WHERE p.user_id = $1 AND p.relationship_to_user = 'SELF'
           LIMIT 1`,
          [row.patient_user_id]
        );
        
        console.log('🔍 [getUpcomingAppointments] Strategy 1 results:', primaryRes.rowCount);
        
        if (primaryRes.rowCount && primaryRes.rowCount > 0) {
          const primary = primaryRes.rows[0];
          row.primary_user_first_name = primary.first_name;
          row.primary_user_last_name = primary.last_name;
          row.primary_user_email = primary.user_email || primary.email;
          row.primary_user_phone = primary.phone_number;
          row.primary_user_address = primary.address;
          row.primary_user_dob = primary.date_of_birth;
          row.primary_user_gender = primary.gender;
          console.log('✅ [getUpcomingAppointments] Found primary via user_id:', {
            name: `${primary.first_name} ${primary.last_name}`,
            email: row.primary_user_email,
          });
        }
      }
      
      // Strategy 2: Try to find by email (if dependent has email)
      if (!row.primary_user_first_name && row.patient_email_direct) {
        console.log('🔍 [getUpcomingAppointments] Strategy 2: Searching by email:', row.patient_email_direct);
        const primaryRes = await pool.query(
          `SELECT p.*, u.email as user_email
           FROM patients p
           LEFT JOIN users u ON p.user_id = u.id
           WHERE p.email = $1 AND p.relationship_to_user = 'SELF'
           LIMIT 1`,
          [row.patient_email_direct]
        );
        
        console.log('🔍 [getUpcomingAppointments] Strategy 2 results:', primaryRes.rowCount);
        
        if (primaryRes.rowCount && primaryRes.rowCount > 0) {
          const primary = primaryRes.rows[0];
          row.primary_user_first_name = primary.first_name;
          row.primary_user_last_name = primary.last_name;
          row.primary_user_email = primary.user_email || primary.email;
          row.primary_user_phone = primary.phone_number;
          row.primary_user_address = primary.address;
          row.primary_user_dob = primary.date_of_birth;
          row.primary_user_gender = primary.gender;
          console.log('✅ [getUpcomingAppointments] Found primary via email:', {
            name: `${primary.first_name} ${primary.last_name}`,
            email: row.primary_user_email,
          });
        }
      }
      
      // Strategy 3: Find by matching phone number (if dependent has phone)
      if (!row.primary_user_first_name && row.patient_phone) {
        console.log('🔍 [getUpcomingAppointments] Strategy 3: Searching by phone:', row.patient_phone);
        const primaryRes = await pool.query(
          `SELECT p.*, u.email as user_email
           FROM patients p
           LEFT JOIN users u ON p.user_id = u.id
           WHERE p.phone_number = $1 AND p.relationship_to_user = 'SELF'
           LIMIT 1`,
          [row.patient_phone]
        );
        
        console.log('🔍 [getUpcomingAppointments] Strategy 3 results:', primaryRes.rowCount);
        
        if (primaryRes.rowCount && primaryRes.rowCount > 0) {
          const primary = primaryRes.rows[0];
          row.primary_user_first_name = primary.first_name;
          row.primary_user_last_name = primary.last_name;
          row.primary_user_email = primary.user_email || primary.email;
          row.primary_user_phone = primary.phone_number;
          row.primary_user_address = primary.address;
          row.primary_user_dob = primary.date_of_birth;
          row.primary_user_gender = primary.gender;
          console.log('✅ [getUpcomingAppointments] Found primary via phone:', {
            name: `${primary.first_name} ${primary.last_name}`,
            email: row.primary_user_email,
          });
        }
      }
      
      if (!row.primary_user_first_name) {
        console.log('❌ [getUpcomingAppointments] Could not find primary patient for dependent');
      }
    }
    
    return row;
  }));
  
  return processedRows.map((row: any) => ({
    id: row.id,
    patient: { 
      id: row.patient_id, 
      userId: row.patient_id, 
      firstName: row.patient_first_name, 
      middleName: row.patient_middle_name,
      lastName: row.patient_last_name, 
      email: row.patient_email || row.patient_email_direct, 
      phoneNumber: row.patient_phone, 
      dateOfBirth: row.date_of_birth, 
      gender: row.gender, 
      address: row.address, 
      relationshipToUser: row.relationship_to_user,
      profilePictureUrl: row.patient_profile_picture,
      primaryUserFirstName: row.primary_user_first_name,
      primaryUserLastName: row.primary_user_last_name,
      primaryUserEmail: row.primary_user_email,
      primaryUserPhone: row.primary_user_phone,
      primaryUserAddress: row.primary_user_address,
      primaryUserDOB: row.primary_user_dob,
      primaryUserGender: row.primary_user_gender
    },
    appointmentDate: row.appointment_date,
    status: row.status,
    reasonForVisit: row.reason_for_visit,
    notes: row.notes,
    was_approved: row.was_approved,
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


