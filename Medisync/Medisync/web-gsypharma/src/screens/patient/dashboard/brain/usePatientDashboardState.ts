import { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../../../api'; 

export const usePatientDashboardState = () => {
  const [greeting, setGreeting] = useState('Good morning');
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Real Data State
  const [queue, setQueue] = useState<any>(null);
  const [nextAppointment, setNextAppointment] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [stats, setStats] = useState({
    unreadMessages: 0,
    activeQueue: false,
    hasUpcomingAppointment: false,
  });

  // Load user data from localStorage (Matching web auth pattern)
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        setUser({ firstName: 'Patient' });
      }
    } else {
      setUser({ firstName: 'Guest' });
    }
  }, []);

  // Update greeting based on time of day
  useEffect(() => {
    const updateGreeting = () => {
      const hour = new Date().getHours();
      if (hour < 12) setGreeting('Good morning');
      else if (hour < 18) setGreeting('Good afternoon');
      else setGreeting('Good evening');
    };
    updateGreeting();
    const interval = setInterval(updateGreeting, 60000); 
    return () => clearInterval(interval);
  }, []);

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      // 1. Fetch Queue Status
      const queueRes = await api.get('/queue/patient/status').catch(() => ({ data: null }));
      
      // 2. Fetch Appointments
      const aptRes = await api.get('/patient/appointments', {
        params: { showUpcoming: true }
      }).catch(() => ({ data: { appointments: [] } }));

      // 3. Fetch Notifications/Activities (Refocused on Queue/Appointments)
      // Note: Since no global notifications endpoint exists, we derive from active state
      const derivedNotifications = [];

      // Process Queue
      if (queueRes?.data?.joined) {
        setQueue({
          active: true,
          status: queueRes.data.status,
          queueNumber: queueRes.data.queueNumber,
          doctorName: `Dr. ${queueRes.data.doctor_first_name || ''} ${queueRes.data.doctor_last_name || ''}`,
          specialization: queueRes.data.specialization || 'General Practitioner',
          estimatedWait: queueRes.data.etaMinutes || 0,
          peopleAhead: queueRes.data.peopleAhead || 0,
        });

        // Add contextual notification
        derivedNotifications.push({
          id: 'q-live',
          sender: 'Queue Update',
          preview: `You are #${queueRes.data.queueNumber} in Dr. ${queueRes.data.doctor_last_name || ''}'s queue.`,
          unread: true,
          time: 'Live',
          type: 'queue'
        });
      } else {
        setQueue(null);
      }

      // Process Appointments
      const upcoming = (aptRes?.data?.appointments || []).sort((a: any, b: any) => 
        new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime()
      );
      
      if (upcoming.length > 0) {
        const next = upcoming[0];
        setNextAppointment({
          ...next,
          doctorName: `Dr. ${next.doctor_first_name || ''} ${next.doctor_last_name || ''}`,
          specialization: next.doctor?.specialization || 'General Physician',
          date: new Date(next.appointmentDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          time: 'Scheduled',
        });

        // Add contextual notification
        derivedNotifications.push({
          id: 'appt-next',
          sender: 'Upcoming Appointment',
          preview: `Reservation with Dr. ${next.doctor_last_name || ''} confirmed.`,
          unread: false,
          time: new Date(next.appointmentDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          type: 'appointment'
        });
      } else {
        setNextAppointment(null);
      }

      setMessages(derivedNotifications);

      // Update Stats
      setStats({
        unreadMessages: derivedNotifications.filter(n => n.unread).length,
        activeQueue: queueRes?.data?.joined || false,
        hasUpcomingAppointment: upcoming.length > 0,
      });

    } catch (error) {
      console.error('[Dashboard State] Failed to fetch real data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    // Poll every 30 seconds like mobile
    const poll = setInterval(() => fetchData(true), 30000);
    return () => clearInterval(poll);
  }, [fetchData]);

  const navigate = useNavigate();

  return {
    user,
    greeting,
    currentDate: new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
    queue,
    nextAppointment,
    messages,
    stats,
    loading,
    refreshDashboard: fetchData,
    handleJoinQueue: () => navigate('/patient/queue'),
    handleBookAppointment: () => navigate('/patient/appointments'),
    handleViewAppointment: () => navigate('/patient/appointments'),
    handleViewMessages: () => navigate('/patient/messages'),
    handleViewProfile: () => navigate('/patient/profile'),
    // The bell opens the notifications popover (handled in the UI);
    // there is no separate notifications screen to navigate to.
    handleNotifications: () => {},
  };
};
