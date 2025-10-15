import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface Doctor {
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
}

interface DoctorCardProps {
  doctor: Doctor;
  onSelect: (doctor: Doctor) => void;
}

export default function DoctorCard({ doctor, onSelect }: DoctorCardProps) {
  // Get name values with fallbacks - handle all possible formats
  const firstName = doctor.firstName || doctor.first_name || doctor.firstname || '';
  const lastName = doctor.lastName || doctor.last_name || doctor.lastname || '';
  
  console.log('DoctorCard: doctor object:', doctor);
  console.log('DoctorCard: firstName:', firstName);
  console.log('DoctorCard: lastName:', lastName);
  
  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'Accepting': return '#10b981';
      case 'Limited Slots': return '#f59e0b';
      case 'Busy': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getStatusText = (status?: string) => {
    switch (status) {
      case 'Accepting': return 'Accepting';
      case 'Limited Slots': return 'Limited Slots';
      case 'Busy': return 'Busy';
      default: return 'Available';
    }
  };

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onSelect(doctor)}
      activeOpacity={0.7}
    >
      {/* Profile Picture */}
      <View style={styles.profileContainer}>
        <View style={styles.profileImage}>
          <Text style={styles.profileInitials}>
            {firstName.charAt(0)}{lastName.charAt(0)}
          </Text>
        </View>
      </View>

      {/* Doctor Info */}
      <Text style={styles.doctorName}>
        Dr. {firstName} {lastName}
      </Text>
      
      <Text style={styles.specialization}>
        {doctor.specialization || 'General Consultation'}
      </Text>
      
      <Text style={styles.roomNumber}>
        Room {doctor.roomNumber || '204'}
      </Text>

      {/* Status Badge */}
      <View style={[
        styles.statusBadge,
        { backgroundColor: getStatusColor(doctor.status) }
      ]}>
        <Text style={styles.statusText}>
          {getStatusText(doctor.status)}
        </Text>
      </View>

      {/* Waiting Count */}
      <Text style={styles.waitingCount}>
        {doctor.waitingCount || 0} waiting
      </Text>

      {/* Join Queue Button */}
      <TouchableOpacity style={styles.joinButton}>
        <Text style={styles.joinButtonText}>Join Queue</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48%',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    alignItems: 'center',
  },
  
  // Profile Picture
  profileContainer: {
    marginBottom: 12,
  },
  profileImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInitials: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#374151',
  },
  
  // Doctor Info
  doctorName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    textAlign: 'center',
    marginBottom: 4,
  },
  specialization: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 4,
  },
  roomNumber: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 8,
  },
  
  // Status Badge
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#ffffff',
  },
  
  // Waiting Count
  waitingCount: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 12,
  },
  
  // Join Button
  joinButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    width: '100%',
    alignItems: 'center',
  },
  joinButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
});

