import { Request, Response } from 'express';
import * as patientService from '../services/patient.service';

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
    const { doctorUserId, appointmentDate, appointmentTime, reasonForVisit } = req.body || {};
    if (!doctorUserId || !appointmentDate || !appointmentTime) {
      return res.status(400).json({ message: 'doctorUserId, appointmentDate, and appointmentTime are required' });
    }
    const created = await patientService.bookPatientAppointment(
      patientUserId,
      doctorUserId,
      appointmentDate,
      appointmentTime,
      reasonForVisit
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
