import { Request, Response } from 'express';
import * as doctorService from '../services/doctor.service';

export const getDoctorAppointments = async (req: Request, res: Response) => {
  try {
    // Assuming req.user.id is set by the protect middleware
    const doctorId = (req as any).user.id;
    const appointments = await doctorService.getDoctorAppointments(doctorId);
    res.status(200).json(appointments);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch doctor appointments', error: error.message });
  }
};

export const getDoctorQueue = async (req: Request, res: Response) => {
  try {
    // Assuming req.user.id is set by the protect middleware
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
    const allowed = ['SCHEDULED','COMPLETED','CANCELLED','NO_SHOW','IN_PROGRESS'];
    if (!allowed.includes(status)) return res.status(400).json({ message: 'Invalid status' });

    const { pool } = await import('../../config/database');
    // Verify appointment belongs to this doctor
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
