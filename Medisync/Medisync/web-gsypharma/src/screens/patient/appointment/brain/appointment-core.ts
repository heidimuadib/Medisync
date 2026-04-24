export interface Appointment {
  id: string;
  doctorName: string;
  specialization: string;
  doctorAvatar?: string;
  date: string;
  time: string;
  status: 'PENDING' | 'APPROVED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  reason?: string;
  notes?: string;
  type: 'VIRTUAL' | 'IN_PERSON';
}

export interface Doctor {
  id: string;
  name: string;
  specialization: string;
  available: boolean;
  avatar: string;
  rating: number;
  reviews: number;
  location: string;
  nextSlot: string;
  bio: string;
}

export const STATUS_CONFIG: Record<string, { label: string, color: string, bg: string }> = {
  PENDING: { label: 'Pending', color: '#f59e0b', bg: 'rgba(245,158,11,0.08)' },
  APPROVED: { label: 'Approved', color: '#3b82f6', bg: 'rgba(59,130,246,0.08)' },
  COMPLETED: { label: 'Completed', color: '#10b981', bg: 'rgba(16,185,129,0.08)' },
  CANCELLED: { label: 'Cancelled', color: '#ef4444', bg: 'rgba(239,68,68,0.08)' },
  NO_SHOW: { label: 'No Show', color: '#64748b', bg: 'rgba(100,116,139,0.08)' },
};

export const MOCK_APPOINTMENTS: Appointment[] = [
  {
    id: '1',
    doctorName: 'Dr. Sarah Wilson',
    specialization: 'Cardiologist',
    date: '2026-04-15',
    time: '10:30 AM',
    status: 'APPROVED',
    reason: 'Regular heart checkup',
    type: 'IN_PERSON'
  },
  {
    id: '2',
    doctorName: 'Dr. James Miller',
    specialization: 'General Physician',
    date: '2026-04-20',
    time: '02:00 PM',
    status: 'PENDING',
    reason: 'Follow-up on blood results',
    type: 'VIRTUAL'
  },
  {
    id: '3',
    doctorName: 'Dr. Michael Chen',
    specialization: 'Dermatologist',
    date: '2026-04-10',
    time: '11:15 AM',
    status: 'COMPLETED',
    reason: 'Skin allergy consultation',
    type: 'IN_PERSON'
  },
  {
    id: '101',
    doctorName: 'Dr. Sarah Wilson',
    specialization: 'Cardiologist',
    date: '2026-03-28',
    time: '09:00 AM',
    status: 'COMPLETED',
    type: 'IN_PERSON'
  },
  {
    id: '102',
    doctorName: 'Dr. James Miller',
    specialization: 'General Physician',
    date: '2026-03-12',
    time: '10:30 AM',
    status: 'CANCELLED',
    type: 'VIRTUAL'
  }
];

export const MOCK_DOCTORS: Doctor[] = [
  { 
    id: '1', 
    name: 'Dr. Sarah Wilson', 
    specialization: 'Cardiologist', 
    available: true,
    avatar: 'https://i.pravatar.cc/150?u=1',
    rating: 4.9,
    reviews: 174,
    location: 'Main Medical Center, Wing A',
    nextSlot: 'Today, 10:30 AM',
    bio: 'Renowned cardiologist with 15+ years of experience in cardiovascular health and preventative medicine.'
  },
  { 
    id: '2', 
    name: 'Dr. James Miller', 
    specialization: 'General Physician', 
    available: true,
    avatar: 'https://i.pravatar.cc/150?u=2',
    rating: 4.7,
    reviews: 89,
    location: 'North Clinic, Room 204',
    nextSlot: 'Tomorrow, 02:00 PM',
    bio: 'Dedicated general practitioner focused on family medicine and holistic wellness.'
  },
  { 
    id: '3', 
    name: 'Dr. Michael Chen', 
    specialization: 'Dermatologist', 
    available: false,
    avatar: 'https://i.pravatar.cc/150?u=3',
    rating: 4.8,
    reviews: 210,
    location: 'GSY Pharma Specialized Center',
    nextSlot: 'Mon, Apr 13',
    bio: 'Expert in clinical dermatology and advanced skin treatments for all ages.'
  },
  { 
    id: '4', 
    name: 'Dr. Emily Brown', 
    specialization: 'Neurologist', 
    available: true,
    avatar: 'https://i.pravatar.cc/150?u=4',
    rating: 4.9,
    reviews: 56,
    location: 'Main Medical Center, Wing B',
    nextSlot: 'Today, 04:30 PM',
    bio: 'Board-certified neurologist specializing in headache disorders and neurodegenerative diseases.'
  },
  { 
    id: '5', 
    name: 'Dr. Robert Isaac', 
    specialization: 'Pediatrician', 
    available: true,
    avatar: 'https://i.pravatar.cc/150?u=5',
    rating: 4.9,
    reviews: 312,
    location: 'Kids Health Wing',
    nextSlot: 'Today, 03:00 PM',
    bio: 'Compassionate pediatrician focused on comprehensive child development and acute care.'
  },
  { 
    id: '6', 
    name: 'Dr. Sophia Lee', 
    specialization: 'Cardiologist', 
    available: true,
    avatar: 'https://i.pravatar.cc/150?u=6',
    rating: 4.8,
    reviews: 167,
    location: 'Cardio Suite 101',
    nextSlot: 'Wed, Apr 15',
    bio: 'Specializing in preventative cardiology and women heart health with a focus on non-invasive testing.'
  },
];

export const SPECIALTIES = ['All', 'Cardiologist', 'General Physician', 'Dermatologist', 'Neurologist', 'Pediatrician'];
