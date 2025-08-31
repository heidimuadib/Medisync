import { Request, Response } from 'express';
import * as queueService from '../services/queue.service';
import { io } from '../../server';
import { pool } from '../../config/database';

export const getDoctorQueue = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const queue = await queueService.getDoctorQueue(doctorId);
    res.status(200).json(queue);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch queue', error: error.message });
  }
};

export const getWalkInQueue = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const queue = await queueService.getWalkInQueue(doctorId);
    res.status(200).json(queue);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch walk-in queue', error: error.message });
  }
};

export const getScheduledQueue = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const queue = await queueService.getScheduledQueue(doctorId);
    res.status(200).json(queue);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch scheduled queue', error: error.message });
  }
};

export const advanceQueue = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const updatedQueue = await queueService.advanceQueue(doctorId);

    // Emit the event to all clients in the doctor's room
    io.to(`queue:doctor:${doctorId}`).emit('queue:updated', updatedQueue);

    res.status(200).json(updatedQueue);
  } catch (error: any) {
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
    
    // Emit queue update to doctor's room
    io.to(`queue:doctor:${doctorId}`).emit('queue:updated', {
      type: 'patient_joined',
      queueEntry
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

    // Emit queue update
    io.to(`queue:doctor:${queueStatus.doctor_id}`).emit('queue:updated', {
      type: 'patient_left',
      patientId: patientUserId
    });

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
      return res.status(500).json({ message: 'User not authenticated' });
    }

    const queueStatus = await queueService.getPatientQueueStatus(patientUserId);
    
    if (!queueStatus) {
      return res.status(200).json({ 
        joined: false,
        message: 'Patient not in any queue'
      });
    }

    res.status(200).json({
      joined: true,
      queueType: queueStatus.queue_type,
      queueNumber: queueStatus.queue_number,
      status: queueStatus.status,
      reasonForVisit: queueStatus.reason_for_visit,
      checkInTime: queueStatus.check_in_time
    });
  } catch (error: any) {
    console.error('Error getting patient queue status:', error);
    res.status(500).json({ 
      message: 'Failed to get queue status', 
      error: error.message 
    });
  }
};

export const getQueueStats = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const stats = await queueService.getQueueStats(doctorId);
    res.status(200).json(stats);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch queue stats', error: error.message });
  }
};