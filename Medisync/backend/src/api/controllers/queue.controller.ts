import { Request, Response } from 'express';
import * as queueService from '../services/queue.service';
import * as doctorService from '../services/doctor.service';
import * as queueModel from '../models/queue.model';
import { io } from '../../server';
import { pool } from '../../config/database';
import { getUserPushToken } from './notifications.controller';

export const getDoctorQueue = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    // Use doctor service which properly handles user ID to doctor ID mapping
    const queue = await doctorService.getDoctorQueue(doctorId);
    res.status(200).json(queue);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch queue', error: error.message });
  }
};

export const getWalkInQueue = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    // Get the doctor's actual ID from the user ID
    const doctorResult = await pool.query(
      'SELECT id FROM doctors WHERE user_id = $1',
      [doctorId]
    );
    
    if (doctorResult.rowCount === 0) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    
    const actualDoctorId = doctorResult.rows[0].id;
    const queue = await queueService.getWalkInQueue(actualDoctorId);
    res.status(200).json(queue);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch walk-in queue', error: error.message });
  }
};

export const getScheduledQueue = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    // Get the doctor's actual ID from the user ID
    const doctorResult = await pool.query(
      'SELECT id FROM doctors WHERE user_id = $1',
      [doctorId]
    );
    
    if (doctorResult.rowCount === 0) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    
    const actualDoctorId = doctorResult.rows[0].id;
    const queue = await queueService.getScheduledQueue(actualDoctorId);
    res.status(200).json(queue);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch scheduled queue', error: error.message });
  }
};

export const getPatientWalkInHistory = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    // Get patient's walk-in history
    const result = await pool.query(
      `SELECT 
        wq.id,
        wq.queue_number,
        wq.reason_for_visit,
        wq.status,
        wq.check_in_time,
        wq.consultation_start_time,
        wq.consultation_end_time,
        wq.queue_date,
        u.first_name as doctor_first_name,
        u.last_name as doctor_last_name,
        s.name as specialization
       FROM walk_in_queue wq
       JOIN doctors d ON wq.doctor_id = d.id
       JOIN users u ON d.user_id = u.id
       JOIN specializations s ON d.specialization_id = s.id
       JOIN patients p ON wq.patient_id = p.id
       WHERE p.user_id = $1
       ORDER BY wq.queue_date DESC, wq.check_in_time DESC
       LIMIT 50`,
      [userId]
    );

    res.status(200).json(result.rows);
  } catch (error: any) {
    console.error('Error fetching walk-in history:', error);
    res.status(500).json({ message: 'Failed to fetch walk-in history', error: error.message });
  }
};

export const markCurrentPatientAsFinished = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const updatedQueue = await queueService.markCurrentPatientAsFinished(doctorId);

    console.log('=== MARK AS FINISHED DEBUG ===');
    console.log('Updated queue:', updatedQueue);

    // Find the patient who was just marked as finished
    const finishedPatient = updatedQueue.find(p => p.status === 'FINISHED' && p.queue_type === 'walk_in');
    
    if (finishedPatient && finishedPatient.patient_id) {
      // Get the user ID for this patient
      const patientResult = await pool.query(
        'SELECT user_id FROM patients WHERE id = $1',
        [finishedPatient.patient_id]
      );
      
      if (patientResult.rows.length > 0) {
        const patientUserId = patientResult.rows[0].user_id;
        
        // Get user's push token
        const pushToken = await getUserPushToken(patientUserId);
        
        // Insert notification into DB with push token
        await pool.query(
          `INSERT INTO notifications (user_id, notification_type, title, message, is_read, related_entity_id, push_token)
           VALUES ($1, 'QUEUE_UPDATE', $2, $3, false, NULL, $4)`,
          [patientUserId, 'Consultation Completed!', 'Your consultation has been completed. Thank you for visiting!', pushToken]
        );
        
        // Emit to patient's notification room
        io.to(`notifications:${patientUserId}`).emit('notification:new', {
          id: `finished-${Date.now()}`,
          user_id: patientUserId,
          notification_type: 'QUEUE_UPDATE',
          title: 'Consultation Completed!',
          message: 'Your consultation has been completed. Thank you for visiting!',
          is_read: false,
          created_at: new Date().toISOString()
        });
        
        // Emit queue update to patient
        io.to(`queue:patient:${patientUserId}`).emit('queue:patient_finished', {
          message: 'Your consultation has been completed!',
          queueStatus: null, // Patient is no longer in queue
          notification: {
            type: 'FINISHED',
            title: 'Consultation Completed!',
            body: 'Your consultation has been completed. Thank you for visiting!',
            timestamp: new Date().toISOString()
          }
        });
      }
    }

    // Emit the event to all clients in the doctor's room
    io.to(`queue:doctor:${doctorId}`).emit('queue:updated', updatedQueue);
    
    // Emit queue stats update
    const stats = await queueService.getQueueStats(doctorId);
    io.to(`queue:doctor:${doctorId}`).emit('queue:stats_updated', stats);
    
    // BROADCAST TO ALL CONNECTED CLIENTS (this ensures all patients see the updates)
    const nowServingPatient = updatedQueue.find(p => p.status === 'IN_CONSULTATION');
    const nowServing = nowServingPatient ? `MS-${nowServingPatient.queue_number}` : null;
    
    io.emit('queue:global_update', {
      doctorId: doctorId,
      message: 'Queue status updated',
      nowServing: nowServing,
      queueLength: updatedQueue.filter(p => p.status === 'WAITING').length,
      timestamp: new Date().toISOString()
    });
    
    // Notify all patients in the queue about the status change
    for (const patient of updatedQueue) {
      if (patient.patient_id) {
        // Get the user ID for this patient
        const patientResult = await pool.query(
          'SELECT user_id FROM patients WHERE id = $1',
          [patient.patient_id]
        );
        
        if (patientResult.rows.length > 0) {
          const patientUserId = patientResult.rows[0].user_id;
          
          // Find the current patient being served
          const nowServingPatient = updatedQueue.find(p => p.status === 'IN_CONSULTATION');
          const nowServing = nowServingPatient ? `MS-${nowServingPatient.queue_number}` : null;
          const peopleAhead = updatedQueue.filter(p => p.status === 'WAITING' && p.queue_number < patient.queue_number).length;
          
          console.log(`Updating patient ${patientUserId} after patient finished - nowServing: ${nowServing}, peopleAhead: ${peopleAhead}`);
          
          io.to(`queue:patient:${patientUserId}`).emit('queue:patient_updated', {
            message: 'Queue status updated',
            queueStatus: patient,
            nowServing: nowServing,
            peopleAhead: peopleAhead
          });
        }
      }
    }

    res.status(200).json({ 
      message: 'Patient marked as finished successfully',
      queue: updatedQueue,
      stats: stats
    });
  } catch (error: any) {
    console.error('Error marking patient as finished:', error);
    res.status(500).json({ message: 'Failed to mark patient as finished', error: error.message });
  }
};

