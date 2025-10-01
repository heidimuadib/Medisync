import { Request, Response } from 'express';
import * as queueService from './queue.service';
import * as doctorService from '../doctor/doctor.service';
import * as queueModel from './queue.model';
import { io } from '../../../server';
import { pool } from '../../../config/database';
import { getUserPushToken } from '../notifications/notifications.controller';

export const getDoctorQueue = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const queue = await doctorService.getDoctorQueue(doctorId);
    res.status(200).json(queue);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch queue', error: error.message });
  }
};

export const getWalkInQueue = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const doctorResult = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorId]);
    if (doctorResult.rowCount === 0) { return res.status(404).json({ message: 'Doctor not found' }); }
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
    const doctorResult = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorId]);
    if (doctorResult.rowCount === 0) { return res.status(404).json({ message: 'Doctor not found' }); }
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
    if (!userId) { return res.status(401).json({ message: 'User not authenticated' }); }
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
    const finishedPatient = updatedQueue.find(p => p.status === 'FINISHED' && p.queue_type === 'walk_in');
    if (finishedPatient && finishedPatient.patient_id) {
      const patientResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [finishedPatient.patient_id]);
      if (patientResult.rows.length > 0) {
        const patientUserId = patientResult.rows[0].user_id;
        const pushToken = await getUserPushToken(patientUserId);
        await pool.query(
          `INSERT INTO notifications (user_id, notification_type, title, message, is_read, related_entity_id, push_token)
           VALUES ($1, 'QUEUE_UPDATE', $2, $3, false, NULL, $4)`,
          [patientUserId, 'Consultation Completed!', 'Your consultation has been completed. Thank you for visiting!', pushToken]
        );
        io.to(`notifications:${patientUserId}`).emit('notification:new', {
          id: `finished-${Date.now()}`,
          user_id: patientUserId,
          notification_type: 'QUEUE_UPDATE',
          title: 'Consultation Completed!',
          message: 'Your consultation has been completed. Thank you for visiting!',
          is_read: false,
          created_at: new Date().toISOString()
        });
        io.to(`queue:patient:${patientUserId}`).emit('queue:patient_finished', {
          message: 'Your consultation has been completed!',
          queueStatus: null,
          notification: { type: 'FINISHED', title: 'Consultation Completed!', body: 'Your consultation has been completed. Thank you for visiting!', timestamp: new Date().toISOString() }
        });
      }
    }
    io.to(`queue:doctor:${doctorId}`).emit('queue:updated', updatedQueue);
    const stats = await queueService.getQueueStats(doctorId);
    io.to(`queue:doctor:${doctorId}`).emit('queue:stats_updated', stats);
    const nowServingPatient = updatedQueue.find(p => p.status === 'IN_CONSULTATION');
    const nowServing = nowServingPatient ? `MS-${nowServingPatient.queue_number}` : null;
    io.emit('queue:global_update', { doctorId, message: 'Queue status updated', nowServing, queueLength: updatedQueue.filter(p => p.status === 'WAITING').length, timestamp: new Date().toISOString() });
    for (const patient of updatedQueue) {
      if (patient.patient_id) {
        const patientResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [patient.patient_id]);
        if (patientResult.rows.length > 0) {
          const patientUserId = patientResult.rows[0].user_id;
          const nowServingPatient2 = updatedQueue.find(p => p.status === 'IN_CONSULTATION');
          const nowServing2 = nowServingPatient2 ? `MS-${nowServingPatient2.queue_number}` : null;
          const peopleAhead = updatedQueue.filter(p => p.status === 'WAITING' && p.queue_number < patient.queue_number).length;
          io.to(`queue:patient:${patientUserId}`).emit('queue:patient_updated', { message: 'Queue status updated', queueStatus: patient, nowServing: nowServing2, peopleAhead });
        }
      }
    }
    res.status(200).json({ message: 'Patient marked as finished successfully', queue: updatedQueue, stats });
  } catch (error: any) {
    console.error('Error marking patient as finished:', error);
    res.status(500).json({ message: 'Failed to mark patient as finished', error: error.message });
  }
};

