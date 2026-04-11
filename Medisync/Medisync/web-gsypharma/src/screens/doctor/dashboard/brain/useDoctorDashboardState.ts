import { useState, useMemo, useEffect } from 'react';

// Mock Data
const MOCK_DOCTOR = {
  firstName: 'Sarah',
  lastName: 'Jenkins',
  title: 'Dr.',
  specialization: 'Cardiologist',
};

const MOCK_STATS = {
  totalAppointments: 12,
  waitingPatients: 4,
  inProgress: 1,
  completed: 5,
};

const MOCK_CURRENT_CONSULTATION = {
  active: true,
  queueNumber: 'A-021',
  patientName: 'Emma Watson',
  age: 32,
  gender: 'Female',
  reason: 'Follow-up on ECG results',
  status: 'SERVING',
  startTime: '09:45 AM',
  duration: '15 mins',
};

const MOCK_TODAYS_APPOINTMENTS = [
  { id: 1, time: '10:30 AM', patientName: 'Michael Chen', reason: 'Routine Checkup', status: 'WAITING' },
  { id: 2, time: '11:00 AM', patientName: 'James Miller', reason: 'Blood pressure review', status: 'UPCOMING' },
  { id: 3, time: '11:30 AM', patientName: 'Olivia Davis', reason: 'Prescription refill', status: 'UPCOMING' },
];

const MOCK_PENDING_QUEUE = [
  { queueNumber: 'A-022', patientName: 'Lucas Brown', waitTime: '10 mins', status: 'WAITING' },
  { queueNumber: 'A-023', patientName: 'Sophia Wilson', waitTime: '25 mins', status: 'WAITING' },
];

const MOCK_RECENT_ACTIVITY = [
  { id: 1, label: 'Emma Watson checked in via Kiosk', time: '09:40 AM', type: 'checkin' },
  { id: 2, label: 'Vitals recorded for Lucas Brown', time: '09:35 AM', type: 'vitals' },
  { id: 3, label: 'Completed consultation: Robert Taylor', time: '09:15 AM', type: 'completion' },
];

export const useDoctorDashboardState = () => {
  const [greeting, setGreeting] = useState('Good morning');
  
  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 18) setGreeting('Good afternoon');
    else setGreeting('Good evening');
  }, []);

  return {
    doctor: MOCK_DOCTOR,
    greeting,
    currentDate: new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
    stats: MOCK_STATS,
    currentConsultation: MOCK_CURRENT_CONSULTATION,
    appointments: MOCK_TODAYS_APPOINTMENTS,
    pendingQueue: MOCK_PENDING_QUEUE,
    activity: MOCK_RECENT_ACTIVITY,
    
    // Handlers
    handleStartConsultation: () => console.log('Start consultation'),
    handleEndConsultation: () => console.log('End consultation'),
    handleOpenRecord: (patientName: string) => console.log('Open record:', patientName),
    handleViewAllAppointments: () => console.log('View all appointments'),
  };
};