export const advanceQueue = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    console.log('=== QUEUE ADVANCEMENT DEBUG ===');
    console.log('Advancing queue for doctor ID:', doctorId);
    
    const updatedQueue = await queueService.advanceQueue(doctorId);

    console.log('=== QUEUE ADVANCEMENT DEBUG ===');
    console.log('Updated queue:', updatedQueue);

    // Emit the event to all clients in the doctor's room
    io.to(`queue:doctor:${doctorId}`).emit('queue:updated', updatedQueue);
    
    // Find the patient who was just called (status changed to IN_CONSULTATION)
    const calledPatient = updatedQueue.find(p => p.status === 'IN_CONSULTATION');
    console.log('Called patient:', calledPatient);
    
    // Calculate the current nowServing information
    const nowServingPatient = updatedQueue.find(p => p.status === 'IN_CONSULTATION');
    const nowServing = nowServingPatient ? `MS-${nowServingPatient.queue_number}` : null;
    console.log('Current nowServing:', nowServing);
    
    // BROADCAST TO ALL CONNECTED CLIENTS (this ensures all patients see the updates)
    // This is a more direct approach that doesn't require complex room management
    io.emit('queue:global_update', {
      doctorId: doctorId,
      message: 'Queue has advanced',
      nowServing: nowServing,
      queueLength: updatedQueue.filter(p => p.status === 'WAITING').length,
      timestamp: new Date().toISOString()
    });
    
    // Notify all patients in the queue about the advancement
    for (const patient of updatedQueue) {
      if (patient.patient_id) {
        // Get the user ID for this patient
        const patientResult = await pool.query(
          'SELECT user_id FROM patients WHERE id = $1',
          [patient.patient_id]
        );
        
        if (patientResult.rows.length > 0) {
          const patientUserId = patientResult.rows[0].user_id;
          
          // Special notification for the patient who was just called
          if (calledPatient && calledPatient.patient_id === patient.patient_id) {
            console.log(`Sending call notification to patient ${patientUserId}`);
            
            // Get user's push token
            const pushToken = await getUserPushToken(patientUserId);
            
            // Insert notification into DB with push token
            await pool.query(
              `INSERT INTO notifications (user_id, notification_type, title, message, is_read, related_entity_id, push_token)
               VALUES ($1, 'QUEUE_UPDATE', $2, $3, false, NULL, $4)`,
              [patientUserId, 'You are being called!', 'Dr. is ready to see you. Please proceed to the consultation room.', pushToken]
            );
            
            // Emit to patient's notification room
            io.to(`notifications:${patientUserId}`).emit('notification:new', {
              id: `queue-${Date.now()}`,
              user_id: patientUserId,
              notification_type: 'QUEUE_UPDATE',
              title: 'You are being called!',
              message: 'Dr. is ready to see you. Please proceed to the consultation room.',
              is_read: false,
              created_at: new Date().toISOString()
            });
            
            io.to(`queue:patient:${patientUserId}`).emit('queue:patient_called', {
              message: 'You are being called! Please proceed to the consultation room.',
              queueStatus: patient,
              notification: {
                type: 'CALLED',
                title: 'You are being called!',
                body: `Dr. is ready to see you. Please proceed to the consultation room.`,
                queueNumber: `MS-${patient.queue_number}`,
                timestamp: new Date().toISOString()
              }
            });
          } else {
            // Regular queue update for other patients
            const peopleAhead = updatedQueue.filter(p => p.status === 'WAITING' && p.queue_number < patient.queue_number).length;
            console.log(`Updating patient ${patientUserId} - nowServing: ${nowServing}, peopleAhead: ${peopleAhead}`);
            
            io.to(`queue:patient:${patientUserId}`).emit('queue:patient_updated', {
              message: 'Queue has advanced',
              queueStatus: patient,
              nowServing: nowServing,
              peopleAhead: peopleAhead
            });
          }
        }
      }
    }

    res.status(200).json(updatedQueue);
  } catch (error: any) {
    console.error('Error advancing queue:', error);
    res.status(500).json({ message: 'Failed to advance queue', error: error.message });
  }
};