export const advanceQueue = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const updatedQueue = await queueService.advanceQueue(doctorId);
    io.to(`queue:doctor:${doctorId}`).emit('queue:updated', updatedQueue);
    const calledPatient = updatedQueue.find(p => p.status === 'IN_CONSULTATION');
    const nowServingPatient = updatedQueue.find(p => p.status === 'IN_CONSULTATION');
    const nowServing = nowServingPatient ? `MS-${nowServingPatient.queue_number}` : null;
    io.emit('queue:global_update', { doctorId, message: 'Queue has advanced', nowServing, queueLength: updatedQueue.filter(p => p.status === 'WAITING').length, timestamp: new Date().toISOString() });
    for (const patient of updatedQueue) {
      if (patient.patient_id) {
        const patientResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [patient.patient_id]);
        if (patientResult.rows.length > 0) {
          const patientUserId = patientResult.rows[0].user_id;
          if (calledPatient && calledPatient.patient_id === patient.patient_id) {
            const pushToken = await getUserPushToken(patientUserId);
            await pool.query(
              `INSERT INTO notifications (user_id, notification_type, title, message, is_read, related_entity_id, push_token)
               VALUES ($1, 'QUEUE_UPDATE', $2, $3, false, NULL, $4)`,
              [patientUserId, 'You are being called!', 'Dr. is ready to see you. Please proceed to the consultation room.', pushToken]
            );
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
              notification: { type: 'CALLED', title: 'You are being called!', body: `Dr. is ready to see you. Please proceed to the consultation room.`, queueNumber: `MS-${patient.queue_number}`, timestamp: new Date().toISOString() }
            });
          } else {
            const peopleAhead = updatedQueue.filter(p => p.status === 'WAITING' && p.queue_number < patient.queue_number).length;
            io.to(`queue:patient:${patientUserId}`).emit('queue:patient_updated', { message: 'Queue has advanced', queueStatus: patient, nowServing, peopleAhead });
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
    const { doctorUserId, reasonForVisit } = req.body;
    const patientUserId = (req as any).user?.id;
    if (!patientUserId) { return res.status(401).json({ message: 'User not authenticated' }); }
    if (!doctorUserId) { return res.status(400).json({ message: 'Doctor ID is required' }); }
    const patientResult = await pool.query('SELECT id FROM patients WHERE user_id = $1', [patientUserId]);
    if (patientResult.rowCount === 0) { return res.status(404).json({ message: 'Patient profile not found' }); }
    const patientId = patientResult.rows[0].id;
    const doctorResult = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorUserId]);
    if (doctorResult.rowCount === 0) { return res.status(404).json({ message: 'Doctor not found' }); }
    const doctorId = doctorResult.rows[0].id;
    try { const existingQueue = await queueService.getPatientQueueStatus(patientUserId); if (existingQueue) { return res.status(400).json({ message: 'Patient is already in a queue', currentQueue: existingQueue }); } } catch {}
    const queueEntry = await queueService.addPatientToWalkInQueue(patientId, doctorId, reasonForVisit);
    const updatedQueue = await doctorService.getDoctorQueue(doctorUserId);
    io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', updatedQueue);
    let doctorInfo = { name: 'Unknown', department: 'General Medicine' } as any;
    try {
      const doctorResult2 = await pool.query(
        `SELECT u.first_name, u.last_name, s.name as specialization
         FROM doctors d
         JOIN users u ON d.user_id = u.id
         JOIN specializations s ON d.specialization_id = s.id
         WHERE d.id = $1`,
        [doctorId]
      );
      if (doctorResult2.rows.length > 0) {
        const doctor = doctorResult2.rows[0];
        const firstName = doctor.first_name || '';
        const lastName = doctor.last_name || '';
        doctorInfo.name = `${firstName} ${lastName}`.trim() || 'Unknown Doctor';
        doctorInfo.department = doctor.specialization || 'General Medicine';
      }
    } catch {}
    const nowServingPatient = updatedQueue.find(p => p.status === 'IN_CONSULTATION');
    io.to(`queue:patient:${patientUserId}`).emit('queue:patient_updated', {
      message: 'Successfully joined queue',
      queueEntry,
      doctorInfo,
      nowServing: nowServingPatient ? `MS-${nowServingPatient.queue_number}` : null,
      peopleAhead: updatedQueue.filter(p => p.status === 'WAITING' && p.queue_number < queueEntry.queue_number).length
    });
    res.status(201).json({ message: 'Successfully joined walk-in queue', queueEntry });
  } catch (error: any) {
    console.error('=== ERROR in addPatientToWalkInQueue ===');
    console.error('Error details:', { message: error.message, stack: error.stack, name: error.name });
    res.status(500).json({ message: 'Failed to join walk-in queue', error: error.message, details: process.env.NODE_ENV === 'development' ? error.stack : undefined });
  }
};

