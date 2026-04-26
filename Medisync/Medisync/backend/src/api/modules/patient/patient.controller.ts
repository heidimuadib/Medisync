import { Request, Response } from 'express';
import { pool } from '../../../config/database.js';
import * as patientService from './patient.service.js';
import { getPatientByEmail, checkAndExpireAppointments } from './patient.service.js';
import { CreatePatientData, UpdatePatientData, RelationshipType } from '../users/user.interface.js';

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
      patientId, // Added patientId filter for staff
      page = 1,
      limit = 20
    } = req.query;
    
    // Get ALL patient IDs for this user (including dependents)
    const userRole = (req as any).user.role;
    let patientIds = [];

    // If STAFF/ADMIN specifies a patientId, use it (allows staff to check for conflicts)
    if (patientId && (userRole === 'STAFF' || userRole === 'ADMIN' || userRole === 'SUPERADMIN')) {
      patientIds = [patientId];
    } else {
      const patientResult = await pool.query('SELECT id FROM patients WHERE user_id = $1', [patientUserId]);
      if (patientResult.rowCount === 0) {
        return res.status(404).json({ message: 'Patient profile not found' });
      }
      patientIds = patientResult.rows.map(row => row.id);
    }
    
    // Removed verbose debug logging of patient id
    
    // Handle multiple statuses (comma-separated)
    let statusFilter: string | string[] = status as string;
    if (status && typeof status === 'string' && status.includes(',')) {
      statusFilter = status.split(',').map(s => s.trim());
    }
    
    // Auto-expire/update statuses before fetching
    await checkAndExpireAppointments();
    
    const appointments = await patientService.getPatientAppointments(patientIds, {
      status: statusFilter,
      dateFrom: dateFrom as string,
      dateTo: dateTo as string,
      doctorName: doctorName as string,
      searchQuery: search as string,
      showUpcoming: showUpcoming === 'true',
      showPast: showPast === 'true'
    });
    
    // Get ALL user appointments for general counters (today/week)
    const allAppointments = await patientService.getPatientAppointments(patientIds, {});
    
    // Determine if we are filtering by date for stats
    const hasDateFilter = dateFrom || dateTo;
    
    // Get stats specifically for the filtered date range if provided, otherwise for all time
    const statsAppointments = hasDateFilter 
      ? await patientService.getPatientAppointments(patientIds, { dateFrom: dateFrom as string, dateTo: dateTo as string })
      : allAppointments;
    
    // Calculate basic stats from the scoped appointments
    const stats = {
      total: statsAppointments.length,
      scheduled: statsAppointments.filter((apt: any) => apt.status === 'SCHEDULED' || apt.status === 'APPROVED').length,
      completed: statsAppointments.filter((apt: any) => apt.status === 'COMPLETED').length,
      cancelled: statsAppointments.filter((apt: any) => apt.status === 'CANCELLED' || apt.status === 'REJECTED').length,
      noShow: statsAppointments.filter((apt: any) => apt.status === 'NO_SHOW').length,
      inProgress: statsAppointments.filter((apt: any) => apt.status === 'IN_PROGRESS').length,
      pending: statsAppointments.filter((apt: any) => apt.status === 'PENDING').length,
      approved: statsAppointments.filter((apt: any) => apt.status === 'APPROVED').length,
      rejected: statsAppointments.filter((apt: any) => apt.status === 'REJECTED').length,
      rescheduled: statsAppointments.filter((apt: any) => apt.status === 'RESCHEDULED').length,
      // Today tab should only count active appointments (same logic as client Today filter)
      todayCount: allAppointments.filter((apt: any) => {
        const today = new Date().toISOString().split('T')[0];
        const isToday = apt.appointment_date === today;
        const activeStatuses = ['PENDING', 'APPROVED', 'IN_PROGRESS', 'SCHEDULED'];
        return isToday && activeStatuses.includes(apt.status);
      }).length,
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
    
    // If patientId is provided, use it; otherwise use the authenticated user's primary patient
    let targetPatientId;
    if (appointmentData.patientId) {
      // Verify that the user owns this patient
      const { pool } = await import('../../../config/database.js');
      const patientCheck = await pool.query(
        'SELECT id FROM patients WHERE id = $1 AND user_id = $2',
        [appointmentData.patientId, patientUserId]
      );
      if (patientCheck.rowCount === 0) {
        return res.status(403).json({ message: 'Access denied to this patient' });
      }
      targetPatientId = appointmentData.patientId;
    } else {
      // Get the user's primary patient (SELF relationship)
      const { pool } = await import('../../../config/database.js');
      const primaryPatient = await pool.query(
        'SELECT id FROM patients WHERE user_id = $1 AND relationship_to_user = $2',
        [patientUserId, 'SELF']
      );
      if (primaryPatient.rowCount === 0) {
        return res.status(404).json({ message: 'Primary patient profile not found' });
      }
      targetPatientId = primaryPatient.rows[0].id;
    }
    
    const result = await patientService.bookPatientAppointment(
      targetPatientId,
      appointmentData.doctorUserId,
      appointmentData.appointmentDate,
      appointmentData.reasonForVisit
    );
    
    // Auto-join logic (idempotent)
    const { autoJoinQueueIfToday } = await import('../queue/queue.service.js');
    await autoJoinQueueIfToday(result.id);
    
    // 🔥 NEW: Fetch FULL appointment details for response and sockets
    const { pool } = await import('../../../config/database.js');
    const fullDetails = await pool.query(`
      SELECT 
        a.id,
        a.appointment_date,
        a.status,
        a.reason_for_visit,
        a.created_at,
        p.id as patient_id,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.user_id as patient_user_id,
        p.email as patient_email_direct,
        p.phone_number as patient_phone,
        p.date_of_birth as patient_date_of_birth,
        p.gender as patient_gender,
        p.address as patient_address,
        p.relationship_to_user as patient_relationship_to_user,
        pu.email as patient_email,
        d.id as doctor_id,
        d.first_name as doctor_first_name,
        d.last_name as doctor_last_name,
        d.user_id as doctor_user_id,
        d.specialization as doctor_specialization
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      LEFT JOIN users pu ON p.user_id = pu.id
      JOIN doctors d ON a.doctor_id = d.id
      WHERE a.id = $1
    `, [result.id]);

    const appointment = fullDetails.rows[0];
    const richAppointment = {
      id: appointment.id,
      appointmentDate: appointment.appointment_date,
      status: appointment.status,
      reasonForVisit: appointment.reason_for_visit,
      createdAt: appointment.created_at,
      patient: {
        id: appointment.patient_id,
        firstName: appointment.patient_first_name,
        lastName: appointment.patient_last_name,
        userId: appointment.patient_user_id,
        email: appointment.patient_email || appointment.patient_email_direct,
        phoneNumber: appointment.patient_phone,
        dateOfBirth: appointment.patient_date_of_birth,
        gender: appointment.patient_gender,
        address: appointment.patient_address,
        relationshipToUser: appointment.patient_relationship_to_user
      },
      doctor: {
        id: appointment.doctor_id,
        firstName: appointment.doctor_first_name,
        lastName: appointment.doctor_last_name,
        userId: appointment.doctor_user_id,
        specialization: appointment.doctor_specialization
      }
    };

    // Emit real-time appointment creation event
    try {
      const io = (global as any).io;
      if (io && appointment) {
        // Emit to staff room for approval workflow
        io.to('staff:all').emit('appointment:pending_approval', {
          appointment: appointment, // Legacy flat format
          richAppointment: richAppointment, // Modern nested format
          message: `New appointment pending approval: ${appointment.patient_first_name} ${appointment.patient_last_name} with Dr. ${appointment.doctor_first_name} ${appointment.doctor_last_name}`,
          timestamp: new Date().toISOString()
        });

        // Legacy broadcast removed for privacy (already handled via staff:all/doctor rooms above)
        
        // Specific doctor notification
        io.to(`doctor:${appointment.doctor_user_id}`).emit('appointment:new_booking', {
          appointment: richAppointment,
          message: `New appointment request from ${appointment.patient_first_name} ${appointment.patient_last_name}`
        });
      }
    } catch (socketError) {
      console.error('Socket emission failed for appointment creation:', socketError);
    }
    
    res.status(201).json({ 
      message: 'Appointment booked successfully', 
      appointment: richAppointment 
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
    const { pool } = await import('../../../config/database.js');
    const fullDetails = await pool.query(`
      SELECT 
        a.id,
        a.appointment_date,
        a.status as status,
        a.reason_for_visit,
        a.created_at,
        a.updated_at,
        p.id as patient_id,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.user_id as patient_user_id,
        p.email as patient_email_direct,
        p.phone_number as patient_phone,
        p.date_of_birth as patient_date_of_birth,
        p.gender as patient_gender,
        p.address as patient_address,
        p.relationship_to_user as patient_relationship_to_user,
        pu.email as patient_email,
        d.id as doctor_id,
        d.first_name as doctor_first_name,
        d.last_name as doctor_last_name,
        d.user_id as doctor_user_id,
        d.specialization as doctor_specialization
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      LEFT JOIN users pu ON p.user_id = pu.id
      JOIN doctors d ON a.doctor_id = d.id
      WHERE a.id = $1
    `, [id]);
    
    // Emit socket events for real-time updates
    try {
      const io = (global as any).io;
      if (io && fullDetails.rowCount && fullDetails.rowCount > 0) {
        const appointment = fullDetails.rows[0];
        const richAppt = {
          ...appointment,
          patient: {
            id: appointment.patient_id,
            firstName: appointment.patient_first_name,
            lastName: appointment.patient_last_name,
            userId: appointment.patient_user_id,
            email: appointment.patient_email || appointment.patient_email_direct,
            phoneNumber: appointment.patient_phone,
            dateOfBirth: appointment.patient_date_of_birth,
            gender: appointment.patient_gender,
            address: appointment.patient_address,
            relationshipToUser: appointment.patient_relationship_to_user
          },
          doctor: {
            id: appointment.doctor_id,
            firstName: appointment.doctor_first_name,
            lastName: appointment.doctor_last_name,
            userId: appointment.doctor_user_id,
            specialization: appointment.doctor_specialization
          }
        };

        // Notify patient
        if (appointment.patient_user_id) {
          io.to(`appointment:patient:${appointment.patient_user_id}`).emit('appointment:updated', { appointment: richAppt });
        }
        // Notify doctor
        if (appointment.doctor_user_id) {
          io.to(`appointment:doctor:${appointment.doctor_user_id}`).emit('appointment:updated', { appointment: richAppt });
        }
        // Notify staff
        io.to('staff:all').emit('appointment:updated', { appointment: richAppt });
        // Legacy global broadcast removed for privacy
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

export const rescheduleAppointment = async (req: Request, res: Response) => {
  try {
    const patientUserId = (req as any).user.id;
    const { id } = req.params;
    const { newDate, appointmentDate } = req.body;
    const targetDate = newDate || appointmentDate;
    
    if (!targetDate) return res.status(400).json({ message: 'New date is required' });

    const result = await patientService.reschedulePatientAppointment(patientUserId, id, targetDate);
    
    // Notify staff via socket
    try {
      const io = (global as any).io;
      if (io) {
        io.to('staff:all').emit('appointment:updated', { 
          appointmentId: id, 
          status: 'PENDING',
          appointmentDate: result.appointment_date 
        });
      }
    } catch (e) {}

    res.status(200).json({ message: 'Appointment rescheduled successfully', appointment: result });
  } catch (error: any) {
    console.error('Error rescheduling appointment:', error);
    // Return the actual error message so the patient knows what's wrong (e.g. "Duplicate Date")
    res.status(400).json({ status: 'error', message: error.message || 'Failed to reschedule appointment' });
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
    
    // Check doctor availability via service which considers exceptions
    const requestedDate = date || new Date().toISOString().split('T')[0];
    const availability = await patientService.getDoctorAvailabilityForDate(doctorId, requestedDate);
    
    res.status(200).json({
      doctorId,
      date: requestedDate,
      ...availability,
      message: availability.isAvailable 
        ? 'Doctor is available for date-only appointments' 
        : `Doctor is unavailable: ${availability.reason || 'Closed'}`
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
  const { email: query } = req.query;
  if (!query) return res.status(400).json({ error: 'Search query is required' });
  
  const searchStr = String(query).trim();
  const isEmail = searchStr.includes('@');

  try {
    if (isEmail) {
      // EXISTING EMAIL LOGIC (保持一致)
      let patient = null;
      let userLinked = null;
      let partial = null;
      
      const userRes = await pool.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [searchStr]);
      
      if (userRes && userRes.rowCount && userRes.rowCount > 0) {
        const userId = userRes.rows[0].id;
        let mainRes = await pool.query(
          'SELECT * FROM patients WHERE user_id = $1 AND relationship_to_user = $2 LIMIT 1',
          [userId, 'SELF']
        );
        
        if (!mainRes || !mainRes.rowCount || mainRes.rowCount === 0) {
          mainRes = await pool.query(
            'SELECT * FROM patients WHERE user_id = $1 ORDER BY created_at ASC LIMIT 1',
            [userId]
          );
        }
        
        if (mainRes && mainRes.rowCount && mainRes.rowCount > 0) {
          userLinked = mainRes.rows[0];
          if (userLinked.relationship_to_user !== 'SELF') {
            const selfRes = await pool.query(
              'SELECT * FROM patients WHERE user_id = $1 AND relationship_to_user = $2 LIMIT 1',
              [userId, 'SELF']
            );
            if (selfRes && selfRes.rowCount && selfRes.rowCount > 0) {
              userLinked = selfRes.rows[0];
            }
          }
        }
      }
      
      const partialRes = await pool.query('SELECT * FROM patients WHERE user_id IS NULL AND LOWER(email::text) = LOWER($1) LIMIT 1', [searchStr]);
      if (partialRes && partialRes.rowCount && partialRes.rowCount > 0) {
        partial = partialRes.rows[0];
      }
      
      patient = userLinked || partial;
      
      if (patient) {
        let dependents = [];
        if (patient.user_id) {
          const depRes = await pool.query('SELECT * FROM patients WHERE user_id = $1 AND relationship_to_user != $2', [patient.user_id, 'SELF']);
          dependents = depRes.rows;
        } else {
          const depRes = await pool.query('SELECT * FROM patients WHERE user_id IS NULL AND id != $1 AND relationship_to_user != $2 AND (email = $3 OR email IS NULL)', [patient.id, 'SELF', searchStr]);
          dependents = depRes.rows;
        }
        
        const camelPatient = {
          ...patient,
          firstName: patient.first_name || patient.firstName || '',
          middleName: patient.middle_name || '',
          lastName: patient.last_name || patient.lastName || '',
          phone: patient.phone_number || patient.phone || '',
          address: patient.address || '',
        };
        
        let queueStatus = null;
        try {
          const { getPatientQueueStatus } = await import('../queue/queue.service.js');
          queueStatus = await getPatientQueueStatus(patient.user_id, searchStr, patient.id);
        } catch (err) {
          console.error('Error checking patient queue status in check-email:', err);
        }
        
        return res.json({ 
          exists: true, 
          isExactEmail: true,
          patient: camelPatient, 
          dependents,
          queueStatus: queueStatus || { joined: false }
        });
      }
      
      return res.json({ exists: false, isExactEmail: true });
    } else {
      // NEW NAME SEARCH LOGIC
      // Split query into words to allow searching "First Last"
      const parts = searchStr.split(/\s+/).filter(Boolean);
      let queryStr = '';
      let params = [];

      if (parts.length === 1) {
        queryStr = 'WHERE first_name ILIKE $1 OR last_name ILIKE $1';
        params = [`%${parts[0]}%`];
      } else if (parts.length >= 2) {
        // Search for combination of first and last name
        queryStr = 'WHERE (first_name ILIKE $1 AND last_name ILIKE $2) OR (first_name ILIKE $2 AND last_name ILIKE $1)';
        params = [`%${parts[0]}%`, `%${parts[1]}%`];
      } else {
        return res.json({ exists: false, isExactEmail: false, matches: [] });
      }

      const matchesRes = await pool.query(
        `SELECT id, user_id, first_name, middle_name, last_name, phone_number, date_of_birth, gender, address, relationship_to_user, email
         FROM patients 
         ${queryStr}
         ORDER BY last_name ASC, first_name ASC
         LIMIT 20`,
        params
      );

      const matches = matchesRes.rows.map(p => ({
        ...p,
        firstName: p.first_name,
        lastName: p.last_name,
        middleName: p.middle_name,
        phone: p.phone_number,
        dateOfBirth: p.date_of_birth,
      }));

      return res.json({ 
        exists: matches.length > 0,
        isExactEmail: false,
        matches: matches 
      });
    }
  } catch (e) {
    return res.status(500).json({ error: (e as any).message });
  }
};

// ========== DEPENDENT PATIENT MANAGEMENT ==========

/**
 * Get all patients managed by the authenticated user (including self and dependents)
 */
export const getMyPatients = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const query = `
      SELECT 
        id, user_id, first_name, middle_name, last_name, phone_number,
        date_of_birth, gender, address, relationship_to_user, profile_completed,
        created_at, updated_at
      FROM patients 
      WHERE user_id = $1 
      ORDER BY relationship_to_user = 'SELF' DESC, created_at ASC
    `;
    
    const result = await pool.query(query, [userId]);
    res.json({ patients: result.rows });
  } catch (error) {
    console.error('Error fetching patients:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Get a specific patient by ID
 */
export const getPatientById = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { patientId } = req.params;
    
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const query = `
      SELECT 
        id, user_id, first_name, middle_name, last_name, phone_number,
        date_of_birth, gender, address, relationship_to_user, profile_completed,
        created_at, updated_at
      FROM patients 
      WHERE id = $1 AND user_id = $2
    `;
    
    const result = await pool.query(query, [patientId, userId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Patient not found or access denied' });
    }

    res.json({ patient: result.rows[0] });
  } catch (error) {
    console.error('Error fetching patient:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Create a new dependent patient
 */
export const createDependentPatient = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const patientData: CreatePatientData = req.body;
    
    // Validate required fields
    if (!patientData.first_name || !patientData.last_name) {
      return res.status(400).json({ 
        message: 'First name and last name are required' 
      });
    }

    // Validate phone number length if provided
    if (patientData.phone_number && (patientData.phone_number.length !== 11 || !/^\d+$/.test(patientData.phone_number))) {
      return res.status(400).json({ 
        message: 'Phone number must be exactly 11 digits' 
      });
    }

    // Validate relationship
    if (!patientData.relationship_to_user) {
      return res.status(400).json({ 
        message: 'Relationship to user is required' 
      });
    }

    // Prevent creating another SELF patient if one already exists
    if (patientData.relationship_to_user === 'SELF') {
      const existingSelf = await pool.query(
        'SELECT id FROM patients WHERE user_id = $1 AND relationship_to_user = $2',
        [userId, 'SELF']
      );
      if (existingSelf.rowCount && existingSelf.rowCount > 0) {
        return res.status(400).json({ 
          message: 'You already have a primary patient profile' 
        });
      }
    }

    const query = `
      INSERT INTO patients (
        user_id, first_name, middle_name, last_name, phone_number,
        date_of_birth, gender, address, relationship_to_user, profile_completed
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING 
        id, user_id, first_name, middle_name, last_name, phone_number,
        date_of_birth, gender, address, relationship_to_user, profile_completed,
        created_at, updated_at
    `;
    
    const values = [
      userId,
      patientData.first_name,
      patientData.middle_name || null,
      patientData.last_name,
      patientData.phone_number || null,
      patientData.date_of_birth || null,
      patientData.gender || null,
      patientData.address || null,
      patientData.relationship_to_user,
      false // profile_completed starts as false
    ];
    
    const result = await pool.query(query, values);
    res.status(201).json({ patient: result.rows[0] });
  } catch (error) {
    console.error('Error creating patient:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Update an existing patient
 */
export const updatePatient = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { patientId } = req.params;
    const updateData: UpdatePatientData = req.body;

    // Validate phone number length if provided
    if (updateData.phone_number && (updateData.phone_number.length !== 11 || !/^\d+$/.test(updateData.phone_number))) {
      return res.status(400).json({ 
        message: 'Phone number must be exactly 11 digits' 
      });
    }
    
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const fields = [];
    const values = [];
    let paramCount = 1;

    // Build dynamic query based on provided fields
    Object.entries(updateData).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    });

    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    // Add updated_at
    fields.push(`updated_at = NOW()`);
    
    // Add WHERE clause with patient ID and user ID (for security)
    values.push(patientId, userId);
    
    const query = `
      UPDATE patients 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount} AND user_id = $${paramCount + 1}
      RETURNING 
        id, user_id, first_name, middle_name, last_name, phone_number,
        date_of_birth, gender, address, relationship_to_user, profile_completed,
        created_at, updated_at
    `;
    
    const result = await pool.query(query, values);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ 
        message: 'Patient not found or access denied' 
      });
    }

    const updatedPatient = result.rows[0];

    // 🔥 REAL-TIME: Emit patient updated event
    const { socketService } = await import('../../../services/socket.service.js');
    socketService.emitToRoom(`patient:${userId}`, 'patient:updated', {
      patient: updatedPatient,
      userId: userId,
      ts: Date.now()
    });

    res.json({ patient: updatedPatient });
  } catch (error) {
    console.error('Error updating patient:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Delete a patient (only dependents, not SELF)
 */
export const deletePatient = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { patientId } = req.params;
    
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const query = `
      DELETE FROM patients 
      WHERE id = $1 AND user_id = $2 AND relationship_to_user != 'SELF'
      RETURNING id
    `;
    
    const result = await pool.query(query, [patientId, userId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ 
        message: 'Patient not found, access denied, or cannot delete primary patient' 
      });
    }

    res.json({ message: 'Patient deleted successfully' });
  } catch (error) {
    console.error('Error deleting patient:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Check if a patient's profile is complete
 */
export const checkPatientProfileCompletion = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { patientId } = req.params;
    
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    // Verify user owns this patient
    const query = `
      SELECT profile_completed, first_name, last_name, relationship_to_user
      FROM patients 
      WHERE id = $1 AND user_id = $2
    `;
    
    const result = await pool.query(query, [patientId, userId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    const patient = result.rows[0];
    res.json({ 
      patientId, 
      profile_completed: patient.profile_completed,
      patient: patient
    });
  } catch (error) {
    console.error('Error checking profile completion:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Get the primary patient (SELF relationship) for a user
 */
export const getPrimaryPatient = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const query = `
      SELECT 
        id, user_id, first_name, middle_name, last_name, phone_number,
        date_of_birth, gender, address, relationship_to_user, profile_completed,
        created_at, updated_at
      FROM patients 
      WHERE user_id = $1 AND relationship_to_user = 'SELF'
      LIMIT 1
    `;
    
    const result = await pool.query(query, [userId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Primary patient not found' });
    }

    res.json({ patient: result.rows[0] });
  } catch (error) {
    console.error('Error fetching primary patient:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Get latest patient vitals for a patient (patient-facing endpoint)
 */
export const getLatestPatientVitalsForPatient = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { patientId } = req.params as { patientId: string };
    if (!patientId) {
      return res.status(400).json({ message: 'patientId is required' });
    }

    // Verify that the patient belongs to the authenticated user
    const patientCheck = await pool.query(
      `SELECT id, user_id FROM patients WHERE id = $1 AND user_id = $2`,
      [patientId, userId]
    );

    if (patientCheck.rowCount === 0) {
      return res.status(403).json({ message: 'Access denied. Patient not found or does not belong to you.' });
    }

    // Get latest vitals for this patient
    const result = await pool.query(
      `SELECT * FROM latest_patient_vitals WHERE patient_id = $1 LIMIT 1`,
      [patientId]
    );

    if (result.rowCount && result.rowCount > 0) {
      return res.json({ vitals: result.rows[0] });
    }

    // Return null if no vitals found
    return res.json({ vitals: null });
  } catch (error: any) {
    console.error('Error fetching latest vitals:', error);
    return res.status(500).json({ message: 'Failed to fetch latest vitals', error: error.message });
  }
};

/**
 * Get medical records for the authenticated patient
 */
export const getMyMedicalRecords = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    // Support optional patientId query param for viewing dependent records
    const requestedPatientId = req.query.patientId as string | undefined;

    let patientId: string;

    if (requestedPatientId) {
      // Verify the requested patient belongs to this user (ownership check)
      const ownershipCheck = await pool.query(
        'SELECT id FROM patients WHERE id = $1 AND user_id = $2',
        [requestedPatientId, userId]
      );
      if (ownershipCheck.rowCount === 0) {
        return res.status(403).json({ message: 'Access denied. This patient does not belong to you.' });
      }
      patientId = requestedPatientId;
    } else {
      // Default: get primary (SELF) patient
      const patientResult = await pool.query(
        'SELECT id FROM patients WHERE user_id = $1 AND relationship_to_user = $2',
        [userId, 'SELF']
      );

      if (patientResult.rowCount === 0) {
        return res.status(404).json({ message: 'Patient profile not found' });
      }
      patientId = patientResult.rows[0].id;
    }

    // Get pagination params
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;

    // Fetch medical records with doctor information
    const recordsQuery = `
      SELECT 
        mr.record_id,
        mr.patient_id,
        mr.doctor_id,
        mr.appointment_id,
        mr.visit_date,
        mr.chief_complaint,
        mr.diagnosis,
        mr.plan_medications as treatment_prescription,
        mr.plan_diagnostics as lab_requests,
        mr.plan_notes as notes,
        mr.document_url,
        mr.created_at,
        mr.updated_at,
        CONCAT(d.first_name, ' ', d.last_name) as doctor_name,
        d.specialization as doctor_specialization
      FROM medical_records mr
      LEFT JOIN doctors d ON mr.doctor_id = d.id
      WHERE mr.patient_id = $1
      ORDER BY mr.visit_date DESC, mr.created_at DESC
      LIMIT $2 OFFSET $3
    `;

    const countQuery = `
      SELECT COUNT(*) as total
      FROM medical_records
      WHERE patient_id = $1
    `;

    const [recordsResult, countResult] = await Promise.all([
      pool.query(recordsQuery, [patientId, limit, offset]),
      pool.query(countQuery, [patientId])
    ]);

    const total = parseInt(countResult.rows[0].total);
    const totalPages = Math.ceil(total / limit);

    res.json({
      records: recordsResult.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages
      }
    });
  } catch (error: any) {
    console.error('Error fetching patient medical records:', error);
    res.status(500).json({ message: 'Failed to fetch medical records', error: error.message });
  }
};