export const addPatientToWalkInQueue = async (req: Request, res: Response) => {
  try {
    console.log('=== WALK-IN QUEUE DEBUG ===');
    console.log('Request body:', req.body);
    console.log('User from request:', (req as any).user);
    
    const { doctorUserId, reasonForVisit } = req.body;
    const patientUserId = (req as any).user?.id; // Get from authenticated user

    console.log('Extracted values:', { doctorUserId, reasonForVisit, patientUserId });

    if (!patientUserId) {
      console.log('ERROR: No patient user ID found');
      return res.status(401).json({ message: 'User not authenticated' });
    }

    if (!doctorUserId) {
      console.log('ERROR: No doctor user ID provided');
      return res.status(400).json({ message: 'Doctor ID is required' });
    }

    console.log('Step 1: Getting patient ID from user ID...');
    
    // Get patient ID from user ID
    const patientResult = await pool.query(
      'SELECT id FROM patients WHERE user_id = $1',
      [patientUserId]
    );

    console.log('Patient query result:', { 
      rowCount: patientResult.rowCount, 
      rows: patientResult.rows 
    });

    if (patientResult.rowCount === 0) {
      console.log('ERROR: Patient profile not found');
      return res.status(404).json({ message: 'Patient profile not found' });
    }

    const patientId = patientResult.rows[0].id;
    console.log('Patient ID found:', patientId);

    console.log('Step 2: Getting doctor ID from user ID...');
    
    // Get doctor ID from user ID
    const doctorResult = await pool.query(
      'SELECT id FROM doctors WHERE user_id = $1',
      [doctorUserId]
    );

    console.log('Doctor query result:', { 
      rowCount: doctorResult.rowCount, 
      rows: doctorResult.rows 
    });

    if (doctorResult.rowCount === 0) {
      console.log('ERROR: Doctor not found');
      return res.status(404).json({ message: 'Doctor not found' });
    }

    const doctorId = doctorResult.rows[0].id;
    console.log('Doctor ID found:', doctorId);

    console.log('Step 3: Checking if patient is already in queue...');
    
    // Check if patient is already in any queue
    try {
      const existingQueue = await queueService.getPatientQueueStatus(patientUserId);
      console.log('Existing queue check result:', existingQueue);
      
      if (existingQueue) {
        console.log('ERROR: Patient already in queue');
        return res.status(400).json({ 
          message: 'Patient is already in a queue',
          currentQueue: existingQueue
        });
      }
    } catch (queueCheckError) {
      console.log('WARNING: Error checking existing queue:', queueCheckError);
      // Continue anyway - this might be a new feature
    }

    console.log('Step 4: Adding patient to walk-in queue...');
    
    // Add to walk-in queue
    const queueEntry = await queueService.addPatientToWalkInQueue(
      patientId, 
      doctorId, 
      reasonForVisit
    );

    console.log('Queue entry created:', queueEntry);

    console.log('Step 5: Emitting WebSocket update...');
    
    // Get the updated queue for the doctor using doctor service
    const updatedQueue = await doctorService.getDoctorQueue(doctorUserId);
    
    // Emit queue update to doctor's room with full queue data
    io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', updatedQueue);
    
    // Get doctor information for the patient response
    let doctorInfo = { name: 'Unknown', department: 'General Medicine' };
    try {
      const doctorResult = await pool.query(
        `SELECT 
          u.first_name, 
          u.last_name, 
          s.name as specialization
         FROM doctors d
         JOIN users u ON d.user_id = u.id
         JOIN specializations s ON d.specialization_id = s.id
         WHERE d.id = $1`,
        [doctorId]
      );
      
      if (doctorResult.rows.length > 0) {
        const doctor = doctorResult.rows[0];
        const firstName = doctor.first_name || '';
        const lastName = doctor.last_name || '';
        doctorInfo.name = `${firstName} ${lastName}`.trim() || 'Unknown Doctor';
        doctorInfo.department = doctor.specialization || 'General Medicine';
      }
    } catch (doctorError: any) {
      console.error('Error fetching doctor info for socket response:', doctorError);
    }

    // Find the current patient being served
    const nowServingPatient = updatedQueue.find(p => p.status === 'IN_CONSULTATION');
    
    // Emit update to the patient with enhanced information
    io.to(`queue:patient:${patientUserId}`).emit('queue:patient_updated', {
      message: 'Successfully joined queue',
      queueEntry,
      doctorInfo,
      nowServing: nowServingPatient ? `MS-${nowServingPatient.queue_number}` : null,
      peopleAhead: updatedQueue.filter(p => p.status === 'WAITING' && p.queue_number < queueEntry.queue_number).length
    });

    console.log('=== SUCCESS: Patient added to walk-in queue ===');
    
    res.status(201).json({
      message: 'Successfully joined walk-in queue',
      queueEntry
    });
  } catch (error: any) {
    console.error('=== ERROR in addPatientToWalkInQueue ===');
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      name: error.name
    });
    
    res.status(500).json({ 
      message: 'Failed to join walk-in queue', 
      error: error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

export const removePatientFromQueue = async (req: Request, res: Response) => {
  try {
    const patientUserId = (req as any).user?.id;

    if (!patientUserId) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    // Get patient's current queue status
    const queueStatus = await queueService.getPatientQueueStatus(patientUserId);
    
    if (!queueStatus) {
      return res.status(404).json({ message: 'Patient not found in any queue' });
    }

    if (queueStatus.queue_type === 'walk_in') {
      // Remove from walk-in queue
      const patientResult = await pool.query(
        'SELECT id FROM patients WHERE user_id = $1',
        [patientUserId]
      );
      
      if (patientResult.rowCount && patientResult.rowCount > 0) {
        await queueService.removePatientFromWalkInQueue(patientResult.rows[0].id);
      }
    } else {
      // For scheduled appointments, just update status to finished
      // Note: This would need to be implemented in the queue service
      console.log('Scheduled appointment finished:', queueStatus.id);
    }

    // Get the doctor's user ID for socket room
    const doctorResult = await pool.query(
      'SELECT user_id FROM doctors WHERE id = $1',
      [queueStatus.doctor_id]
    );
    
    if (doctorResult.rowCount && doctorResult.rowCount > 0) {
      const doctorUserId = doctorResult.rows[0].user_id;
      
      // Get the updated queue for the doctor using doctor service
      const updatedQueue = await doctorService.getDoctorQueue(doctorUserId);
      
      // Emit queue update with full queue data
      io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', updatedQueue);
      
      // Find the current patient being served after this patient left
      const nowServingPatient = updatedQueue.find((p: any) => p.status === 'IN_CONSULTATION');
      
      // Emit update to the patient
      io.to(`queue:patient:${patientUserId}`).emit('queue:patient_updated', {
        message: 'Successfully left queue',
        nowServing: nowServingPatient ? `MS-${nowServingPatient.queue_number}` : null,
        peopleAhead: 0 // Patient is no longer in queue
      });
      
      // Also notify other patients in the queue about the patient leaving
      for (const patient of updatedQueue) {
        if (patient.patient_id) {
          const otherPatientResult = await pool.query(
            'SELECT user_id FROM patients WHERE id = $1',
            [patient.patient_id]
          );
          
          if (otherPatientResult.rows.length > 0) {
            const otherPatientUserId = otherPatientResult.rows[0].user_id;
            io.to(`queue:patient:${otherPatientUserId}`).emit('queue:patient_updated', {
              message: 'Queue updated - patient left',
              queueStatus: patient,
              nowServing: nowServingPatient ? `MS-${nowServingPatient.queue_number}` : null,
              peopleAhead: updatedQueue.filter((p: any) => p.status === 'WAITING' && p.queue_number < patient.queue_number).length
            });
          }
        }
      }
    }

    res.status(200).json({ message: 'Successfully left queue' });
  } catch (error: any) {
    console.error('Error removing patient from queue:', error);
    res.status(500).json({ 
      message: 'Failed to leave queue', 
      error: error.message 
    });
  }
};

export const getPatientQueueStatus = async (req: Request, res: Response) => {
  try {
    const patientUserId = (req as any).user?.id;

    if (!patientUserId) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    console.log('Getting queue status for patient user ID:', patientUserId);

    const queueStatus = await queueService.getPatientQueueStatus(patientUserId);
    console.log('Queue status result:', queueStatus);
    console.log('Queue status type:', typeof queueStatus);
    console.log('Queue status keys:', queueStatus ? Object.keys(queueStatus) : 'null');
    
    if (queueStatus) {
      console.log('Queue status details:', {
        id: queueStatus.id,
        doctor_id: queueStatus.doctor_id,
        queue_type: queueStatus.queue_type,
        queue_number: queueStatus.queue_number,
        status: queueStatus.status
      });
    }
    
    if (!queueStatus) {
      console.log('No queue status found for patient');
      return res.status(200).json({ 
        joined: false,
        message: 'Patient not in any queue'
      });
    }

    console.log('Processing queue status for doctor ID:', queueStatus.doctor_id);

    // Get doctor information with enhanced error handling
    let doctorName = 'Unknown';
    let department = 'General Medicine';
    
    try {
      console.log('Fetching doctor info for doctor_id:', queueStatus.doctor_id);
      
      const doctorResult = await pool.query(
        `SELECT 
          u.first_name, 
          u.last_name, 
          s.name as specialization
         FROM doctors d
         JOIN users u ON d.user_id = u.id
         JOIN specializations s ON d.specialization_id = s.id
         WHERE d.id = $1`,
        [queueStatus.doctor_id]
      );

      console.log('Doctor query result:', doctorResult.rows);
      console.log('Doctor query row count:', doctorResult.rowCount);
      
      if (doctorResult.rows.length > 0) {
        const doctor = doctorResult.rows[0];
        console.log('Doctor data:', doctor);
        
        const firstName = doctor.first_name || '';
        const lastName = doctor.last_name || '';
        doctorName = `${firstName} ${lastName}`.trim();
        
        if (!doctorName) {
          doctorName = 'Unknown Doctor';
        }
        
        department = doctor.specialization || 'General Medicine';
        
        console.log('Processed doctor info:', { doctorName, department });
      } else {
        console.log('No doctor found with ID:', queueStatus.doctor_id);
        
        // Try alternative query to see if doctor exists at all
        const doctorExistsResult = await pool.query(
          'SELECT id FROM doctors WHERE id = $1',
          [queueStatus.doctor_id]
        );
        console.log('Doctor exists check:', doctorExistsResult.rows);
        
        // Try to get any doctor info as fallback
        const anyDoctorResult = await pool.query(
          `SELECT 
            u.first_name, 
            u.last_name, 
            s.name as specialization
           FROM doctors d
           JOIN users u ON d.user_id = u.id
           JOIN specializations s ON d.specialization_id = s.id
           LIMIT 1`
        );
        console.log('Any doctor fallback:', anyDoctorResult.rows);
      }
    } catch (doctorError: any) {
      console.error('Error fetching doctor info:', doctorError);
      console.error('Doctor error stack:', doctorError.stack);
      // Continue with default values
    }

    // Format queue position as MS-1
    const queuePosition = `MS-${queueStatus.queue_number || 1}`;

    // Calculate people ahead with error handling
    let peopleAhead = 0;
    try {
      const peopleAheadResult = await pool.query(
        `SELECT COUNT(*) as count FROM (
          SELECT queue_number FROM queue WHERE doctor_id = $1 AND queue_date = CURRENT_DATE AND status = 'WAITING' AND queue_number < $2
          UNION ALL
          SELECT queue_number FROM walk_in_queue WHERE doctor_id = $1 AND queue_date = CURRENT_DATE AND status = 'WAITING' AND queue_number < $2
        ) combined`,
        [queueStatus.doctor_id, queueStatus.queue_number]
      );
      
      peopleAhead = parseInt(peopleAheadResult.rows[0]?.count || '0');
    } catch (peopleAheadError) {
      console.error('Error calculating people ahead:', peopleAheadError);
      peopleAhead = 0;
    }

    // Get current patient being served with error handling
    let nowServing = null;
    try {
      console.log('Fetching current patient being served for doctor_id:', queueStatus.doctor_id);
      
      // Use the same approach as the queue service to get the current patient
      const nowServingResult = await pool.query(
        `SELECT queue_number FROM (
          SELECT queue_number FROM queue WHERE doctor_id = $1 AND queue_date = CURRENT_DATE AND status = 'IN_CONSULTATION'
          UNION ALL
          SELECT queue_number FROM walk_in_queue WHERE doctor_id = $1 AND queue_date = CURRENT_DATE AND status = 'IN_CONSULTATION'
        ) combined ORDER BY queue_number ASC LIMIT 1`,
        [queueStatus.doctor_id]
      );
      
      console.log('Now serving query result:', nowServingResult.rows);
      
      if (nowServingResult.rows.length > 0) {
        nowServing = `MS-${nowServingResult.rows[0].queue_number}`;
        console.log('Found patient being served:', nowServing);
      } else {
        console.log('No patient currently being served');
      }
    } catch (nowServingError) {
      console.error('Error getting current patient:', nowServingError);
      nowServing = null;
    }

    const response = {
      joined: true,
      queueType: queueStatus.queue_type || 'walk_in',
      queueNumber: queuePosition,
      status: queueStatus.status || 'WAITING',
      reasonForVisit: queueStatus.reason_for_visit || null,
      checkInTime: queueStatus.check_in_time || new Date().toISOString(),
      doctorName: doctorName,
      department: department,
      peopleAhead: peopleAhead,
      nowServing: nowServing,
      etaMinutes: peopleAhead * 15 // Estimate 15 minutes per patient
    };

    console.log('Final response:', response);
    res.status(200).json(response);
  } catch (error: any) {
    console.error('Error getting patient queue status:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      message: 'Failed to get queue status', 
      error: error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

export const getQueueStats = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const stats = await queueService.getQueueStats(doctorId);
    res.status(200).json(stats);
  } catch (error: any) {
    console.error('Error getting queue stats:', error);
    res.status(500).json({ message: 'Failed to get queue stats', error: error.message });
  }
};

// Debug endpoint to check queue status
export const debugQueueStatus = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    console.log('=== DEBUG QUEUE STATUS ===');
    console.log('Checking queue status for doctor ID:', doctorId);
    
    // Get the doctor's actual ID from the user ID
    const doctorResult = await pool.query(
      'SELECT id FROM doctors WHERE user_id = $1',
      [doctorId]
    );
    
    if (doctorResult.rows.length === 0) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    
    const actualDoctorId = doctorResult.rows[0].id;
    console.log('Actual doctor ID:', actualDoctorId);
    
    // Check walk-in queue
    const walkInQueue = await pool.query(
      `SELECT id, queue_number, status, patient_id, reason_for_visit 
       FROM walk_in_queue 
       WHERE doctor_id = $1 AND queue_date = CURRENT_DATE 
       ORDER BY queue_number ASC`,
      [actualDoctorId]
    );
    
    // Check scheduled queue
    const scheduledQueue = await pool.query(
      `SELECT id, queue_number, status, appointment_id 
       FROM queue 
       WHERE doctor_id = $1 AND queue_date = CURRENT_DATE 
       ORDER BY queue_number ASC`,
      [actualDoctorId]
    );
    
    // Get current patient being served
    const nowServing = await pool.query(
      `SELECT queue_number FROM (
        SELECT queue_number FROM queue WHERE doctor_id = $1 AND queue_date = CURRENT_DATE AND status = 'IN_CONSULTATION'
        UNION ALL
        SELECT queue_number FROM walk_in_queue WHERE doctor_id = $1 AND queue_date = CURRENT_DATE AND status = 'IN_CONSULTATION'
      ) combined ORDER BY queue_number ASC LIMIT 1`,
      [actualDoctorId]
    );
    
    const debugInfo = {
      doctorId: actualDoctorId,
      walkInQueue: walkInQueue.rows,
      scheduledQueue: scheduledQueue.rows,
      nowServing: nowServing.rows.length > 0 ? `MS-${nowServing.rows[0].queue_number}` : null,
      timestamp: new Date().toISOString()
    };
    
    console.log('Debug info:', debugInfo);
    res.status(200).json(debugInfo);
  } catch (error: any) {
    console.error('Error in debug queue status:', error);
    res.status(500).json({ message: 'Failed to get debug info', error: error.message });
  }
};

export const callNextPatientWithConfirm = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params; // doctor user id

    // Load current queue using service helper
    const queue = await (queueService as any)["getDoctorQueue"].call(queueService, doctorId);

    // Identify the next patient to call (first WAITING)
    const nextPatient = queue.find((p: any) => p.status === 'WAITING');

    if (!nextPatient) {
      return res.status(200).json({ message: 'No waiting patients' });
    }

    // Ensure status remains WAITING until confirm
    await queueService.requestPatientConfirmation(nextPatient.id, nextPatient.queue_type);

    // Get patient user id
    let patientUserId: string | null = null;
    if (nextPatient.patient_id) {
      const pr = await pool.query('SELECT user_id FROM patients WHERE id = $1', [nextPatient.patient_id]);
      if (pr.rows.length > 0) patientUserId = pr.rows[0].user_id;
    }

    // Emit confirmation prompt to patient
    if (patientUserId) {
      io.to(`queue:patient:${patientUserId}`).emit('queue:patient_call_confirm', {
        message: 'Your turn is next. Please confirm you are ready.',
        queueId: nextPatient.id,
        queueType: nextPatient.queue_type,
        timeoutSeconds: 120,
        queueNumber: `MS-${nextPatient.queue_number}`
      });
    }

    // Notify doctor room that a confirmation is pending
    io.to(`queue:doctor:${doctorId}`).emit('queue:confirmation_pending', {
      queueId: nextPatient.id,
      patientName: nextPatient.patient_name,
      queueNumber: `MS-${nextPatient.queue_number}`
    });

    // Broadcast generic update to all patients of this doctor to refresh "Now Serving"/"Next" sections
    for (const patient of queue) {
      if (patient.patient_id) {
        const pr = await pool.query('SELECT user_id FROM patients WHERE id = $1', [patient.patient_id]);
        if (pr.rows.length > 0) {
          const uid = pr.rows[0].user_id;
          io.to(`queue:patient:${uid}`).emit('queue:patient_updated', { message: 'Queue updated' });
        }
      }
    }

    // Start a timeout to handle no confirmation (walk-in only)
    if (nextPatient.queue_type === 'walk_in') {
      setTimeout(async () => {
        try {
          // Re-read entry to see if already confirmed
          const refreshed = await (queueService as any)["getDoctorQueue"].call(queueService, doctorId);
          const stillWaiting = refreshed.find((p: any) => p.id === nextPatient.id && p.status === 'WAITING');
          if (!stillWaiting) return; // already confirmed or moved

          // Move to end and keep WAITING
          await queueService.moveUnconfirmedWalkInToEnd(nextPatient.id);

          // Notify doctor and patients
          const updated = await (queueService as any)["getDoctorQueue"].call(queueService, doctorId);
          io.to(`queue:doctor:${doctorId}`).emit('queue:updated', updated);
          for (const patient of updated) {
            if (patient.patient_id) {
              const pr = await pool.query('SELECT user_id FROM patients WHERE id = $1', [patient.patient_id]);
              if (pr.rows.length > 0) {
                const uid = pr.rows[0].user_id;
                io.to(`queue:patient:${uid}`).emit('queue:patient_updated', { message: 'Queue updated' });
              }
            }
          }
        } catch (e) {
          console.error('Error handling no-confirm timeout:', e);
        }
      }, 120000); // 2 minutes
    }

    return res.status(200).json({ message: 'Confirmation requested' });
  } catch (error: any) {
    console.error('Error calling next patient with confirm:', error);
    return res.status(500).json({ message: 'Failed to call next patient with confirm', error: error.message });
  }
};