export const removePatientFromQueue = async (req: Request, res: Response) => {
  try {
    const patientUserId = (req as any).user?.id;
    if (!patientUserId) { return res.status(401).json({ message: 'User not authenticated' }); }
    const queueStatus = await queueService.getPatientQueueStatus(patientUserId);
    if (!queueStatus) { return res.status(404).json({ message: 'Patient not found in any queue' }); }
    if (queueStatus.queue_type === 'walk_in') {
      const patientResult = await pool.query('SELECT id FROM patients WHERE user_id = $1', [patientUserId]);
      if (patientResult.rowCount && patientResult.rowCount > 0) {
        await queueService.removePatientFromWalkInQueue(patientResult.rows[0].id);
      }
    }
    const doctorResult = await pool.query('SELECT user_id FROM doctors WHERE id = $1', [queueStatus.doctor_id]);
    if (doctorResult.rowCount && doctorResult.rowCount > 0) {
      const doctorUserId = doctorResult.rows[0].user_id;
      const updatedQueue = await doctorService.getDoctorQueue(doctorUserId);
      io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', updatedQueue);
      const nowServingPatient = updatedQueue.find((p: any) => p.status === 'IN_CONSULTATION');
      io.to(`queue:patient:${patientUserId}`).emit('queue:patient_updated', { message: 'Successfully left queue', nowServing: nowServingPatient ? `MS-${nowServingPatient.queue_number}` : null, peopleAhead: 0 });
      for (const patient of updatedQueue) {
        if (patient.patient_id) {
          const otherPatientResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [patient.patient_id]);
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
    res.status(500).json({ message: 'Failed to leave queue', error: error.message });
  }
};

export const getPatientQueueStatus = async (req: Request, res: Response) => {
  try {
    const patientUserId = (req as any).user?.id;
    if (!patientUserId) { return res.status(401).json({ message: 'User not authenticated' }); }
    const queueStatus = await queueService.getPatientQueueStatus(patientUserId);
    if (!queueStatus) { return res.status(200).json({ joined: false, message: 'Patient not in any queue' }); }
    let doctorName = 'Unknown'; let department = 'General Medicine';
    try {
      const doctorResult = await pool.query(
        `SELECT u.first_name, u.last_name, s.name as specialization
         FROM doctors d
         JOIN users u ON d.user_id = u.id
         JOIN specializations s ON d.specialization_id = s.id
         WHERE d.id = $1`,
        [queueStatus.doctor_id]
      );
      if (doctorResult.rows.length > 0) {
        const doctor = doctorResult.rows[0];
        const firstName = doctor.first_name || '';
        const lastName = doctor.last_name || '';
        doctorName = `${firstName} ${lastName}`.trim() || 'Unknown Doctor';
        department = doctor.specialization || 'General Medicine';
      }
    } catch {}
    const queuePosition = `MS-${queueStatus.queue_number || 1}`;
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
    } catch {}
    let nowServing = null as any;
    try {
      const nowServingResult = await pool.query(
        `SELECT queue_number FROM (
          SELECT queue_number FROM queue WHERE doctor_id = $1 AND queue_date = CURRENT_DATE AND status = 'IN_CONSULTATION'
          UNION ALL
          SELECT queue_number FROM walk_in_queue WHERE doctor_id = $1 AND queue_date = CURRENT_DATE AND status = 'IN_CONSULTATION'
        ) combined ORDER BY queue_number ASC LIMIT 1`,
        [queueStatus.doctor_id]
      );
      if (nowServingResult.rows.length > 0) { nowServing = `MS-${nowServingResult.rows[0].queue_number}`; }
    } catch {}
    const response = { joined: true, queueType: queueStatus.queue_type || 'walk_in', queueNumber: queuePosition, status: queueStatus.status || 'WAITING', reasonForVisit: queueStatus.reason_for_visit || null, checkInTime: queueStatus.check_in_time || new Date().toISOString(), doctorName, department, peopleAhead, nowServing, etaMinutes: peopleAhead * 15 };
    res.status(200).json(response);
  } catch (error: any) {
    console.error('Error getting patient queue status:', error);
    res.status(500).json({ message: 'Failed to get queue status', error: error.message, details: process.env.NODE_ENV === 'development' ? error.stack : undefined });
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

export const debugQueueStatus = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const doctorResult = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorId]);
    if (doctorResult.rows.length === 0) { return res.status(404).json({ message: 'Doctor not found' }); }
    const actualDoctorId = doctorResult.rows[0].id;
    const walkInQueue = await pool.query(
      `SELECT id, queue_number, status, patient_id, reason_for_visit 
       FROM walk_in_queue 
       WHERE doctor_id = $1 AND queue_date = CURRENT_DATE 
       ORDER BY queue_number ASC`,
      [actualDoctorId]
    );
    const scheduledQueue = await pool.query(
      `SELECT id, queue_number, status, appointment_id 
       FROM queue 
       WHERE doctor_id = $1 AND queue_date = CURRENT_DATE 
       ORDER BY queue_number ASC`,
      [actualDoctorId]
    );
    const nowServing = await pool.query(
      `SELECT queue_number FROM (
        SELECT queue_number FROM queue WHERE doctor_id = $1 AND queue_date = CURRENT_DATE AND status = 'IN_CONSULTATION'
        UNION ALL
        SELECT queue_number FROM walk_in_queue WHERE doctor_id = $1 AND queue_date = CURRENT_DATE AND status = 'IN_CONSULTATION'
      ) combined ORDER BY queue_number ASC LIMIT 1`,
      [actualDoctorId]
    );
    const debugInfo = { doctorId: actualDoctorId, walkInQueue: walkInQueue.rows, scheduledQueue: scheduledQueue.rows, nowServing: nowServing.rows.length > 0 ? `MS-${nowServing.rows[0].queue_number}` : null, timestamp: new Date().toISOString() };
    res.status(200).json(debugInfo);
  } catch (error: any) {
    console.error('Error in debug queue status:', error);
    res.status(500).json({ message: 'Failed to get debug info', error: error.message });
  }
};

