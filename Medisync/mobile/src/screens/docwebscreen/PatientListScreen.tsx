import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Alert,
} from 'react-native';
import { useAuth } from '../../context/AuthContext.web';

interface Patient {
  id: string;
  name: string;
  email: string;
  phone: string;
  lastVisit: string;
  status: 'Active' | 'Inactive' | 'New';
  age: number;
  gender: string;
  nextAppointment?: string;
}

export default function PatientListScreen() {
  const { user } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'All' | 'Active' | 'Inactive' | 'New'>('All');

  useEffect(() => {
    fetchPatients();
  }, []);

  useEffect(() => {
    filterPatients();
  }, [patients, searchQuery, selectedFilter]);

  const fetchPatients = async () => {
    try {
      // Mock data - replace with actual API call
      const mockPatients: Patient[] = [
        {
          id: '1',
          name: 'Alice Brown',
          email: 'alice.brown@email.com',
          phone: '+1234567894',
          lastVisit: '2024-01-15',
          status: 'Active',
          age: 34,
          gender: 'Female',
          nextAppointment: '2024-01-25',
        },
        {
          id: '2',
          name: 'Bob Davis',
          email: 'bob.davis@email.com',
          phone: '+1234567895',
          lastVisit: '2024-01-10',
          status: 'Active',
          age: 29,
          gender: 'Male',
        },
        {
          id: '3',
          name: 'Carol Miller',
          email: 'carol.miller@email.com',
          phone: '+1234567896',
          lastVisit: '2023-12-20',
          status: 'Inactive',
          age: 42,
          gender: 'Female',
        },
        {
          id: '4',
          name: 'David Wilson',
          email: 'david.wilson@email.com',
          phone: '+1234567897',
          lastVisit: 'Never',
          status: 'New',
          age: 25,
          gender: 'Male',
          nextAppointment: '2024-01-22',
        },
      ];
      
      setPatients(mockPatients);
    } catch (error) {
      console.error('Error fetching patients:', error);
      Alert.alert('Error', 'Failed to load patients');
    } finally {
      setLoading(false);
    }
  };

  const filterPatients = () => {
    let filtered = patients;

    // Filter by status
    if (selectedFilter !== 'All') {
      filtered = filtered.filter(patient => patient.status === selectedFilter);
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(patient =>
        patient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        patient.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        patient.phone.includes(searchQuery)
      );
    }

    setFilteredPatients(filtered);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchPatients();
    setRefreshing(false);
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'Active': return '#27ae60';
      case 'Inactive': return '#e74c3c';
      case 'New': return '#3498db';
      default: return '#7f8c8d';
    }
  };

  const handlePatientPress = (patient: Patient) => {
    Alert.alert(
      'Patient Details',
      `Name: ${patient.name}\nAge: ${patient.age}\nGender: ${patient.gender}\nEmail: ${patient.email}\nPhone: ${patient.phone}\nLast Visit: ${patient.lastVisit}`,
      [
        { text: 'Close', style: 'cancel' },
        { text: 'View Records', onPress: () => console.log('View records for', patient.name) },
        { text: 'Schedule Appointment', onPress: () => console.log('Schedule for', patient.name) },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading patients...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Patients</Text>
        <Text style={styles.headerSubtitle}>Manage your patient list</Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search patients..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Filter Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
        {['All', 'Active', 'Inactive', 'New'].map((filter) => (
          <TouchableOpacity
            key={filter}
            style={[styles.filterTab, selectedFilter === filter && styles.selectedFilterTab]}
            onPress={() => setSelectedFilter(filter as any)}
          >
            <Text style={[styles.filterTabText, selectedFilter === filter && styles.selectedFilterTabText]}>
              {filter}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Network Status (Development Only) */}
      {__DEV__ && (
        <View style={styles.networkStatus}>
          <Text style={styles.networkStatusTitle}>🌐 Network Status</Text>
          <Text style={styles.networkStatusText}>Backend: http://10.210.26.86:3001</Text>
          <Text style={styles.networkStatusText}>Socket: Active</Text>
        </View>
      )}

      {/* Patient List */}
      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Statistics */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{patients.length}</Text>
            <Text style={styles.statLabel}>Total Patients</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{patients.filter(p => p.status === 'Active').length}</Text>
            <Text style={styles.statLabel}>Active</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{patients.filter(p => p.status === 'New').length}</Text>
            <Text style={styles.statLabel}>New</Text>
          </View>
        </View>

        {/* Patient Cards */}
        <View style={styles.patientList}>
          {filteredPatients.map((patient) => (
            <TouchableOpacity
              key={patient.id}
              style={styles.patientCard}
              onPress={() => handlePatientPress(patient)}
            >
              <View style={styles.patientHeader}>
                <View style={styles.patientInfo}>
                  <Text style={styles.patientName}>{patient.name}</Text>
                  <Text style={styles.patientDetails}>{patient.age} years • {patient.gender}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(patient.status) }]}>
                  <Text style={styles.statusText}>{patient.status}</Text>
                </View>
              </View>
              
              <View style={styles.patientContactInfo}>
                <Text style={styles.contactText}>📧 {patient.email}</Text>
                <Text style={styles.contactText}>📞 {patient.phone}</Text>
              </View>
              
              <View style={styles.patientFooter}>
                <Text style={styles.lastVisitText}>Last visit: {patient.lastVisit}</Text>
                {patient.nextAppointment && (
                  <Text style={styles.nextAppointmentText}>Next: {patient.nextAppointment}</Text>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {filteredPatients.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateIcon}>👥</Text>
            <Text style={styles.emptyStateText}>No patients found</Text>
            <Text style={styles.emptyStateSubtext}>
              {searchQuery ? 'Try adjusting your search' : 'No patients match the selected filter'}
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#27ae60',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#e8f5e8',
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  searchInput: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    fontSize: 16,
  },
  filterContainer: {
    backgroundColor: '#ffffff',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 12,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
  },
  selectedFilterTab: {
    backgroundColor: '#27ae60',
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#7f8c8d',
  },
  selectedFilterTabText: {
    color: '#ffffff',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 12,
  },
  statCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    flex: 1,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#27ae60',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  patientList: {
    gap: 12,
  },
  patientCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  patientHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  patientInfo: {
    flex: 1,
  },
  patientName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4,
  },
  patientDetails: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    color: '#ffffff',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  patientContactInfo: {
    marginBottom: 12,
  },
  contactText: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 4,
  },
  patientFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastVisitText: {
    fontSize: 12,
    color: '#7f8c8d',
  },
  nextAppointmentText: {
    fontSize: 12,
    color: '#27ae60',
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#7f8c8d',
  },
  networkStatus: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginTop: 10,
    marginHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  networkStatusTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#27ae60',
    marginBottom: 8,
    textAlign: 'center',
  },
  networkStatusText: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
  },
});