export const patientConfirmAttendance = async (req: Request, res: Response) => {
  try {
    const { queueId } = req.body;
    const { queueType } = req.body as { queueType: 'scheduled' | 'walk_in' };
    const userId = (req as any).user?.id;

    if (!queueId || !queueType) {
      return res.status(400).json({ message: 'queueId and queueType are required' });
    }

    // Switch to IN_CONSULTATION upon confirm
    await queueService.confirmPatientAttendance(queueId, queueType);

    // Find doctor user id owning this queue entry
    let doctorUserId: string | null = null;
    if (queueType === 'walk_in') {
      const r = await pool.query('SELECT d.user_id FROM walk_in_queue w JOIN doctors d ON w.doctor_id = d.id WHERE w.id = $1', [queueId]);
      if (r.rows.length > 0) doctorUserId = r.rows[0].user_id;
    } else {
      const r = await pool.query('SELECT d.user_id FROM queue q JOIN doctors d ON q.doctor_id = d.id WHERE q.id = $1', [queueId]);
      if (r.rows.length > 0) doctorUserId = r.rows[0].user_id;
    }

    if (doctorUserId) {
      // Update doctor queue and notify
      const updatedQueue = await (queueService as any)["getDoctorQueue"].call(queueService, doctorUserId);
      io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', updatedQueue);
    }

    // Also notify this patient and others to refresh
    if (userId) {
      io.to(`queue:patient:${userId}`).emit('queue:patient_updated', { message: 'Confirmed attendance' });
    }

    return res.status(200).json({ message: 'Attendance confirmed' });
  } catch (error: any) {
    console.error('Error confirming attendance:', error);
    return res.status(500).json({ message: 'Failed to confirm attendance', error: error.message });
  }
};