export const callNextPatientWithConfirm = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const queue = await (queueService as any)["getDoctorQueue"].call(queueService, doctorId);
    const nextPatient = queue.find((p: any) => p.status === 'WAITING');
    if (!nextPatient) { return res.status(200).json({ message: 'No waiting patients' }); }
    await queueService.requestPatientConfirmation(nextPatient.id, nextPatient.queue_type);
    let patientUserId: string | null = null;
    if (nextPatient.patient_id) {
      const pr = await pool.query('SELECT user_id FROM patients WHERE id = $1', [nextPatient.patient_id]);
      if (pr.rows.length > 0) patientUserId = pr.rows[0].user_id;
    }
    if (patientUserId) {
      io.to(`queue:patient:${patientUserId}`).emit('queue:patient_call_confirm', { message: 'Your turn is next. Please confirm you are ready.', queueId: nextPatient.id, queueType: nextPatient.queue_type, timeoutSeconds: 120, queueNumber: `MS-${nextPatient.queue_number}` });
    }
    io.to(`queue:doctor:${doctorId}`).emit('queue:confirmation_pending', { queueId: nextPatient.id, patientName: nextPatient.patient_name, queueNumber: `MS-${nextPatient.queue_number}` });
    for (const patient of queue) {
      if (patient.patient_id) {
        const pr = await pool.query('SELECT user_id FROM patients WHERE id = $1', [patient.patient_id]);
        if (pr.rows.length > 0) {
          const uid = pr.rows[0].user_id;
          io.to(`queue:patient:${uid}`).emit('queue:patient_updated', { message: 'Queue updated' });
        }
      }
    }
    if (nextPatient.queue_type === 'walk_in') {
      setTimeout(async () => {
        try {
          const refreshed = await (queueService as any)["getDoctorQueue"].call(queueService, doctorId);
          const stillWaiting = refreshed.find((p: any) => p.id === nextPatient.id && p.status === 'WAITING');
          if (!stillWaiting) return;
          await queueService.moveUnconfirmedWalkInToEnd(nextPatient.id);
          const updated = await (queueService as any)["getDoctorQueue"].call(queueService, doctorId);
          io.to(`queue:doctor:${doctorId}`).emit('queue:updated', updated);
          for (const patient of updated) {
            if (patient.patient_id) {
              const pr = await pool.query('SELECT user_id FROM patients WHERE id = $1', [patient.patient_id]);
              if (pr.rows.length > 0) { const uid = pr.rows[0].user_id; io.to(`queue:patient:${uid}`).emit('queue:patient_updated', { message: 'Queue updated' }); }
            }
          }
        } catch (e) { console.error('Error handling no-confirm timeout:', e); }
      }, 120000);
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
    if (!queueId || !queueType) { return res.status(400).json({ message: 'queueId and queueType are required' }); }
    await queueService.confirmPatientAttendance(queueId, queueType);
    let doctorUserId: string | null = null;
    if (queueType === 'walk_in') {
      const r = await pool.query('SELECT d.user_id FROM walk_in_queue w JOIN doctors d ON w.doctor_id = d.id WHERE w.id = $1', [queueId]);
      if (r.rows.length > 0) doctorUserId = r.rows[0].user_id;
    } else {
      const r = await pool.query('SELECT d.user_id FROM queue q JOIN doctors d ON q.doctor_id = d.id WHERE q.id = $1', [queueId]);
      if (r.rows.length > 0) doctorUserId = r.rows[0].user_id;
    }
    if (doctorUserId) {
      const updatedQueue = await (queueService as any)["getDoctorQueue"].call(queueService, doctorUserId);
      io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', updatedQueue);
    }
    if (userId) { io.to(`queue:patient:${userId}`).emit('queue:patient_updated', { message: 'Confirmed attendance' }); }
    return res.status(200).json({ message: 'Attendance confirmed' });
  } catch (error: any) {
    console.error('Error confirming attendance:', error);
    return res.status(500).json({ message: 'Failed to confirm attendance', error: error.message });
  }
};

