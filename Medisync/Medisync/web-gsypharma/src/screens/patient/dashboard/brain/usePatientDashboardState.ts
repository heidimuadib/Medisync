import { useState, useMemo, useEffect } from 'react';

// Mock Data
const MOCK_USER = {
  firstName: 'John',
  lastName: 'Doe',
};

const MOCK_QUEUE = {
  active: true,
  queueNumber: 'A-024',
  status: 'WAITING',
  doctorName: 'Dr. Sarah Jenkins',
  specialization: 'Cardiologist',
  estimatedWait: 25,
  patientsAhead: 3,
  nowServing: 'A-021',
};

const MOCK_APPOINTMENT = {
  id: 'APT-101',
  doctorName: 'Dr. Michael Chen',
  specialization: 'Dermatologist',
  date: 'Tomorrow, Oct 24',
  time: '10:30 AM',
  status: 'UPCOMING',
};

const MOCK_MESSAGES = [
  { id: 1, sender: 'Dr. Sarah Jenkins', preview: 'Your test results look great. No further action needed.', unread: true, time: '2h ago' },
  { id: 2, sender: 'Pharmacy', preview: 'Your prescription is ready for pickup.', unread: false, time: 'Yesterday' },
];

const MOCK_ACTIONS = [
  { id: 1, label: 'Queue Joined', date: 'Today, 08:30 AM', type: 'queue' },
  { id: 2, label: 'Appointment Approved', date: 'Yesterday, 02:15 PM', type: 'appointment' },
  { id: 3, label: 'Prescription Refilled', date: 'Oct 20, 11:00 AM', type: 'system' },
];

export const usePatientDashboardState = () => {
  const [greeting, setGreeting] = useState('Good morning');
  
  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 18) setGreeting('Good afternoon');
    else setGreeting('Good evening');
  }, []);

  const stats = useMemo(() => ({
    unreadMessages: MOCK_MESSAGES.filter(m => m.unread).length,
    activeQueue: !!MOCK_QUEUE.active,
    hasUpcomingAppointment: !!MOCK_APPOINTMENT,
  }), []);

  return {
    user: MOCK_USER,
    greeting,
    currentDate: new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
    queue: MOCK_QUEUE,
    nextAppointment: MOCK_APPOINTMENT,
    messages: MOCK_MESSAGES,
    activities: MOCK_ACTIONS,
    stats,
    handleJoinQueue: () => console.log('Join Queue'),
    handleBookAppointment: () => console.log('Book Appointment'),
    handleViewMessages: () => console.log('View Messages'),
    handleViewProfile: () => console.log('View Profile'),
  };
};
