import { Request, Response } from 'express';
import * as doctorService from '../doctor/doctor.service';
import { pool } from '../../../config/database';
import path from 'path';

export const getDoctorAppointments = async (req: Request, res: Response) => {
  try {
    const doctorId = (req as any).user.id;
    const appointments = await doctorService.getDoctorAppointments(doctorId);
    res.status(200).json(appointments);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch doctor appointments', error: error.message });
  }
};

export const getDoctorQueue = async (req: Request, res: Response) => {
  try {
    const doctorId = (req as any).user.id;
    const queue = await doctorService.getDoctorQueue(doctorId);
    res.status(200).json(queue);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch doctor queue', error: error.message });
  }
};

export const updateAppointmentStatus = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { id } = req.params;
    const { status } = req.body || {};
    if (!id || !status) return res.status(400).json({ message: 'id and status are required' });
    const allowed = ['PENDING','APPROVED','REJECTED','CANCELLED','RESCHEDULED','NO_SHOW','COMPLETED'];
    if (!allowed.includes(status)) return res.status(400).json({ message: 'Invalid status' });
    const verify = await pool.query(
      `SELECT a.id FROM appointments a 
       JOIN doctors d ON a.doctor_id = d.id
       WHERE a.id = $1 AND d.user_id = $2`,
      [id, doctorUserId]
    );
    if (verify.rowCount === 0) return res.status(403).json({ message: 'Not authorized to update this appointment' });
    await pool.query(`UPDATE appointments SET status = $1, updated_at = NOW() WHERE id = $2`, [status, id]);
    res.status(200).json({ id, status });
  } catch (error: any) {
    res.status(400).json({ message: error.message || 'Failed to update appointment status' });
  }
};

