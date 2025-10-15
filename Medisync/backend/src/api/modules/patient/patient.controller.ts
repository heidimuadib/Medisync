import { Request, Response } from 'express';
import { pool } from '../../../config/database';
import * as patientService from './patient.service';

export const getPatientActivity = async (req: Request, res: Response) => {
  try {
    const patientId = (req as any).user.id;
    const activity = await patientService.getPatientActivity(patientId);
    res.status(200).json(activity);
  } catch (error: any) {
    console.error('Error fetching patient activity:', error);
    res.status(500).json({ message: 'Failed to fetch patient activity', error: error.message });
  }
};

export const getPatientHealthTips = async (req: Request, res: Response) => {
  try {
    const healthTips = await patientService.getPatientHealthTips();
    res.status(200).json(healthTips);
  } catch (error: any) {
    console.error('Error fetching health tips:', error);
    res.status(500).json({ message: 'Failed to fetch health tips', error: error.message });
  }
};

export const getPatientAppointments = async (req: Request, res: Response) => {
  try {
    const patientUserId = (req as any).user.id;
    
    // Extract query parameters for filtering
    const { 
      status, 
      dateFrom, 
      dateTo, 
      doctorName, 
      search, 
      showUpcoming, 
      showPast,
      page = 1,
      limit = 20
    } = req.query;
    
    console.log('🔍 Controller: Received query params:', { status, dateFrom, dateTo, doctorName, search, showUpcoming, showPast });
    
    // First, get the patient ID from the user ID
    const patientResult = await pool.query('SELECT id FROM patients WHERE user_id = $1', [patientUserId]);
    if (patientResult.rowCount === 0) {
      return res.status(404).json({ message: 'Patient profile not found' });
    }
    const patientId = patientResult.rows[0].id;
    
    console.log('🔍 Controller: Patient ID:', patientId);
    
    const appointments = await patientService.getPatientAppointments(patientId, {
      status: status as string,
      dateFrom: dateFrom as string,
      dateTo: dateTo as string,
      doctorName: doctorName as string,
      searchQuery: search as string,
      showUpcoming: showUpcoming === 'true',
      showPast: showPast === 'true'
    });
    
    console.log('🔍 Controller: Service returned', appointments.length, 'appointments');
    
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
    
    res.status(200).json({ appointments, stats });
  } catch (error: any) {
    console.error('Error fetching patient appointments:', error);
    res.status(500).json({ message: 'Failed to fetch patient appointments', error: error.message });
  }
};

export const bookAppointment = async (req: Request, res: Response) => {
  try {
    const patientUserId = (req as any).user.id;
    const appointmentData = req.body;
    
    const result = await patientService.bookPatientAppointment(
      patientUserId,
      appointmentData.doctorUserId,
      appointmentData.appointmentDate,
      appointmentData.reasonForVisit
    );
    
    res.status(201).json({ 
      message: 'Appointment booked successfully', 
      appointment: result 
    });
  } catch (error: any) {
    console.error('Error booking appointment:', error);
    
    // Handle duplicate appointment error specifically
    if (error.message.includes('already have an appointment')) {
      return res.status(400).json({ 
        message: error.message,
        code: 'DUPLICATE_APPOINTMENT'
      });
    }
    
    res.status(500).json({ message: 'Failed to book appointment', error: error.message });
  }
};

export const cancelAppointment = async (req: Request, res: Response) => {
  try {
    const patientUserId = (req as any).user.id;
    const { id } = req.params;
    
    await patientService.cancelPatientAppointment(patientUserId, id);
    
    res.status(200).json({ message: 'Appointment cancelled successfully' });
  } catch (error: any) {
    console.error('Error cancelling appointment:', error);
    res.status(500).json({ message: 'Failed to cancel appointment', error: error.message });
  }
};

export const getDoctorTimeSlotsForDate = async (req: Request, res: Response) => {
  try {
    const { doctorId, date } = req.query as { doctorId: string; date: string };
    if (!doctorId || !date) { 
      return res.status(400).json({ message: 'Doctor ID and date are required' }); 
    }
    
    // Since we don't have doctor_availability table and we're doing date-only appointments,
    // return empty slots array (no time slots needed for date-only bookings)
    return res.status(200).json({ 
      slots: [],
      message: 'Date-only appointments - no time slots required'
    });
  } catch (error: any) {
    console.error('Error getting time slots:', error);
    return res.status(500).json({ message: 'Failed to get time slots', error: error.message });
  }
};

export const getDoctorAvailability = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params as { doctorId: string };
    const { date } = req.query as { date?: string };
    
    if (!doctorId) {
      return res.status(400).json({ message: 'Doctor ID is required' });
    }
    
    // Since we don't have doctor_availability table and we're doing date-only appointments,
    // return that the doctor is available for the requested date
    const requestedDate = date || new Date().toISOString().split('T')[0];
    
    res.status(200).json({
      doctorId,
      date: requestedDate,
      isAvailable: true,
      message: 'Doctor is available for date-only appointments'
    });
  } catch (error: any) {
    console.error('Error fetching doctor availability:', error);
    res.status(500).json({ message: 'Failed to fetch doctor availability', error: error.message });
  }
};

export const getDoctorExceptionDates = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params as { doctorId: string };
    const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
    
    if (!doctorId) {
      return res.status(400).json({ message: 'Doctor ID is required' });
    }
    
    let query = `
      SELECT 
        date,
        is_available,
        reason
      FROM doctor_exceptions
      WHERE doctor_id = $1
    `;
    
    const params = [doctorId];
    
    if (startDate && endDate) {
      query += ` AND date BETWEEN $2::date AND $3::date`;
      params.push(startDate, endDate);
    }
    
    query += ` ORDER BY date`;
    
    const result = await pool.query(query, params);
    
    res.status(200).json({
      doctorId,
      exceptions: result.rows
    });
  } catch (error: any) {
    console.error('Error fetching doctor exception dates:', error);
    res.status(500).json({ message: 'Failed to fetch doctor exception dates', error: error.message });
  }
};