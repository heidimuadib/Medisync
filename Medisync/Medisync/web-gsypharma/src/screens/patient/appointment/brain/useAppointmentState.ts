import { useState, useMemo, useEffect } from 'react';
import { MOCK_APPOINTMENTS, MOCK_DOCTORS, type Appointment, type Doctor } from './appointment-core';

export const useAppointmentState = () => {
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

  // Preview State
  const [previewDoctor, setPreviewDoctor] = useState<Doctor | null>(null);

  // Calendar State
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDayDetail, setSelectedDayDetail] = useState<Appointment[] | null>(null);

  // Sync currentDate with filters if not 'all'
  useEffect(() => {
    if (filterMonth !== 'all') {
      setCurrentDate(new Date(filterYear, filterMonth, 1));
    }
  }, [filterMonth, filterYear]);

  // --- Filtering ---
  const filteredAppointments = useMemo(() => {
    return MOCK_APPOINTMENTS.filter(a => {
      const d = new Date(a.date);
      const isPast = d < new Date();
      const isRecentOrActive = ['PENDING', 'APPROVED'].includes(a.status);
      const matchesActiveTab = activeTab === 0 ? isRecentOrActive : !isRecentOrActive;
      const matchesStatus = !selectedStatus || a.status === selectedStatus;
      
      const matchesMonth = filterMonth === 'all' || d.getMonth() === filterMonth;
      const matchesYear = d.getFullYear() === filterYear;

      return matchesActiveTab && matchesStatus && matchesMonth && matchesYear;
    });
  }, [activeTab, selectedStatus, filterMonth, filterYear]);

  const stats = useMemo(() => {
    const periodAppts = MOCK_APPOINTMENTS.filter(a => {
      const d = new Date(a.date);
      const matchesMonth = filterMonth === 'all' || d.getMonth() === filterMonth;
      const matchesYear = d.getFullYear() === filterYear;
      return matchesMonth && matchesYear;
    });

    return {
      total: periodAppts.length,
      pending: periodAppts.filter(a => a.status === 'PENDING').length,
      approved: periodAppts.filter(a => a.status === 'APPROVED').length,
      completed: periodAppts.filter(a => a.status === 'COMPLETED').length,
      cancelled: periodAppts.filter(a => a.status === 'CANCELLED' || a.status === 'NO_SHOW').length,
    };
  }, [filterMonth, filterYear]);

  const handleBookingOpen = () => setBookingOpen(true);
  const handleBookingClose = () => {
    setBookingOpen(false);
    setBookingStep(0);
    setBookingForm({ doctorId: '', date: '', time: '', reason: '' });
  };

  const handleNextStep = () => setBookingStep(prev => prev + 1);
  const handleBackStep = () => setBookingStep(prev => prev - 1);

  const handleBookAppointment = (formData: any) => {
    console.log("Booking Appointment...", formData);
    // Real implementation would call API here
    handleBookingClose();
  };

  return {
    viewMode, setViewMode,
    activeTab, setActiveTab,
    selectedStatus, setSelectedStatus,
    filterMonth, setFilterMonth,
    filterYear, setFilterYear,
    bookingOpen, handleBookingOpen, handleBookingClose,
    bookingStep, handleNextStep, handleBackStep,
    bookingForm, setBookingForm,
    previewDoctor, setPreviewDoctor,
    currentDate, setCurrentDate,
    selectedDayDetail, setSelectedDayDetail,
    filteredAppointments,
    stats,
    handleBookAppointment
  };
};
