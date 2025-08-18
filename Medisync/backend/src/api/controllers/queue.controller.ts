import { Request, Response } from 'express';
import * as queueService from '../services/queue.service';
import { io } from '../../server';

export const getDoctorQueue = async (req: Request, res: Response) => {
  try {
    // In a real app, you'd get the doctorId from the authenticated user (req.user)
    const { doctorId } = req.params;
    const queue = await queueService.getDoctorQueue(doctorId);
    res.status(200).json(queue);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch queue', error: error.message });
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