// Test endpoint to verify database connection and queue functionality
export const testQueueSystem = async (req: Request, res: Response) => {
  try {
    console.log('=== TESTING QUEUE SYSTEM ===');
    
    // Test 1: Check if we can connect to the database
    const connectionTest = await pool.query('SELECT NOW() as current_time');
    console.log('Database connection test:', connectionTest.rows[0]);
    
    // Test 2: Check if walk_in_queue table exists
    const tableTest = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_name = 'walk_in_queue'
    `);
    console.log('Table existence test:', tableTest.rows);
    
    // Test 3: Check table structure
    const structureTest = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = 'walk_in_queue'
      ORDER BY ordinal_position
    `);
    console.log('Table structure:', structureTest.rows);
    
    // Test 4: Check if function exists
    const functionTest = await pool.query(`
      SELECT routine_name 
      FROM information_schema.routines 
      WHERE routine_name = 'get_next_queue_number'
    `);
    console.log('Function existence test:', functionTest.rows);
    
    // Test 5: Check if we have doctors and patients
    const doctorsTest = await pool.query('SELECT COUNT(*) as doctor_count FROM doctors');
    const patientsTest = await pool.query('SELECT COUNT(*) as patient_count FROM patients');
    console.log('Data counts:', {
      doctors: doctorsTest.rows[0].doctor_count,
      patients: patientsTest.rows[0].patient_count
    });
    
    // Test 6: Check current queue state
    const currentQueueTest = await pool.query(`
      SELECT * FROM combined_queue_status 
      WHERE queue_date = CURRENT_DATE 
      ORDER BY doctor_id, queue_number
    `);
    console.log('Current queue state:', currentQueueTest.rows);
    
    res.status(200).json({
      message: 'Queue system test completed',
      results: {
        connection: connectionTest.rows[0],
        tableExists: tableTest.rows.length > 0,
        tableStructure: structureTest.rows,
        functionExists: functionTest.rows.length > 0,
        dataCounts: {
          doctors: doctorsTest.rows[0].doctor_count,
          patients: patientsTest.rows[0].patient_count
        },
        currentQueue: currentQueueTest.rows
      }
    });
  } catch (error: any) {
    console.error('Queue system test failed:', error);
    res.status(500).json({ 
      message: 'Queue system test failed', 
      error: error.message 
    });
  }
};

