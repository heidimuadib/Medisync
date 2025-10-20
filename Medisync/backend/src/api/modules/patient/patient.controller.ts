import { Request, Response } from 'express';
import { pool } from '../../../config/database';
import * as patientService from './patient.service';
import { getPatientByEmail } from './patient.service';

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
    
    // Removed verbose debug logging of query params
    
    // First, get the patient ID from the user ID
    const patientResult = await pool.query('SELECT id FROM patients WHERE user_id = $1', [patientUserId]);
    if (patientResult.rowCount === 0) {
      return res.status(404).json({ message: 'Patient profile not found' });
    }
    const patientId = patientResult.rows[0].id;
    
    // Removed verbose debug logging of patient id
    
    // Handle multiple statuses (comma-separated)
    let statusFilter: string | string[] = status as string;
    if (status && typeof status === 'string' && status.includes(',')) {
      statusFilter = status.split(',').map(s => s.trim());
    }
    
    const appointments = await patientService.getPatientAppointments(patientId, {
      status: statusFilter,
      dateFrom: dateFrom as string,
      dateTo: dateTo as string,
      doctorName: doctorName as string,
      searchQuery: search as string,
      showUpcoming: showUpcoming === 'true',
      showPast: showPast === 'true'
    });
    
    // Get ALL appointments for accurate statistics (without ANY filters)
    const allAppointments = await patientService.getPatientAppointments(patientId, {});
    
    // Calculate basic stats from ALL appointments
    const stats = {
      total: allAppointments.length,
      scheduled: allAppointments.filter((apt: any) => apt.status === 'SCHEDULED' || apt.status === 'PENDING').length,
      completed: allAppointments.filter((apt: any) => apt.status === 'COMPLETED').length,
      cancelled: allAppointments.filter((apt: any) => apt.status === 'CANCELLED').length,
      noShow: allAppointments.filter((apt: any) => apt.status === 'NO_SHOW').length,
      inProgress: allAppointments.filter((apt: any) => apt.status === 'IN_PROGRESS').length,
      pending: allAppointments.filter((apt: any) => apt.status === 'PENDING').length,
      approved: allAppointments.filter((apt: any) => apt.status === 'APPROVED').length,
      rejected: allAppointments.filter((apt: any) => apt.status === 'REJECTED').length,
      todayCount: allAppointments.filter((apt: any) => apt.appointment_date === new Date().toISOString().split('T')[0]).length,
      thisWeekCount: allAppointments.filter((apt: any) => {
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
    
    // Emit real-time appointment creation event
    try {
      const io = (global as any).io;
      // Removed verbose socket instance logging
      if (io) {
        // Get appointment details with patient and doctor info for the event
        const { pool } = await import('../../../config/database');
        const appointmentDetails = await pool.query(`
          SELECT 
            a.id,
            a.appointment_date,
            a.status,
            a.reason_for_visit,
            a.created_at,
            p.first_name as patient_first_name,
            p.last_name as patient_last_name,
            p.user_id as patient_user_id,
            d.first_name as doctor_first_name,
            d.last_name as doctor_last_name,
            d.user_id as doctor_user_id,
            d.specialization as doctor_specialization
          FROM appointments a
          JOIN patients p ON a.patient_id = p.id
          JOIN doctors d ON a.doctor_id = d.id
          WHERE a.id = $1
        `, [result.id]);
        
        if (appointmentDetails.rows.length > 0) {
          const appointment = appointmentDetails.rows[0];
          
          // Debug log before emitting (pending_approval)
          // Emit to all connected clients for real-time updates
          io.to('staff:all').emit('appointment:pending_approval', {
            appointment: appointment,
            message: `New appointment pending approval: ${appointment.patient_first_name} ${appointment.patient_last_name} with Dr. ${appointment.doctor_first_name} ${appointment.doctor_last_name}`,
            timestamp: new Date().toISOString()
          });

          // Debug log before emitting (created)
          io.emit('appointment:created', {
            appointment: {
              id: appointment.id,
              appointmentDate: appointment.appointment_date,
              status: appointment.status,
              reasonForVisit: appointment.reason_for_visit,
              createdAt: appointment.created_at,
              patient: {
                firstName: appointment.patient_first_name,
                lastName: appointment.patient_last_name,
                userId: appointment.patient_user_id
              },
              doctor: {
                firstName: appointment.doctor_first_name,
                lastName: appointment.doctor_last_name,
                userId: appointment.doctor_user_id,
                specialization: appointment.doctor_specialization
              }
            },
            message: `New appointment booked for ${appointment.patient_first_name} ${appointment.patient_last_name}`,
            timestamp: new Date().toISOString()
          });
          
          // Emit to specific doctor's room for their dashboard
          io.to(`doctor:${appointment.doctor_user_id}`).emit('appointment:new_booking', {
            appointment: appointment,
            message: `New appointment request from ${appointment.patient_first_name} ${appointment.patient_last_name}`
          });
          
          // Emit to staff room for approval workflow
          // Emitting appointment:pending_approval to staff:all room
          io.to('staff:all').emit('appointment:pending_approval', {
            appointment: appointment,
            message: `New appointment pending approval: ${appointment.patient_first_name} ${appointment.patient_last_name} with Dr. ${appointment.doctor_first_name} ${appointment.doctor_last_name}`
          });
        }
      }
    } catch (socketError) {
      console.error('Socket emission failed for appointment creation:', socketError);
      // Don't fail the appointment booking if socket emission fails
    }
    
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
    const { reason } = req.body || {};
    
    await patientService.cancelPatientAppointment(patientUserId, id, reason);
    
    // Get appointment details with patient and doctor info for socket notifications
    const { pool } = await import('../../../config/database');
    const appointmentDetails = await pool.query(`
      SELECT 
        a.id,
        a.appointment_date,
        a.status,
        a.reason_for_visit,
        a.created_at,
        a.updated_at,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.user_id as patient_user_id,
        d.first_name as doctor_first_name,
        d.last_name as doctor_last_name,
        d.user_id as doctor_user_id,
        d.specialization as doctor_specialization
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN doctors d ON a.doctor_id = d.id
      WHERE a.id = $1
    `, [id]);
    
    // Emit socket events for real-time updates
    try {
      const io = (global as any).io;
      if (io && appointmentDetails.rows.length > 0) {
        const appointment = appointmentDetails.rows[0];
        
        // Notify patient
        if (appointment.patient_user_id) {
          io.to(`appointment:patient:${appointment.patient_user_id}`).emit('appointment:updated', { appointment });
        }
        // Notify doctor
        if (appointment.doctor_user_id) {
          io.to(`appointment:doctor:${appointment.doctor_user_id}`).emit('appointment:updated', { appointment });
        }
        // Notify staff
        io.to('staff:all').emit('appointment:updated', { appointment });
        // Global broadcast
        io.emit('appointment:updated', { appointment });
      }
    } catch (socketError) {
      console.error('Socket emission failed:', socketError);
    }
    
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

export const checkPatientEmail = async (req: Request, res: Response) => {
  const { email } = req.query;
  if (!email) return res.status(400).json({ error: 'Email is required' });
  try {
    const patient = await getPatientByEmail(email as string);
    if (patient) {
      // Remap keys to camelCase for frontend
      const camelPatient = {
        ...patient,
        firstName: patient.first_name || patient.firstName || '',
        lastName: patient.last_name || patient.lastName || '',
        phone: patient.phone_number || patient.phone || '',
        address: patient.address || '',
      };
      return res.json({ exists: true, patient: camelPatient });
    }
    return res.json({ exists: false });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
};