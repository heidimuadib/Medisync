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
      a.reason_for_visit,
      NULL as walk_in_reason
    FROM queue q
    JOIN appointments a ON q.appointment_id = a.id
    JOIN patients p ON a.patient_id = p.id
    JOIN users pu ON p.user_id = pu.id
    WHERE q.doctor_id = $1 AND q.queue_date = CURRENT_DATE AND q.status IN ('WAITING', 'IN_CONSULTATION')
    
    UNION ALL
    
    SELECT 
      'walk_in' as queue_type,
      wq.id,
      pu.first_name as patient_first_name,
      pu.last_name as patient_last_name,
      wq.queue_number,
      wq.status,
      wq.check_in_time,
      NULL as appointment_reason,
      wq.reason_for_visit as walk_in_reason
    FROM walk_in_queue wq
    JOIN patients p ON wq.patient_id = p.id
    JOIN users pu ON p.user_id = pu.id
    WHERE wq.doctor_id = $1 AND wq.queue_date = CURRENT_DATE AND wq.status IN ('WAITING', 'IN_CONSULTATION')
    
    ORDER BY queue_number ASC`,
    [doctorId]
  );
  
  return result.rows.map((row: any) => ({
    id: row.id,
    queueType: row.queue_type,
    patientName: `${row.patient_first_name} ${row.patient_last_name}`,
    queueNumber: row.queue_number,
    status: row.status,
    checkInTime: new Date(row.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    reason: row.walk_in_reason || row.reason_for_visit,
  }));
};