// Test endpoint to verify doctor information
export const testDoctorInfo = async (req: Request, res: Response) => {
  try {
    console.log('=== TESTING DOCTOR INFO ===');
    
    // Test 1: Get all doctors with their specializations
    const allDoctorsResult = await pool.query(
      `SELECT 
        d.id as doctor_id,
        u.first_name, 
        u.last_name, 
        s.name as specialization
       FROM doctors d
       JOIN users u ON d.user_id = u.id
               JOIN specializations s ON d.specialization_id = s.id
       ORDER BY u.first_name`
    );
    console.log('All doctors with specializations:', allDoctorsResult.rows);
    
    // Test 2: Get a specific doctor (first one)
    if (allDoctorsResult.rows.length > 0) {
      const firstDoctor = allDoctorsResult.rows[0];
      console.log('Testing with first doctor:', firstDoctor);
      
      const specificDoctorResult = await pool.query(
        `SELECT 
          u.first_name, 
          u.last_name, 
          s.name as specialization
         FROM doctors d
         JOIN users u ON d.user_id = u.id
         JOIN specializations s ON d.specialization_id = s.id
         WHERE d.id = $1`,
        [firstDoctor.doctor_id]
      );
      console.log('Specific doctor query result:', specificDoctorResult.rows);
    }
    
    // Test 3: Check if there are any patients in queue
    const queueCheckResult = await pool.query(
      `SELECT 
        wq.id,
        wq.doctor_id,
        wq.patient_id,
        wq.queue_number,
        wq.status,
        u.first_name as patient_first_name,
        u.last_name as patient_last_name
       FROM walk_in_queue wq
       JOIN patients p ON wq.patient_id = p.id
       JOIN users u ON p.user_id = u.id
       WHERE wq.queue_date = CURRENT_DATE
       ORDER BY wq.doctor_id, wq.queue_number`
    );
    console.log('Current walk-in queue:', queueCheckResult.rows);
    
    res.status(200).json({
      message: 'Doctor info test completed',
      results: {
        allDoctors: allDoctorsResult.rows,
        currentQueue: queueCheckResult.rows
      }
    });
  } catch (error: any) {
    console.error('Doctor info test failed:', error);
    res.status(500).json({ 
      message: 'Doctor info test failed', 
      error: error.message 
    });
  }
};