export const getAppointmentsWithFilters = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { status, dateFrom, dateTo, patientName, search, page = 1, limit = 20 } = req.query;
    const doctorRes = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorUserId]);
    if (doctorRes.rowCount === 0) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    const doctorId = doctorRes.rows[0].id;
    let query = `
      SELECT 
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
      WHERE a.doctor_id = $1
    `;
    const queryParams: any[] = [doctorId];
    let paramCount = 1;
    if (status) { query += ` AND a.status = $${++paramCount}`; queryParams.push(status); }
    if (dateFrom) { query += ` AND a.appointment_date >= $${++paramCount}`; queryParams.push(dateFrom); }
    if (dateTo) { query += ` AND a.appointment_date <= $${++paramCount}`; queryParams.push(dateTo); }
    if (patientName) {
      query += ` AND (u.first_name ILIKE $${++paramCount} OR u.last_name ILIKE $${++paramCount})`;
      const namePattern = `%${patientName}%`;
      queryParams.push(namePattern, namePattern);
    }
    if (search) {
      query += ` AND (
        u.first_name ILIKE $${++paramCount} OR 
        u.last_name ILIKE $${++paramCount} OR 
        a.reason_for_visit ILIKE $${++paramCount} OR 
        a.notes ILIKE $${++paramCount}
      )`;
      const searchPattern = `%${search}%`;
      queryParams.push(searchPattern, searchPattern, searchPattern, searchPattern);
    }
    query += ` ORDER BY a.appointment_date ASC, a.appointment_time ASC`;
    const offset = (Number(page) - 1) * Number(limit);
    query += ` LIMIT $${++paramCount} OFFSET $${++paramCount}`;
    queryParams.push(Number(limit), offset);
    const result = await pool.query(query, queryParams);
    let countQuery = `
      SELECT COUNT(*) as total
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u ON p.user_id = u.id
      WHERE a.doctor_id = $1
    `;
    const countParams: any[] = [doctorId];
    let countParamCount = 1;
    if (status) { countQuery += ` AND a.status = $${++countParamCount}`; countParams.push(status); }
    if (dateFrom) { countQuery += ` AND a.appointment_date >= $${++countParamCount}`; countParams.push(dateFrom); }
    if (dateTo) { countQuery += ` AND a.appointment_date <= $${++countParamCount}`; countParams.push(dateTo); }
    if (patientName) {
      countQuery += ` AND (u.first_name ILIKE $${++countParamCount} OR u.last_name ILIKE $${++countParamCount})`;
      const namePattern = `%${patientName}%`;
      countParams.push(namePattern, namePattern);
    }
    if (search) {
      countQuery += ` AND (
        u.first_name ILIKE $${++countParamCount} OR 
        u.last_name ILIKE $${++countParamCount} OR 
        a.reason_for_visit ILIKE $${++countParamCount} OR 
        a.notes ILIKE $${++countParamCount}
      )`;
      const searchPattern = `%${search}%`;
      countParams.push(searchPattern, searchPattern, searchPattern, searchPattern);
    }
    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);
    const appointments = result.rows.map((row: any) => ({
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
    const statsQuery = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'PENDING' THEN 1 END) as pending,
        COUNT(CASE WHEN status = 'APPROVED' THEN 1 END) as approved,
        COUNT(CASE WHEN status = 'COMPLETED' THEN 1 END) as completed,
        COUNT(CASE WHEN status = 'CANCELLED' THEN 1 END) as cancelled,
        COUNT(CASE WHEN status = 'NO_SHOW' THEN 1 END) as no_show,
        COUNT(CASE WHEN appointment_date = CURRENT_DATE THEN 1 END) as today_count,
        COUNT(CASE WHEN appointment_date >= CURRENT_DATE AND appointment_date <= CURRENT_DATE + INTERVAL '7 days' THEN 1 END) as this_week_count
      FROM appointments 
      WHERE doctor_id = $1
    `;
    const statsResult = await pool.query(statsQuery, [doctorId]);
    const stats = statsResult.rows[0];
    res.status(200).json({
      appointments,
      stats: {
        total: parseInt(stats.total),
        pending: parseInt(stats.pending),
        approved: parseInt(stats.approved),
        completed: parseInt(stats.completed),
        cancelled: parseInt(stats.cancelled),
        noShow: parseInt(stats.no_show),
        todayCount: parseInt(stats.today_count),
        thisWeekCount: parseInt(stats.this_week_count),
      },
      pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch appointments', error: error.message });
  }
};

export const getAppointmentStats = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const doctorRes = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorUserId]);
    if (doctorRes.rowCount === 0) { return res.status(404).json({ message: 'Doctor not found' }); }
    const doctorId = doctorRes.rows[0].id;
    const statsQuery = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'PENDING' THEN 1 END) as pending,
        COUNT(CASE WHEN status = 'APPROVED' THEN 1 END) as approved,
        COUNT(CASE WHEN status = 'COMPLETED' THEN 1 END) as completed,
        COUNT(CASE WHEN status = 'CANCELLED' THEN 1 END) as cancelled,
        COUNT(CASE WHEN status = 'NO_SHOW' THEN 1 END) as no_show,
        COUNT(CASE WHEN appointment_date = CURRENT_DATE THEN 1 END) as today_count,
        COUNT(CASE WHEN appointment_date >= CURRENT_DATE AND appointment_date <= CURRENT_DATE + INTERVAL '7 days' THEN 1 END) as this_week_count
      FROM appointments 
      WHERE doctor_id = $1
    `;
    const result = await pool.query(statsQuery, [doctorId]);
    const stats = result.rows[0];
    res.status(200).json({
      total: parseInt(stats.total),
      pending: parseInt(stats.pending),
      approved: parseInt(stats.approved),
      completed: parseInt(stats.completed),
      cancelled: parseInt(stats.cancelled),
      noShow: parseInt(stats.no_show),
      todayCount: parseInt(stats.today_count),
      thisWeekCount: parseInt(stats.this_week_count),
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch appointment statistics', error: error.message });
  }
};

export const getTodaysAppointments = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const appointments = await doctorService.getTodaysAppointments(doctorUserId);
    res.status(200).json({ appointments });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch today\'s appointments', error: error.message });
  }
};

export const getUpcomingAppointments = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const appointments = await doctorService.getUpcomingAppointments(doctorUserId);
    res.status(200).json({ appointments });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch upcoming appointments', error: error.message });
  }
};

export const addAppointmentNotes = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { id } = req.params;
    const { notes } = req.body || {};
    if (!id || !notes) { return res.status(400).json({ message: 'id and notes are required' }); }
    const verify = await pool.query(
      `SELECT a.id FROM appointments a 
       JOIN doctors d ON a.doctor_id = d.id
       WHERE a.id = $1 AND d.user_id = $2`,
      [id, doctorUserId]
    );
    if (verify.rowCount === 0) { return res.status(403).json({ message: 'Not authorized to update this appointment' }); }
    await pool.query(
      `UPDATE appointments SET notes = $1, updated_at = NOW() WHERE id = $2`,
      [notes, id]
    );
    res.status(200).json({ success: true, message: 'Notes added successfully' });
  } catch (error: any) {
    res.status(400).json({ message: error.message || 'Failed to add notes' });
  }
};

