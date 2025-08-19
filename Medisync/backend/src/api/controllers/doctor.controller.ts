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