export const testQueueSystem = async (req: Request, res: Response) => {
  try {
    const connectionTest = await pool.query('SELECT NOW() as current_time');
    const tableTest = await pool.query(`SELECT table_name FROM information_schema.tables WHERE table_name = 'walk_in_queue'`);
    const structureTest = await pool.query(`SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'walk_in_queue' ORDER BY ordinal_position`);
    const functionTest = await pool.query(`SELECT routine_name FROM information_schema.routines WHERE routine_name = 'get_next_queue_number'`);
    const doctorsTest = await pool.query('SELECT COUNT(*) as doctor_count FROM doctors');
    const patientsTest = await pool.query('SELECT COUNT(*) as patient_count FROM patients');
    const currentQueueTest = await pool.query(`SELECT * FROM combined_queue_status WHERE queue_date = CURRENT_DATE ORDER BY doctor_id, queue_number`);
    res.status(200).json({ message: 'Queue system test completed', results: { connection: connectionTest.rows[0], tableExists: tableTest.rows.length > 0, tableStructure: structureTest.rows, functionExists: functionTest.rows.length > 0, dataCounts: { doctors: doctorsTest.rows[0].doctor_count, patients: patientsTest.rows[0].patient_count }, currentQueue: currentQueueTest.rows } });
  } catch (error: any) {
    console.error('Queue system test failed:', error);
    res.status(500).json({ message: 'Queue system test failed', error: error.message });
  }
};

