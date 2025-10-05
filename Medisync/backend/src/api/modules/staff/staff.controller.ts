import { Request, Response } from 'express';
import { pool } from '../../../config/database';
import { socketService } from '../../../services/socket.service';

export const getAllAppointments = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (user.role !== 'STAFF') { return res.status(403).json({ message: 'Access denied. Staff role required.' }); }
    // Optimized query with indexes and LIMIT for better performance
    const result = await pool.query(`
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
        pu.first_name as patient_first_name,
        pu.last_name as patient_last_name,
        pu.email as patient_email,
        pu.phone_number as patient_phone,
        pu.profile_picture_url as patient_profile_picture_url,
        d.id as doctor_id,
        du.first_name as doctor_first_name,
        du.last_name as doctor_last_name,
        du.profile_picture_url as doctor_profile_picture_url,
        s.name as doctor_specialization
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users pu ON p.user_id = pu.id
      JOIN doctors d ON a.doctor_id = d.id
      JOIN specializations s ON d.specialization_id = s.id
      JOIN users du ON d.user_id = du.id
      WHERE a.appointment_date >= CURRENT_DATE - INTERVAL '30 days'
      ORDER BY a.appointment_date DESC, a.appointment_time DESC
      LIMIT 100
    `);
    const appointments = result.rows.map(row => ({
      id: row.id,
      patient: { 
        id: row.patient_id, 
        firstName: row.patient_first_name, 
        lastName: row.patient_last_name, 
        email: row.patient_email, 
        phoneNumber: row.patient_phone,
        profilePictureUrl: row.patient_profile_picture_url,
        profile_picture_url: row.patient_profile_picture_url
      },
      doctor: { 
        id: row.doctor_id, 
        firstName: row.doctor_first_name, 
        lastName: row.doctor_last_name, 
        specialization: row.doctor_specialization,
        profilePictureUrl: row.doctor_profile_picture_url,
        profile_picture_url: row.doctor_profile_picture_url
      },
      appointmentDate: row.appointment_date,
      appointmentTime: row.appointment_time,
      status: row.status,
      reasonForVisit: row.reason_for_visit,
      notes: row.notes,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }));

    // Calculate stats
    const stats = {
      total: appointments.length,
      scheduled: appointments.filter(apt => apt.status === 'SCHEDULED').length,
      completed: appointments.filter(apt => apt.status === 'COMPLETED').length,
      cancelled: appointments.filter(apt => apt.status === 'CANCELLED').length,
      noShow: appointments.filter(apt => apt.status === 'NO_SHOW').length,
      inProgress: appointments.filter(apt => apt.status === 'IN_PROGRESS').length,
      pending: appointments.filter(apt => apt.status === 'PENDING').length,
      approved: appointments.filter(apt => apt.status === 'APPROVED').length,
      rejected: appointments.filter(apt => apt.status === 'REJECTED').length,
      todayCount: appointments.filter(apt => {
        const today = new Date().toISOString().split('T')[0];
        return apt.appointmentDate === today;
      }).length,
      thisWeekCount: appointments.filter(apt => {
        const appointmentDate = new Date(apt.appointmentDate);
        const now = new Date();
        const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
        const weekEnd = new Date(now.setDate(now.getDate() - now.getDay() + 6));
        return appointmentDate >= weekStart && appointmentDate <= weekEnd;
      }).length,
    };

    res.status(200).json({
      appointments,
      stats,
      pagination: {
        page: 1,
        limit: 100,
        total: appointments.length,
        totalPages: 1
      }
    });
  } catch (error: any) {
    console.error('Error fetching all appointments:', error);
    res.status(500).json({ message: 'Failed to fetch appointments', error: error.message });
  }
};

