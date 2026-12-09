import { useState, useMemo, useEffect } from 'react';
import { api } from '../../../../api';
import { type Appointment, type Doctor, formatAppointmentTime } from './appointment-core';

export const useAppointmentState = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0, pending: 0, approved: 0, completed: 0, cancelled: 0
  });
  const [toast, setToast] = useState({ open: false, message: '', severity: 'info' as 'info' | 'success' | 'error' | 'warning' });
  const [viewMode, setViewMode] = useState<'cards' | 'calendar'>('cards');
  const [activeTab, setActiveTab] = useState(0); // 0: Upcoming, 1: Past
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);

  // Filter State
  const [filterMonth, setFilterMonth] = useState<number | 'all'>(new Date().getMonth());
  const [filterYear, setFilterYear] = useState<number>(new Date().getFullYear());

  // Booking Modal State
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingStep, setBookingStep] = useState(0);
  const [bookingForm, setBookingForm] = useState({
    doctorId: '',
    date: '',
    time: '',
    reason: '',
  });
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    open: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // Preview State
  const [previewDoctor, setPreviewDoctor] = useState<Doctor | null>(null);

  // Calendar State
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDayDetail, setSelectedDayDetail] = useState<Appointment[] | null>(null);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);

  // Sync currentDate with filters if not 'all'
  useEffect(() => {
    if (filterMonth !== 'all') {
      setCurrentDate(new Date(filterYear, Number(filterMonth), 1));
    }
  }, [filterMonth, filterYear]);

  // Reset selectedStatus when switching to calendar view to show 'All'
  useEffect(() => {
    if (viewMode === 'calendar') {
      setSelectedStatus(null);
    }
  }, [viewMode]);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/patient/appointments', {
        params: {
          showUpcoming: true,
          showPast: true
        }
      });
      
      const mapped = res.data.appointments.map((a: any) => ({
        id: a.id,
        doctorName: `Dr. ${a.doctor_first_name} ${a.doctor_last_name}`,
        specialization: a.doctor?.specialization || 'General Physician',
        doctorAvatar: a.doctor?.profile_picture_url,
        date: a.appointmentDate,
        // The API returns no separate time: only show a time when the
        // datetime actually carries one, never a placeholder word.
        time: formatAppointmentTime(a.appointmentDate),
        status: a.status.toUpperCase(),
        reason: a.reasonForVisit,
        type: 'IN_PERSON'
      }));

      setAppointments(mapped);
      
      // Map stats from backend if available
      if (res.data.stats) {
        setStats({
          total: res.data.stats.total || 0,
          pending: res.data.stats.pending || 0,
          approved: res.data.stats.approved || 0,
          completed: res.data.stats.completed || 0,
          cancelled: (res.data.stats.cancelled || 0) + (res.data.stats.rejected || 0)
        });
      }
    } catch (error) {
      console.error('Failed to fetch patient appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDoctors = async () => {
    try {
      const res = await api.get('/patient/doctors');
      const mappedDocs = (res.data.doctors || []).map((d: any) => ({
        id: d.id,
        userId: d.userId,
        name: `Dr. ${d.firstName} ${d.lastName}`,
        specialization: d.specialization || 'General Physician',
        available: d.isAvailable !== false,
        avatar: d.profilePictureUrl || '',
        // Only what the API returns — no invented rating, review count,
        // location, next slot, or bio.
        location: d.clinic || '',
        bio: d.bio || ''
      }));
      setDoctors(mappedDocs);
    } catch (error) {
      console.error('Failed to fetch doctors:', error);
    }
  };

  useEffect(() => {
    fetchAppointments();
    fetchDoctors();
  }, []);

  // --- Filtering ---
  const filteredAppointments = useMemo(() => {
    return appointments.filter(a => {
      const d = new Date(a.date);
      const isPast = d < new Date();
      const isRecentOrActive = ['PENDING', 'APPROVED'].includes(a.status);
      const matchesActiveTab = activeTab === 0 ? (isRecentOrActive || !isPast) : (isPast && !isRecentOrActive);
      const matchesStatus = !selectedStatus || a.status === selectedStatus;
      
      const matchesMonth = filterMonth === 'all' || d.getMonth() === filterMonth;
      const matchesYear = d.getFullYear() === filterYear;

      return matchesActiveTab && matchesStatus && matchesMonth && matchesYear;
    });
  }, [appointments, activeTab, selectedStatus, filterMonth, filterYear]);

  const handleBookingOpen = () => setBookingOpen(true);
  const handleBookingClose = () => {
    setBookingOpen(false);
    setBookingStep(0);
    setBookingForm({ doctorId: '', date: '', time: '', reason: '' });
    setRescheduleId(null);
  };

  const handleNextStep = () => setBookingStep(prev => prev + 1);
  const handleBackStep = () => setBookingStep(prev => prev - 1);

  const handleBookAppointment = async (formData: any) => {
    try {
      const doc = doctors.find(d => d.id === formData.doctorId);
      if (!doc) throw new Error('Selected doctor information is missing.');

      const payload = {
        doctorUserId: (doc as any).userId,
        appointmentDate: formData.date,
        reasonForVisit: formData.reason || 'General consultation',
        newDate: formData.date // For reschedule patch
      };
      
      if (rescheduleId) {
        // Quick check if date is actually changing
        const originalApt = appointments.find(a => a.id === rescheduleId);
        if (originalApt && originalApt.date === formData.date) {
            setToast({ open: true, message: 'This is already your current appointment date.', severity: 'warning' });
            return;
        }
        
        await api.patch(`/patient/appointments/${rescheduleId}`, payload);
        setToast({ open: true, message: 'Appointment rescheduled successfully!', severity: 'success' });
      } else {
        await api.post('/patient/appointments', payload);
        setToast({ open: true, message: 'Appointment successfully requested!', severity: 'success' });
      }

      handleBookingClose();
      fetchAppointments();
    } catch (error: any) {
      console.error('Action failed details:', error.response?.data);
      const serverMsg = error?.response?.data?.message || error?.response?.data;
      const errMsg = typeof serverMsg === 'string' ? serverMsg : (error.message || 'Action failed. Please try again.');
      
      setToast({ 
        open: true, 
        message: errMsg, 
        severity: 'error' 
      });
    }
  };

  const handleCancelAppointment = async (id: string) => {
    setConfirmDialog({
      open: true,
      title: 'Withdraw Request?',
      message: 'Are you sure you want to withdraw this clinical encounter? This action cannot be undone once confirmed.',
      onConfirm: async () => {
        try {
          await api.delete(`/patient/appointments/${id}`);
          setToast({ open: true, message: 'Appointment withdrawn successfully.', severity: 'success' });
          setSelectedAppointment(null);
          fetchAppointments();
        } catch (error: any) {
          console.error('Cancellation failed:', error);
          setToast({ open: true, message: 'Failed to withdraw appointment.', severity: 'error' });
        }
      }
    });
  };

  const handleRescheduleInit = (id: string) => {
    const apt = appointments.find(a => a.id === id);
    if (!apt) return;

    // Find doctor id from doctor name/spec or stored ID
    // Note: Our Appointment interface needs to store the doctorId (UUID)
    // For now we'll match by name if possible, but better to have id.
    // Let's assume the appointment object has doctorId or we can find it.
    const doc = doctors.find(d => d.name === apt.doctorName);
    
    setBookingForm({
      doctorId: doc?.id || '',
      date: apt.date,
      reason: apt.reason || '',
      time: ''
    });
    setRescheduleId(id);
    setSelectedAppointment(null);
    setBookingStep(1); // Jump to date selection
    setBookingOpen(true);
  };

  return {
    viewMode, setViewMode,
    activeTab, setActiveTab,
    selectedStatus, setSelectedStatus,
    filterMonth, setFilterMonth,
    filterYear, setFilterYear,
    currentDate, setCurrentDate,
    selectedDayDetail, setSelectedDayDetail,
    stats,
    filteredAppointments,
    appointments,
    bookingOpen, handleBookingOpen, handleBookingClose,
    bookingStep, setBookingStep, handleNextStep, handleBackStep,
    bookingForm, setBookingForm,
    previewDoctor, setPreviewDoctor,
    handleBookAppointment,
    handleCancelAppointment,
    handleRescheduleInit,
    loading,
    doctors,
    toast, setToast,
    selectedAppointment, setSelectedAppointment,
    rescheduleId,
    confirmDialog, setConfirmDialog
  };
};
