import React, { useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { fetchDoctors } from '../../../../services/patientService';
import Header from '../shared/Header';
import WelcomeMessage from '../shared/WelcomeMessage';
import SearchBar from '../shared/SearchBar';
import CategoryFilter from '../shared/CategoryFilter';
import DoctorGrid from '../shared/DoctorGrid';

type Doctor = {
  id: string;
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
}

export default function DoctorSelectionScreen({ onDoctorSelected }: DoctorSelectionScreenProps) {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  
  const categories = ['All', 'General', 'Dental', 'Pediatrics', 'Cardiology', 'Dermatology'];

  useEffect(() => {
    loadDoctors();
  }, []);

  const loadDoctors = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchDoctors() as Doctor[];
      console.log('DoctorSelectionScreen: Loaded doctors:', data);
      console.log('DoctorSelectionScreen: First doctor sample:', data[0]);
      console.log('DoctorSelectionScreen: First doctor firstName:', data[0]?.firstName);
      console.log('DoctorSelectionScreen: First doctor lastName:', data[0]?.lastName);
      console.log('DoctorSelectionScreen: First doctor first_name:', data[0]?.first_name);
      console.log('DoctorSelectionScreen: First doctor last_name:', data[0]?.last_name);
      
      if (!Array.isArray(data)) {
        console.error('DoctorSelectionScreen: Invalid data format:', data);
        setError('Invalid data format received from server');
        return;
      }
      
      setDoctors(data);
      
      if (data.length === 0) {
        setError('No doctors available at the moment. Please try again later.');
      }
    } catch (error) {
      console.error('Failed to load doctors:', error);
      setError('Failed to load doctors. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDoctorSelect = (doctor: Doctor) => {
    onDoctorSelected(doctor);
  };

  const filteredDoctors = doctors.filter(doctor => {
    // Get name values with fallbacks - handle all possible formats
    const firstName = doctor.firstName || doctor.first_name || doctor.firstname || '';
    const lastName = doctor.lastName || doctor.last_name || doctor.lastname || '';
    
    const matchesSearch = (firstName?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
                         (lastName?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
                         (doctor.specialization?.toLowerCase() || '').includes(searchQuery.toLowerCase());
    
    const matchesCategory = selectedCategory === 'All' || 
                           (doctor.specialization?.toLowerCase() || '').includes(selectedCategory.toLowerCase());
    
    return matchesSearch && matchesCategory;
  });

  return (
    <View style={styles.container}>
      <Header />
      <WelcomeMessage />
      <SearchBar 
        value={searchQuery}
        onChangeText={setSearchQuery}
      />
      <CategoryFilter 
        categories={categories}
        selectedCategory={selectedCategory}
        onCategorySelect={setSelectedCategory}
      />
      <DoctorGrid 
        doctors={filteredDoctors}
        onDoctorSelect={handleDoctorSelect}
        loading={loading}
        error={error}
        onRetry={loadDoctors}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#e0f2fe', // Light blue gradient background
  },
});

