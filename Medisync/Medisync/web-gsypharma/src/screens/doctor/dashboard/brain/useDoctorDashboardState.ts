import { useState, useMemo, useEffect } from 'react';
import api from '../../../../api';

export const useDoctorDashboardState = () => {
  const [greeting, setGreeting] = useState('Good morning');
  const [doctor, setDoctor] = useState({
    firstName: '',
    lastName: '',
    title: 'Dr.',
    specialization: 'General Practice',
  });
  
  const [stats, setStats] = useState({
    totalAppointments: 0,
    waitingPatients: 0,
    queueDone: 0,
    completed: 0,
  });

  const [currentConsultation, setCurrentConsultation] = useState({
    active: false,
    queueNumber: '',
    patientName: '',
    age: 0,
    gender: '',
    reason: '',
    status: '',
    startTime: '',
    duration: '0 mins',
    id: null
  });

  const [appointments, setAppointments] = useState([]);
  const [pendingQueue, setPendingQueue] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  // Initialize doctor info from localStorage
  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const user = JSON.parse(userData);
      setDoctor({
        firstName: user.first_name || '',
        lastName: user.last_name || '',
        title: 'Dr.',
        specialization: user.specialization || 'Clinical'
      });
    }

    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 18) setGreeting('Good afternoon');
    else setGreeting('Good evening');
  }, []);

  const fetchData = async () => {
    try {
      // 1. Fetch Stats
      const statsRes = await api.get('/doctor/appointments/stats');
      console.log('📊 Doctor Stats API Response:', statsRes.data);
      setStats({
        totalAppointments: statsRes.data.todayCount || 0,
        waitingPatients: statsRes.data.pending || 0,
        queueDone: statsRes.data.queueDone || 0,
        completed: statsRes.data.completed || 0,
      });

      // 2. Fetch Today's Appointments
      const apptsRes = await api.get('/doctor/appointments/today');
      const mappedAppts = (apptsRes.data.appointments || []).map((a: any) => ({
        id: a.id,
        time: a.appointmentTime || 'TBD',
        patientName: `${a.patient.firstName} ${a.patient.lastName}`,
        reason: a.reasonForVisit,
        status: a.status
      }));
      setAppointments(mappedAppts);

      // 3. Fetch Queue
      const queueRes = await api.get('/doctor/queue');
      const serving = queueRes.data.find((q: any) => q.status === 'SERVING');
      const waiting = queueRes.data.filter((q: any) => q.status !== 'SERVING' && q.status !== 'DONE');

      if (serving) {
        // Calculate duration
        const start = new Date(serving.consultation_start_time);
        const now = new Date();
        const diff = Math.floor((now.getTime() - start.getTime()) / 60000);

        setCurrentConsultation({
          active: true,
          id: serving.id,
          queueNumber: serving.queue_number,
          patientName: serving.patient_name,
          age: serving.patient?.dateOfBirth ? (new Date().getFullYear() - new Date(serving.patient.dateOfBirth).getFullYear()) : 0,
          gender: serving.patient?.gender || 'N/A',
          reason: serving.reason_for_visit,
          status: 'SERVING',
          startTime: new Date(serving.consultation_start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          duration: `${diff} mins`
        });
      } else {
        setCurrentConsultation(prev => ({ ...prev, active: false }));
      }

      setPendingQueue(waiting.map((w: any) => ({
        id: w.id,
        queueNumber: w.queue_number,
        patientName: w.patient_name,
        waitTime: 'TBD',
        status: w.status
      })));

      // 4. Generate Activity (Dynamic logs based on data)
      const logs = [];
      if (serving) logs.push({ id: `serv-${serving.id}`, label: `Now serving: ${serving.patient_name}`, time: 'Live', type: 'checkin' });
      mappedAppts.filter(a => a.status === 'APPROVED').forEach(a => {
        logs.push({ id: `app-${a.id}`, label: `Confirmed: ${a.patientName}`, time: a.time, type: 'vitals' });
      });
      setActivity(logs.slice(0, 5));

    } catch (error) {
      console.error('Error fetching doctor dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, []);

  const handleStartConsultation = async (queueId: string) => {
    try {
      await api.post(`/doctor/queue/${queueId}/start-serving`);
      fetchData();
    } catch (err) {
      console.error('Failed to start consultation:', err);
    }
  };

  const handleEndConsultation = async () => {
    if (!currentConsultation.id) return;
    try {
      await api.post(`/doctor/queue/${currentConsultation.id}/mark-done`);
      fetchData();
    } catch (err) {
      console.error('Failed to end consultation:', err);
    }
  };

  const handleCallNext = async () => {
    if (pendingQueue.length === 0) return;
    const nextPatient = pendingQueue[0];
    await handleStartConsultation(nextPatient.id);
  };

  return {
    doctor,
    greeting,
    currentDate: new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
    stats,
    currentConsultation,
    appointments,
    pendingQueue,
    activity,
    loading,
    
    // Handlers
    handleStartConsultation,
    handleCallNext,
    handleEndConsultation,
    handleOpenRecord: (patientName: string) => console.log('Open record:', patientName),
    handleViewAllAppointments: () => console.log('View all appointments'),
  };
};