// Test endpoint to manually test queue status updates
export const testQueueStatusUpdate = async (req: Request, res: Response) => {
  try {
    const { doctorId, queueId, newStatus, queueType } = req.body;
    console.log('=== TESTING QUEUE STATUS UPDATE ===');
    console.log('Request:', { doctorId, queueId, newStatus, queueType });
    
    if (!doctorId || !queueId || !newStatus || !queueType) {
      return res.status(400).json({ 
        message: 'Missing required parameters: doctorId, queueId, newStatus, queueType' 
      });
    }
    
    // Update the queue status
    await queueModel.updateQueueStatus(queueId, newStatus, queueType);
    console.log('Queue status updated successfully');
    
    // Get the updated queue
    const updatedQueue = await queueService.getDoctorQueue(doctorId);
    console.log('Updated queue:', updatedQueue);
    
    // Find the current patient being served
    const nowServingPatient = updatedQueue.find(p => p.status === 'IN_CONSULTATION');
    const nowServing = nowServingPatient ? `MS-${nowServingPatient.queue_number}` : null;
    console.log('Current nowServing:', nowServing);
    
    // Emit global update to all connected clients
    io.emit('queue:global_update', {
      doctorId: doctorId,
      message: 'Queue status updated (test)',
      nowServing: nowServing,
      queueLength: updatedQueue.filter(p => p.status === 'WAITING').length,
      timestamp: new Date().toISOString()
    });
    
    // Emit update to all patients in the queue
    for (const patient of updatedQueue) {
      if (patient.patient_id) {
        const patientResult = await pool.query(
          'SELECT user_id FROM patients WHERE id = $1',
          [patient.patient_id]
        );
        
        if (patientResult.rows.length > 0) {
          const patientUserId = patientResult.rows[0].user_id;
          const peopleAhead = updatedQueue.filter(p => p.status === 'WAITING' && p.queue_number < patient.queue_number).length;
          
          console.log(`Emitting update to patient ${patientUserId} - nowServing: ${nowServing}, peopleAhead: ${peopleAhead}`);
          
          io.to(`queue:patient:${patientUserId}`).emit('queue:patient_updated', {
            message: 'Queue status updated (test)',
            queueStatus: patient,
            nowServing: nowServing,
            peopleAhead: peopleAhead
          });
        }
      }
    }
    
    res.status(200).json({
      message: 'Queue status update test completed',
      updatedQueue,
      nowServing
    });
  } catch (error: any) {
    console.error('Queue status update test failed:', error);
    res.status(500).json({ 
      message: 'Queue status update test failed', 
      error: error.message 
    });
  }
};

// Simple test endpoint to trigger global queue update
export const testGlobalQueueUpdate = async (req: Request, res: Response) => {
  try {
    const { doctorId, nowServing } = req.body;
    console.log('=== TESTING GLOBAL QUEUE UPDATE ===');
    console.log('Request:', { doctorId, nowServing });
    
    if (!doctorId) {
      return res.status(400).json({ 
        message: 'Missing required parameter: doctorId' 
      });
    }
    
    // Emit global update to all connected clients
    io.emit('queue:global_update', {
      doctorId: doctorId,
      message: 'Global queue update test',
      nowServing: nowServing || null,
      queueLength: 0,
      timestamp: new Date().toISOString()
    });
    
    console.log('Global queue update emitted successfully');
    
    res.status(200).json({
      message: 'Global queue update test completed',
      nowServing: nowServing || null
    });
  } catch (error: any) {
    console.error('Global queue update test failed:', error);
    res.status(500).json({ 
      message: 'Global queue update test failed', 
      error: error.message 
    });
  }
};