export const testDoctorInfo = async (req: Request, res: Response) => {
  try {
    const allDoctorsResult = await pool.query(
      `SELECT d.id as doctor_id, u.first_name, u.last_name, s.name as specialization
       FROM doctors d
       JOIN users u ON d.user_id = u.id
       JOIN specializations s ON d.specialization_id = s.id
       ORDER BY u.first_name`
    );
    if (allDoctorsResult.rows.length > 0) {
      const firstDoctor = allDoctorsResult.rows[0];
      await pool.query(
        `SELECT u.first_name, u.last_name, s.name as specialization
         FROM doctors d
         JOIN users u ON d.user_id = u.id
         JOIN specializations s ON d.specialization_id = s.id
         WHERE d.id = $1`,
        [firstDoctor.doctor_id]
      );
    }
    const queueCheckResult = await pool.query(
      `SELECT wq.id, wq.doctor_id, wq.patient_id, wq.queue_number, wq.status, u.first_name as patient_first_name, u.last_name as patient_last_name
       FROM walk_in_queue wq
       JOIN patients p ON wq.patient_id = p.id
       JOIN users u ON p.user_id = u.id
       WHERE wq.queue_date = CURRENT_DATE
       ORDER BY wq.doctor_id, wq.queue_number`
    );
    res.status(200).json({ message: 'Doctor info test completed', results: { allDoctors: allDoctorsResult.rows, currentQueue: queueCheckResult.rows } });
  } catch (error: any) {
    console.error('Doctor info test failed:', error);
    res.status(500).json({ message: 'Doctor info test failed', error: error.message });
  }
};

export const testQueueStatusUpdate = async (req: Request, res: Response) => {
  try {
    const { doctorId, queueId, newStatus, queueType } = req.body;
    if (!doctorId || !queueId || !newStatus || !queueType) { return res.status(400).json({ message: 'Missing required parameters: doctorId, queueId, newStatus, queueType' }); }
    await queueModel.updateQueueStatus(queueId, newStatus, queueType);
    const updatedQueue = await queueService.getDoctorQueue(doctorId);
    const nowServingPatient = updatedQueue.find(p => p.status === 'IN_CONSULTATION');
    const nowServing = nowServingPatient ? `MS-${nowServingPatient.queue_number}` : null;
    io.emit('queue:global_update', { doctorId, message: 'Queue status updated (test)', nowServing, queueLength: updatedQueue.filter(p => p.status === 'WAITING').length, timestamp: new Date().toISOString() });
    for (const patient of updatedQueue) {
      if (patient.patient_id) {
        const patientResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [patient.patient_id]);
        if (patientResult.rows.length > 0) {
          const patientUserId = patientResult.rows[0].user_id;
          const peopleAhead = updatedQueue.filter(p => p.status === 'WAITING' && p.queue_number < patient.queue_number).length;
          io.to(`queue:patient:${patientUserId}`).emit('queue:patient_updated', { message: 'Queue status updated (test)', queueStatus: patient, nowServing, peopleAhead });
        }
      }
    }
    res.status(200).json({ message: 'Queue status update test completed', updatedQueue, nowServing });
  } catch (error: any) {
    console.error('Queue status update test failed:', error);
    res.status(500).json({ message: 'Queue status update test failed', error: error.message });
  }
};

export const testGlobalQueueUpdate = async (req: Request, res: Response) => {
  try {
    const { doctorId, nowServing } = req.body;
    if (!doctorId) { return res.status(400).json({ message: 'Missing required parameter: doctorId' }); }
    io.emit('queue:global_update', { doctorId, message: 'Global queue update test', nowServing: nowServing || null, queueLength: 0, timestamp: new Date().toISOString() });
    res.status(200).json({ message: 'Global queue update test completed', nowServing: nowServing || null });
  } catch (error: any) {
    console.error('Global queue update test failed:', error);
    res.status(500).json({ message: 'Global queue update test failed', error: error.message });
  }
};