export const getAllQueueData = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (user.role !== 'STAFF') { return res.status(403).json({ message: 'Access denied. Staff role required.' }); }
    const scheduledResult = await pool.query(`
      SELECT 
        q.id,
        q.queue_number,
        q.status,
        q.queue_date,
        q.check_in_time,
        q.consultation_start_time,
        q.consultation_end_time,
        a.reason_for_visit,
        a.patient_id,
        a.id as appointment_id,
        pu.first_name as patient_first_name,
        pu.last_name as patient_last_name,
        d.id as doctor_id,
        du.first_name as doctor_first_name,
        du.last_name as doctor_last_name,
        'scheduled' as queue_type
      FROM queue q
      JOIN appointments a ON q.appointment_id = a.id
      JOIN patients p ON a.patient_id = p.id
      JOIN users pu ON p.user_id = pu.id
      JOIN doctors d ON q.doctor_id = d.id
      JOIN users du ON d.user_id = du.id
      WHERE q.queue_date = CURRENT_DATE
      ORDER BY q.queue_number ASC
    `);
    const walkInResult = await pool.query(`
      SELECT 
        wq.id,
        wq.queue_number,
        wq.status,
        wq.queue_date,
        wq.check_in_time,
        wq.consultation_start_time,
        wq.consultation_end_time,
        wq.reason_for_visit,
        wq.patient_id,
        NULL as appointment_id,
        pu.first_name as patient_first_name,
        pu.last_name as patient_last_name,
        d.id as doctor_id,
        du.first_name as doctor_first_name,
        du.last_name as doctor_last_name,
        'walk_in' as queue_type
      FROM walk_in_queue wq
      JOIN patients p ON wq.patient_id = p.id
      JOIN users pu ON p.user_id = pu.id
      JOIN doctors d ON wq.doctor_id = d.id
      JOIN users du ON d.user_id = du.id
      WHERE wq.queue_date = CURRENT_DATE
      ORDER BY wq.queue_number ASC
    `);
    const allQueueData = [
      ...scheduledResult.rows.map(row => ({
        id: row.id,
        patientName: `${row.patient_first_name} ${row.patient_last_name}`,
        patientId: row.patient_id,
        doctorName: `${row.doctor_first_name} ${row.doctor_last_name}`,
        doctorId: row.doctor_id,
        status: row.status,
        queueNumber: row.queue_number,
        queueDate: row.queue_date,
        checkInTime: row.check_in_time,
        consultationStartTime: row.consultation_start_time,
        consultationEndTime: row.consultation_end_time,
        reasonForVisit: row.reason_for_visit,
        queueType: row.queue_type,
      })),
      ...walkInResult.rows.map(row => ({
        id: row.id,
        patientName: `${row.patient_first_name} ${row.patient_last_name}`,
        patientId: row.patient_id,
        doctorName: `${row.doctor_first_name} ${row.doctor_last_name}`,
        doctorId: row.doctor_id,
        status: row.status,
        queueNumber: row.queue_number,
        queueDate: row.queue_date,
        checkInTime: row.check_in_time,
        consultationStartTime: row.consultation_start_time,
        consultationEndTime: row.consultation_end_time,
        reasonForVisit: row.reason_for_visit,
        queueType: row.queue_type,
      }))
    ];
    res.status(200).json(allQueueData);
  } catch (error: any) {
    console.error('Error fetching all queue data:', error);
    res.status(500).json({ message: 'Failed to fetch queue data', error: error.message });
  }
};

export const updateAppointmentStatus = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    const { id } = req.params;
    const { status, notes } = req.body;
    if (user.role !== 'STAFF') { return res.status(403).json({ message: 'Access denied. Staff role required.' }); }
    const result = await pool.query('UPDATE appointments SET status = $1, notes = COALESCE($2, notes), updated_at = NOW() WHERE id = $3 RETURNING *', [status, notes, id]);
    if (result.rowCount === 0) { return res.status(404).json({ message: 'Appointment not found' }); }
    const updated = result.rows[0];
    try {
      socketService.broadcastAppointmentUpdated({
        id: updated.id,
        status: updated.status,
        notes: updated.notes,
        doctorId: updated.doctor_id,
        patientUserId: updated.patient_user_id,
        updated_at: updated.updated_at,
      });
    } catch (e) {
      console.error('Socket broadcast failed for appointment updated:', e);
    }
    res.status(200).json({ message: 'Appointment updated successfully', appointment: updated });
  } catch (error: any) {
    console.error('Error updating appointment:', error);
    res.status(500).json({ message: 'Failed to update appointment', error: error.message });
  }
};

export const updateQueueStatus = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    const { id } = req.params;
    const { status } = req.body;
    if (user.role !== 'STAFF') { return res.status(403).json({ message: 'Access denied. Staff role required.' }); }
    let result = await pool.query('UPDATE queue SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *', [status, id]);
    if (result.rowCount === 0) { result = await pool.query('UPDATE walk_in_queue SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *', [status, id]); }
    if (result.rowCount === 0) { return res.status(404).json({ message: 'Queue item not found' }); }
    res.status(200).json({ message: 'Queue status updated successfully', queueItem: result.rows[0] });
  } catch (error: any) {
    console.error('Error updating queue status:', error);
    res.status(500).json({ message: 'Failed to update queue status', error: error.message });
  }
};