export const startConsultation = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { id } = req.params;
    const verify = await pool.query(
      `SELECT a.id FROM appointments a 
       JOIN doctors d ON a.doctor_id = d.id
       WHERE a.id = $1 AND d.user_id = $2`,
      [id, doctorUserId]
    );
    if (verify.rowCount === 0) { return res.status(403).json({ message: 'Not authorized to update this appointment' }); }
    await pool.query(
      `UPDATE appointments SET status = 'APPROVED', updated_at = NOW() WHERE id = $1`,
      [id]
    );
    res.status(200).json({ success: true, message: 'Consultation started' });
  } catch (error: any) {
    res.status(400).json({ message: error.message || 'Failed to start consultation' });
  }
};

export const endConsultation = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { id } = req.params;
    const verify = await pool.query(
      `SELECT a.id FROM appointments a 
       JOIN doctors d ON a.doctor_id = d.id
       WHERE a.id = $1 AND d.user_id = $2`,
      [id, doctorUserId]
    );
    if (verify.rowCount === 0) { return res.status(403).json({ message: 'Not authorized to update this appointment' }); }
    await pool.query(
      `UPDATE appointments SET status = 'COMPLETED', updated_at = NOW() WHERE id = $1`,
      [id]
    );
    res.status(200).json({ success: true, message: 'Consultation completed' });
  } catch (error: any) {
    res.status(400).json({ message: error.message || 'Failed to end consultation' });
  }
};

export const markNoShow = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { id } = req.params;
    const verify = await pool.query(
      `SELECT a.id FROM appointments a 
       JOIN doctors d ON a.doctor_id = d.id
       WHERE a.id = $1 AND d.user_id = $2`,
      [id, doctorUserId]
    );
    if (verify.rowCount === 0) { return res.status(403).json({ message: 'Not authorized to update this appointment' }); }
    await pool.query(
      `UPDATE appointments SET status = 'NO_SHOW', updated_at = NOW() WHERE id = $1`,
      [id]
    );
    res.status(200).json({ success: true, message: 'Patient marked as no-show' });
  } catch (error: any) {
    res.status(400).json({ message: error.message || 'Failed to mark as no-show' });
  }
};

export const cancelAppointment = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { id } = req.params;
    const { reason } = req.body || {};
    const verify = await pool.query(
      `SELECT a.id FROM appointments a 
       JOIN doctors d ON a.doctor_id = d.id
       WHERE a.id = $1 AND d.user_id = $2`,
      [id, doctorUserId]
    );
    if (verify.rowCount === 0) { return res.status(403).json({ message: 'Not authorized to update this appointment' }); }
    await pool.query(
      `UPDATE appointments SET status = 'CANCELLED', notes = COALESCE(notes, '') || CASE WHEN notes IS NOT NULL AND notes != '' THEN '\n' ELSE '' END || 'Cancelled: ' || $1, updated_at = NOW() WHERE id = $2`,
      [reason || 'No reason provided', id]
    );
    res.status(200).json({ success: true, message: 'Appointment cancelled' });
  } catch (error: any) {
    res.status(400).json({ message: error.message || 'Failed to cancel appointment' });
  }
};

export const searchAppointments = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { q } = req.query;
    if (!q) { return res.status(400).json({ message: 'Search query is required' }); }
    const doctorRes = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorUserId]);
    if (doctorRes.rowCount === 0) { return res.status(404).json({ message: 'Doctor not found' }); }
    const doctorId = doctorRes.rows[0].id;
    const searchQuery = `
      SELECT 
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
      WHERE a.doctor_id = $1 AND (
        u.first_name ILIKE $2 OR 
        u.last_name ILIKE $2 OR 
        a.reason_for_visit ILIKE $2 OR 
        a.notes ILIKE $2
      )
      ORDER BY a.appointment_date DESC, a.appointment_time DESC
      LIMIT 50
    `;
    const searchPattern = `%${q}%`;
    const result = await pool.query(searchQuery, [doctorId, searchPattern]);
    const appointments = result.rows.map((row: any) => ({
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
    res.status(200).json({ appointments });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to search appointments', error: error.message });
  }
};

export const getDoctorAvailability = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { month } = req.query as { month?: string };
    if (!month) { return res.status(400).json({ message: 'Month parameter is required (YYYY-MM format)' }); }
    const availability = await doctorService.getDoctorAvailability(doctorUserId, month);
    res.status(200).json({ availability });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch doctor availability', error: error.message });
  }
};

export const toggleDoctorAvailability = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user.id;
    const { date } = req.body as { date?: string };
    if (!date) { return res.status(400).json({ message: 'Date is required (YYYY-MM-DD format)' }); }
    const result = await doctorService.toggleDoctorAvailability(doctorUserId, date);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to toggle doctor availability', error: error.message });
  }
};

