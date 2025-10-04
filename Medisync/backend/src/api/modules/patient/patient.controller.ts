import { Request, Response } from 'express';
import * as patientService from '../patient/patient.service';
import { pool } from '../../../config/database';
import { socketService } from '../../../services/socket.service';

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
    
    // Calculate basic stats
    const stats = {
      total: appointments.length,
      scheduled: appointments.filter((apt: any) => apt.status === 'SCHEDULED' || apt.status === 'PENDING').length,
      completed: appointments.filter((apt: any) => apt.status === 'COMPLETED').length,
      cancelled: appointments.filter((apt: any) => apt.status === 'CANCELLED').length,
      noShow: appointments.filter((apt: any) => apt.status === 'NO_SHOW').length,
      inProgress: appointments.filter((apt: any) => apt.status === 'IN_PROGRESS').length,
      pending: appointments.filter((apt: any) => apt.status === 'PENDING').length,
      approved: appointments.filter((apt: any) => apt.status === 'APPROVED').length,
      rejected: appointments.filter((apt: any) => apt.status === 'REJECTED').length,
      todayCount: appointments.filter((apt: any) => apt.appointment_date === new Date().toISOString().split('T')[0]).length,
      thisWeekCount: appointments.filter((apt: any) => {
        const aptDate = new Date(apt.appointment_date);
        const today = new Date();
        const weekStart = new Date(today.setDate(today.getDate() - today.getDay()));
        const weekEnd = new Date(today.setDate(today.getDate() - today.getDay() + 6));
        return aptDate >= weekStart && aptDate <= weekEnd;
      }).length
    };
    
    res.status(200).json({
      appointments,
      stats
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch patient appointments', error: error.message });
  }
};

export const bookAppointment = async (req: Request, res: Response) => {
  try {
    const patientUserId = (req as any).user.id;
    const { doctorUserId, doctorId, appointmentDate, reasonForVisit } = req.body || {};
    
    console.log('Booking appointment request:', {
      patientUserId,
      doctorUserId,
      doctorId,
      appointmentDate,
      reasonForVisit,
      body: req.body
    });
    
    if ((!doctorUserId && !doctorId) || !appointmentDate) {
      console.log('Missing required fields:', { doctorUserId, doctorId, appointmentDate });
      return res.status(400).json({ message: 'doctorUserId or doctorId, and appointmentDate are required' });
    }
    const created = await patientService.bookPatientAppointment(
      patientUserId,
      doctorUserId,
      appointmentDate,
      reasonForVisit,
      doctorId
    );
    try {
      socketService.broadcastAppointmentCreated({
        id: created?.id,
        appointmentDate: created?.appointment_date || appointmentDate,
        status: 'PENDING',
        doctorId: doctorId || doctorUserId,
        patientUserId,
      });
    } catch (e) {
      console.error('Socket broadcast failed for appointment created:', e);
    }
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
    const availabilityRes = await pool.query(`SELECT is_doctor_available($1, $2::date) as is_available`, [doctorId, date]);
    if (availabilityRes.rowCount === 0 || !availabilityRes.rows[0].is_available) {
      return res.status(200).json({ slots: [] });
    }
    const slotsRes = await pool.query(`SELECT * FROM get_doctor_available_slots($1, $2::date)`, [doctorId, date]);
    if (slotsRes.rowCount === 0) { return res.status(200).json({ slots: [] }); }
    const availableSlot = slotsRes.rows[0];
    const startTime: string = availableSlot.start_time;
    const endTime: string = availableSlot.end_time;
    const apptRes = await pool.query(
      `SELECT appointment_time FROM appointments 
       WHERE doctor_id = $1 AND appointment_date = $2::date AND status NOT IN ('CANCELLED')`,
      [doctorId, date]
    );
    const booked = new Set<string>(apptRes.rows.map((r: any) => r.appointment_time));
    const slots: string[] = [];
    const toMinutes = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    const toTime = (mins: number) => { const h = Math.floor(mins / 60).toString().padStart(2, '0'); const m = (mins % 60).toString().padStart(2, '0'); return `${h}:${m}:00`; };
    for (let cur = toMinutes(startTime); cur + 30 <= toMinutes(endTime); cur += 30) {
      const t = toTime(cur);
      if (!booked.has(t)) slots.push(t);
    }
    return res.status(200).json({ slots });
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Failed to get time slots', error: error.message });
  }
};

export const getDoctorAvailability = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params as { doctorId: string };
    const { date, startDate, endDate } = req.query as { date?: string; startDate?: string; endDate?: string };
    
    if (!doctorId) {
      return res.status(400).json({ message: 'doctorId is required' });
    }

    // Handle single date request (for date-only bookings)
    if (date) {
      const availability = await patientService.getDoctorAvailabilityForDate(doctorId, date);
      res.status(200).json(availability);
    }
    // Handle date range request (for existing functionality)
    else if (startDate && endDate) {
      const availability = await patientService.getDoctorAvailabilityForDateRange(doctorId, startDate, endDate);
      res.status(200).json(availability);
    }
    else {
      return res.status(400).json({ message: 'Either date or both startDate and endDate are required' });
    }
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ message: 'Failed to get doctor availability', error: error.message });
  }
};

export const getDoctorExceptionDates = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params as { doctorId: string };
    const { month } = req.query as { month?: string };
    if (!doctorId || !month) { return res.status(400).json({ message: 'doctorId and month (YYYY-MM) are required' }); }
    const monthRegex = /^\d{4}-\d{2}$/;
    if (!monthRegex.test(month)) { return res.status(400).json({ message: 'month must be in YYYY-MM format' }); }
    const exceptionDates = await patientService.getDoctorExceptionDatesForMonth(doctorId, month);
    res.status(200).json(exceptionDates);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ message: 'Failed to get doctor exception dates', error: error.message });
  }
};


