import React, { useState, useEffect, useMemo, useCallback, useRef, useContext } from 'react';
import { View, StyleSheet, Platform, StatusBar } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { fetchDoctors } from '../../../../services/patientService';
import { useSocket } from '../../../../context/SocketContext';
import { QueueContext } from '../../context/QueueContext';
import HeaderCard from '../shared/HeaderCard';
import SearchFilterCard from '../shared/SearchFilterCard';
import DoctorGrid from '../shared/DoctorGrid';

type Doctor = {
  id: string;
  // Normalized identifiers for queue sockets and API
  userid?: string; // doctor's user id for sockets
  doctorId?: string; // queue foreign key id for API
  firstName?: string;
  lastName?: string;
  first_name?: string; // Keep for backward compatibility
  last_name?: string;  // Keep for backward compatibility
  firstname?: string;  // Handle lowercase from backend
  lastname?: string;   // Handle lowercase from backend
  specialization?: string;
  roomNumber?: string;
  isAvailable?: boolean;
  waitingCount?: number;
  status?: 'Accepting' | 'Limited Slots' | 'Busy';
};

interface DoctorSelectionScreenProps {
  onDoctorSelected: (doctor: Doctor) => void;
  onDoctorView?: (doctor: Doctor) => void; // For viewing doctor details
  onBack?: () => void;
}

// Stable categories array - defined outside component to prevent recreation
const CATEGORIES: string[] = ['All', 'General Medicine', 'Dentistry', 'Pediatrics', 'Internal Medicine', 'Cardiology', 'Dermatology', 'OB-GYN'];

// Normalize doctor data - stable function
const normalizeDoctor = (d: any): Doctor => {
  const normalizedId = String(d.id ?? d.doctorId ?? d.doctor_id ?? d.userId ?? d.userid ?? '');
  return {
    id: normalizedId,
    userid: d.userId ? String(d.userId) : (d.userid ? String(d.userid) : undefined),
    doctorId: d.doctorId ? String(d.doctorId) : (d.doctor_id ? String(d.doctor_id) : undefined),
    firstName: d.firstName || d.first_name || d.firstname || '',
    lastName: d.lastName || d.last_name || d.lastname || '',
    first_name: d.firstName || d.first_name || d.firstname || '',
    last_name: d.lastName || d.last_name || d.lastname || '',
    firstname: d.firstname || d.firstName || d.first_name || '',
    lastname: d.lastname || d.lastName || d.last_name || '',
    specialization: d.specialization || 'General',
    roomNumber: d.roomNumber || d.room_number || '204',
    isAvailable: d.isAvailable !== undefined ? d.isAvailable : true,
    waitingCount: d.waitingCount || d.waiting_count || 0,
    status: d.status || (d.isAvailable ? 'Accepting' : 'Busy'),
  };
};

export default function DoctorSelectionScreen({ onDoctorSelected, onDoctorView, onBack }: DoctorSelectionScreenProps) {
  const { socket } = useSocket();
  // Try to access queue context to get the patient's current queued doctor
  const queueCtx = useContext(QueueContext);
  
  // Extract the doctor userId the patient is currently queued with (if any)
  const queuedDoctorId = useMemo(() => {
    if (!queueCtx) return null;
    const status = queueCtx.patientData?.status;
    if (!status || !status.joined) return null;
    // Try all possible doctor ID fields from the status object
    return status.doctorUserId || status.doctor?.userId || status.doctor?.userid || status.doctorId || status.doctor?.id || null;
  }, [queueCtx?.patientData?.status]);
  // Get safe area insets and lock them on first render to prevent recalculation
  const insets = useSafeAreaInsets();
  const insetsRef = useRef<{ top: number; bottom: number } | null>(null);

  if (!insetsRef.current) {
    insetsRef.current = { top: insets.top, bottom: insets.bottom };
  }

  const topInset = insetsRef.current.top;
  const bottomInset = insetsRef.current.bottom;

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Stable load function with useCallback
  const loadDoctors = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const raw = await fetchDoctors() as any[];

      // Normalize identifiers so downstream queue components can use consistent ids
      const data: Doctor[] = (raw || []).map(normalizeDoctor);

      if (!Array.isArray(data)) {
        setError('Invalid data format received from server');
        return;
      }

      setDoctors(data);

      if (data.length === 0) {
        setError('No doctors are listed under this specialty yet.');
      }
    } catch (error) {
      setError('Failed to load doctors. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDoctors();
  }, [loadDoctors]);

  // Refresh doctor list when a user is activated/deactivated by superadmin
  useEffect(() => {
    if (!socket) return;

    const handleUserStatusChanged = (data: any) => {
      if (data?.role === 'DOCTOR') {
        loadDoctors();
      }
    };

    socket.on('user:status_changed', handleUserStatusChanged);
    return () => {
      socket.off('user:status_changed', handleUserStatusChanged);
    };
  }, [socket, loadDoctors]);

  // Stable handler with useCallback
  const handleDoctorSelect = useCallback((doctor: Doctor) => {
    onDoctorSelected(doctor);
  }, [onDoctorSelected]);

  // Handler for viewing doctor details - use provided handler or console.log as fallback
  const handleDoctorView = useCallback((doctor: Doctor) => {
    if (onDoctorView) {
      onDoctorView(doctor);
    } else {
      // Default behavior - can be replaced with modal/navigation later
      console.log('View doctor:', doctor);
    }
  }, [onDoctorView]);

  // Stable search handlers
  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  const handleCategoryChange = useCallback((category: string) => {
    setSelectedCategory(category);
  }, []);

  // Memoize filtered doctors to prevent unnecessary re-renders
  const filteredDoctors = useMemo(() => {
    if (!doctors || doctors.length === 0) {
      return [];
    }

    const lowerSearchQuery = searchQuery.toLowerCase();
    const lowerCategory = selectedCategory.toLowerCase();

    return doctors.filter(doctor => {
      // Get name values with fallbacks - handle all possible formats
      const firstName = doctor.firstName || doctor.first_name || doctor.firstname || '';
      const lastName = doctor.lastName || doctor.last_name || doctor.lastname || '';
      const specialization = doctor.specialization || '';

      const matchesSearch =
        firstName.toLowerCase().includes(lowerSearchQuery) ||
        lastName.toLowerCase().includes(lowerSearchQuery) ||
        specialization.toLowerCase().includes(lowerSearchQuery);

      const matchesCategory =
        selectedCategory === 'All' ||
        specialization.toLowerCase().includes(lowerCategory);

      return matchesSearch && matchesCategory;
    });
  }, [doctors, searchQuery, selectedCategory]);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: '#f8fafc',
          paddingTop: onBack ? 0 : topInset,
          paddingBottom: onBack ? 0 : bottomInset,
        }
      ]}
    >
      <StatusBar barStyle="dark-content" />
      <View style={styles.content} collapsable={false}>
        <HeaderCard 
          onBack={onBack} 
          title={onBack ? 'Select Doctor' : undefined} 
        />
        <SearchFilterCard
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          selectedCategory={selectedCategory}
          onCategoryChange={handleCategoryChange}
          categories={CATEGORIES}
        />
        <DoctorGrid
          doctors={filteredDoctors as any}
          onDoctorSelect={handleDoctorSelect}
          onDoctorView={handleDoctorView}
          loading={loading}
          error={error}
          onRetry={loadDoctors}
          queuedDoctorId={queuedDoctorId}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    flex: 1,
    minHeight: 0, // Prevent layout shifts
  },
});

