import { Request, Response } from 'express';
import * as patientService from '../services/patient.service';
import { pool } from '../../config/database';

export const getPatientActivity = async (req: Request, res: Response) => {
  try {
    const patientId = (req as any).user.id;
    const activity = await patientService.getPatientActivity(patientId);
    res.status(200).json(activity);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch patient activity', error: error.message });
  }
};

export const getPatientHealthTips = async (req: Request, res: Response) => {
  try {
    const tips = await patientService.getPatientHealthTips();
    res.status(200).json(tips);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch health tips', error: error.message });
  }
};

export const getPatientAppointments = async (req: Request, res: Response) => {
  try {
    const patientId = (req as any).user.id;
    const appointments = await patientService.getPatientAppointments(patientId);
    res.status(200).json(appointments);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch patient appointments', error: error.message });
  }
};

export const bookAppointment = async (req: Request, res: Response) => {
  try {
    const patientUserId = (req as any).user.id;
    const { doctorUserId, doctorId, appointmentDate, appointmentTime, reasonForVisit } = req.body || {};
    if ((!doctorUserId && !doctorId) || !appointmentDate || !appointmentTime) {
      return res.status(400).json({ message: 'doctorUserId or doctorId, appointmentDate, and appointmentTime are required' });
    }
    const created = await patientService.bookPatientAppointment(
      patientUserId,
      doctorUserId,
      appointmentDate,
      appointmentTime,
      reasonForVisit,
      doctorId
    );
    res.status(201).json(created);
  } catch (error: any) {
    res.status(400).json({ message: error.message || 'Failed to book appointment' });
  }
};

export const cancelAppointment = async (req: Request, res: Response) => {
  try {
    const patientUserId = (req as any).user.id;
    const { id } = req.params;
    if (!id) return res.status(400).json({ message: 'Appointment id is required' });
    const result = await patientService.cancelPatientAppointment(patientUserId, id);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(400).json({ message: error.message || 'Failed to cancel appointment' });
  }
};

export const getDoctorTimeSlotsForDate = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params as { doctorId: string };
    const { date } = req.query as { date?: string };
    if (!doctorId || !date) return res.status(400).json({ message: 'doctorId and date are required' });

    // Determine weekday from date (0=Sunday ... 6=Saturday)
    const dayOfWeek = new Date(date).getDay();

    // Fetch schedule window for that weekday
    const schedRes = await pool.query(
      `SELECT start_time, end_time FROM schedules WHERE doctor_id = $1 AND day_of_week = $2 AND is_active = true`,
      [doctorId, dayOfWeek]
    );
    if (schedRes.rowCount === 0) return res.status(200).json({ slots: [] });

    const startTime: string = schedRes.rows[0].start_time;
    const endTime: string = schedRes.rows[0].end_time;

    // Get booked appointments for that date (exclude cancelled)
    const apptRes = await pool.query(
      `SELECT appointment_time FROM appointments 
       WHERE doctor_id = $1 AND appointment_date = $2::date AND status NOT IN ('CANCELLED')`,
      [doctorId, date]
    );
    const booked = new Set<string>(apptRes.rows.map((r: any) => r.appointment_time));

    // Generate 30-min slots from start to end
    const slots: string[] = [];
    const toMinutes = (t: string) => {
      const [h, m] = t.split(':').map(Number); return h * 60 + m;
    };
    const toTime = (mins: number) => {
      const h = Math.floor(mins / 60).toString().padStart(2, '0');
      const m = (mins % 60).toString().padStart(2, '0');
      return `${h}:${m}:00`;
    };

    for (let cur = toMinutes(startTime); cur + 30 <= toMinutes(endTime); cur += 30) {
      const t = toTime(cur);
      if (!booked.has(t)) slots.push(t);
    }

    return res.status(200).json({ slots });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get time slots', error: error.message });
  }
};