export const getPatientMedicalRecords = async (req: Request, res: Response) => {
  try {
    const { patientId } = req.params;
    if (!patientId) return res.status(400).json({ message: 'patientId is required' });
    const result = await pool.query(
      `SELECT 
        record_id, 
        patient_id, 
        doctor_id, 
        appointment_id, 
        visit_date, 
        chief_complaint, 
        diagnosis, 
        treatment_prescription, 
        lab_requests, 
        notes, 
        document_url, 
        created_at, 
        updated_at 
      FROM medical_records 
      WHERE patient_id = $1 
      ORDER BY visit_date DESC, created_at DESC`,
      [patientId]
    );
    res.status(200).json(result.rows);
  } catch (error: any) {
    console.error('Error in getPatientMedicalRecords:', error);
    res.status(500).json({ message: 'Failed to fetch medical records', error: error.message });
  }
};

export const addPatientMedicalRecord = async (req: Request, res: Response) => {
  try {
    const { patientId } = req.params;
    const { 
      doctor_id, 
      appointment_id, 
      visit_date, 
      chief_complaint, 
      diagnosis, 
      treatment_prescription, 
      lab_requests, 
      notes 
    } = req.body;
    if (!patientId || !doctor_id) { return res.status(400).json({ message: 'patientId and doctor_id are required' }); }
    const doctorResult = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctor_id]);
    if (doctorResult.rowCount === 0) { return res.status(400).json({ message: 'Doctor not found for the given user ID' }); }
    const actualDoctorId = doctorResult.rows[0].id;
    let documentUrl = null;
    if (req.file) { documentUrl = path.join('uploads', 'medical-records', req.file.filename).replace(/\\/g, '/'); }
    const result = await pool.query(
      `INSERT INTO medical_records (
        patient_id, doctor_id, appointment_id, visit_date, chief_complaint, diagnosis, treatment_prescription, lab_requests, notes, document_url
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) 
      RETURNING record_id, patient_id, doctor_id, appointment_id, visit_date, chief_complaint, diagnosis, treatment_prescription, lab_requests, notes, document_url, created_at, updated_at`,
      [ patientId, actualDoctorId, appointment_id || null, visit_date || new Date(), chief_complaint || '', diagnosis || '', treatment_prescription || '', lab_requests || '', notes || '', documentUrl ]
    );
    res.status(201).json(result.rows[0]);
  } catch (error: any) {
    console.error('Error in addPatientMedicalRecord:', error);
    res.status(500).json({ message: 'Failed to add medical record', error: error.message });
  }
};

export const updatePatientMedicalRecord = async (req: Request, res: Response) => {
  try {
    const { patientId, recordId } = req.params;
    const { chief_complaint, diagnosis, treatment_prescription, lab_requests, notes } = req.body;
    if (!patientId || !recordId) { return res.status(400).json({ message: 'patientId and recordId are required' }); }
    let documentUrl = null;
    if (req.file) { documentUrl = path.join('uploads', 'medical-records', req.file.filename).replace(/\\/g, '/'); }
    const updateFields = [] as string[]; const updateValues = [] as any[]; let paramCount = 1;
    if (chief_complaint !== undefined) { updateFields.push(`chief_complaint = $${paramCount++}`); updateValues.push(chief_complaint); }
    if (diagnosis !== undefined) { updateFields.push(`diagnosis = $${paramCount++}`); updateValues.push(diagnosis); }
    if (treatment_prescription !== undefined) { updateFields.push(`treatment_prescription = $${paramCount++}`); updateValues.push(treatment_prescription); }
    if (lab_requests !== undefined) { updateFields.push(`lab_requests = $${paramCount++}`); updateValues.push(lab_requests); }
    if (notes !== undefined) { updateFields.push(`notes = $${paramCount++}`); updateValues.push(notes); }
    if (documentUrl !== null) { updateFields.push(`document_url = $${paramCount++}`); updateValues.push(documentUrl); }
    if (updateFields.length === 0) { return res.status(400).json({ message: 'No fields to update' }); }
    updateFields.push(`updated_at = NOW()`);
    updateValues.push(patientId, recordId);
    const result = await pool.query(
      `UPDATE medical_records 
       SET ${updateFields.join(', ')} 
       WHERE patient_id = $${paramCount++} AND record_id = $${paramCount++}
       RETURNING record_id, patient_id, doctor_id, appointment_id, visit_date, chief_complaint, diagnosis, treatment_prescription, lab_requests, notes, document_url, created_at, updated_at`,
      updateValues
    );
    if (result.rows.length === 0) { return res.status(404).json({ message: 'Medical record not found' }); }
    res.status(200).json(result.rows[0]);
  } catch (error: any) {
    console.error('Error in updatePatientMedicalRecord:', error);
    res.status(500).json({ message: 'Failed to update medical record', error: error.message });
  }
};


