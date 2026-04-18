import React from 'react';
import { Clock, PlayCircle, CheckCircle } from 'lucide-react';

export type AppointmentStatus = 
  | 'APPROVED' 
  | 'PENDING' 
  | 'SCHEDULED' 
  | 'RESCHEDULED' 
  | 'READY' 
  | 'IN_PROGRESS' 
  | 'SERVING' 
  | 'COMPLETED' 
  | 'CANCELLED' 
  | 'NO_SHOW';

export interface PatientRecord {
  id: string;
  name: string;
  age: number;
  gender: string;
  bloodType: string;
  phone: string;
  email: string;
  lastVisit: string;
  allergies: string[];
}

export interface DoctorAppointment {
  id: string;
  patientId: string;
  patientName: string;
  date: string;
  time: string;
  status: AppointmentStatus;
  reason: string;
  type: 'VIRTUAL' | 'IN_PERSON';
  patientInfo: PatientRecord;
}

export const STATUS_UI_CONFIG: Record<AppointmentStatus, { label: string, color: string, bg: string, icon: React.ReactNode }> = {
  APPROVED: { label: 'Approved', color: '#3b82f6', bg: 'rgba(59,130,246,0.12)', icon: React.createElement(Clock, { size: 14 }) },
  PENDING: { label: 'Pending', color: '#94a3b8', bg: 'rgba(148,163,184,0.12)', icon: React.createElement(Clock, { size: 14 }) },
  SCHEDULED: { label: 'Scheduled', color: '#6366f1', bg: 'rgba(99,102,241,0.12)', icon: React.createElement(Clock, { size: 14 }) },
  RESCHEDULED: { label: 'Rescheduled', color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)', icon: React.createElement(Clock, { size: 14 }) },
  READY: { label: 'Ready', color: '#10b981', bg: 'rgba(16,185,129,0.12)', icon: React.createElement(CheckCircle, { size: 14 }) },
  IN_PROGRESS: { label: 'In Progress', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', icon: React.createElement(PlayCircle, { size: 14 }) },
  SERVING: { label: 'Serving', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', icon: React.createElement(PlayCircle, { size: 14 }) },
  COMPLETED: { label: 'Completed', color: '#10b981', bg: 'rgba(16,185,129,0.12)', icon: React.createElement(CheckCircle, { size: 14 }) },
  CANCELLED: { label: 'Cancelled', color: '#ef4444', bg: 'rgba(239,68,68,0.12)', icon: React.createElement(CheckCircle, { size: 14 }) },
  NO_SHOW: { label: 'No Show', color: '#64748b', bg: 'rgba(100,116,139,0.12)', icon: React.createElement(Clock, { size: 14 }) },
};

const today = new Date().toISOString().split('T')[0];

export const MOCK_DOCTOR_APPOINTMENTS: DoctorAppointment[] = [
  {
    id: '1',
    patientId: 'P001',
    patientName: 'Juan Dela Cruz',
    date: today,
    time: '09:00 AM',
    status: 'COMPLETED',
    reason: 'Routine checkup and blood pressure monitoring.',
    type: 'IN_PERSON',
    patientInfo: {
      id: 'P001',
      name: 'Juan Dela Cruz',
      age: 45,
      gender: 'Male',
      bloodType: 'O+',
      lastVisit: '2026-03-12',
      allergies: ['Penicillin']
    }
  },
  {
    id: '2',
    patientId: 'P002',
    patientName: 'Maria Clara',
    date: today,
    time: '10:30 AM',
    status: 'IN_PROGRESS',
    reason: 'Follow-up on diabetic management.',
    type: 'IN_PERSON',
    patientInfo: {
      id: 'P002',
      name: 'Maria Clara',
      age: 38,
      gender: 'Female',
      bloodType: 'A-',
      lastVisit: '2026-03-25',
      allergies: ['None']
    }
  },
  {
    id: '3',
    patientId: 'P003',
    patientName: 'Crisostomo Ibarra',
    date: today,
    time: '11:15 AM',
    status: 'APPROVED',
    reason: 'Persistent seasonal allergies and mild rasher.',
    type: 'VIRTUAL',
    patientInfo: {
      id: 'P003',
      name: 'Crisostomo Ibarra',
      age: 29,
      gender: 'Male',
      bloodType: 'B+',
      lastVisit: '2026-02-10',
      allergies: ['Peanuts', 'Dust']
    }
  },
  {
    id: '4',
    patientId: 'P004',
    patientName: 'Padre Damaso',
    date: today,
    time: '02:00 PM',
    status: 'APPROVED',
    reason: 'Post-operative scan review.',
    type: 'IN_PERSON',
    patientInfo: {
      id: 'P004',
      name: 'Padre Damaso',
      age: 62,
      gender: 'Male',
      bloodType: 'AB+',
      lastVisit: '2026-04-01',
      allergies: ['None']
    }
  },
  {
    id: '5',
    patientId: 'P005',
    patientName: 'Sisa Santos',
    date: today,
    time: '03:45 PM',
    status: 'APPROVED',
    reason: 'Anxiety and stress-related fatigue consultation.',
    type: 'VIRTUAL',
    patientInfo: {
      id: 'P005',
      name: 'Sisa Santos',
      age: 34,
      gender: 'Female',
      bloodType: 'O-',
      lastVisit: '2026-01-15',
      allergies: ['None']
    }
  }
];
