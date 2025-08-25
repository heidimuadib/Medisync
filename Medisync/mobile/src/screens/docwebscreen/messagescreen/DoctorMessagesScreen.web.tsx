import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  FlatList,
  Platform,
} from 'react-native';
import { useAuth } from '../../../context/AuthContext.web';
import { useWindowDimensions } from 'react-native';
import { getApiUrl } from '../../../utils/networkConfig';
import DoctorChatScreen from '../chatscreen/DoctorChatScreen.web';

interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount: number;
  isOnline: boolean;
  lastSeen?: string;
}

interface DoctorMessagesScreenProps {
  onChatModeChange?: (chatActive: boolean) => void;
}

export default function DoctorMessagesScreen({ onChatModeChange }: DoctorMessagesScreenProps) {
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);

  // Notify parent when chat mode changes
  useEffect(() => {
    console.log('Chat mode changed:', !!selectedPatient, 'selectedPatient:', selectedPatient?.first_name);
    if (onChatModeChange) {
      onChatModeChange(!!selectedPatient);
    }
  }, [selectedPatient, onChatModeChange]);

  // Fetch patients from database
  const fetchPatients = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('access_token');
      
      if (!token) {
        console.error('No authentication token');
        return;
      }

      console.log('Fetching patients from:', getApiUrl('/users/patients/conversations'));
      
      const response = await fetch(getApiUrl('/users/patients/conversations'), {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch patients');
      }

      const data = await response.json();
      console.log('Patients response:', data);
      
      if (data && Array.isArray(data)) {
        const patientsData: Patient[] = data.map((patient: any) => ({
          id: patient.id,
          first_name: patient.first_name || '',
          last_name: patient.last_name || '',
          email: patient.email,
          lastMessage: patient.lastMessage || 'No messages yet',
          lastMessageTime: patient.lastMessageTime,
          unreadCount: patient.unreadCount || 0,
          isOnline: false, // This would be updated with real-time online status
          lastSeen: patient.lastSeen || 'No recent activity'
        }));
        
        setPatients(patientsData);
        setFilteredPatients(patientsData);
      } else {
        console.log('No patients data or invalid response format');
        setPatients([]);
        setFilteredPatients([]);
      }
    } catch (error) {
      console.error('Error fetching patients:', error);
      setPatients([]);
      setFilteredPatients([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter patients based on search query
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredPatients(patients);
    } else {
      const filtered = patients.filter(patient =>
        `${patient.first_name} ${patient.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
        patient.email.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredPatients(filtered);
    }
  }, [searchQuery, patients]);

  useEffect(() => {
    fetchPatients();
  }, []);

  const handlePatientPress = (patient: Patient) => {
    console.log('Patient clicked:', patient.first_name, 'showChat will be set to true');
    setSelectedPatient(patient);
  };

  const handleBackToMessages = () => {
    // Hide the chat view but keep the selected patient and conversation state
    console.log('Back button clicked, hiding chat view');
    // Direct state change to prevent flickering
    setSelectedPatient(null);
  };



  // If chat is active, show the chat screen
  if (selectedPatient) {
    return (
      <View style={styles.chatContainer}>
        {/* Remove the duplicate header - let the chat screen handle its own header */}
        <DoctorChatScreen selectedPatient={selectedPatient} onBackToMessages={handleBackToMessages} />
      </View>
    );
  }

  // Show patient list (either mobile or desktop)
  if (isMobile) {
    return (
      <View style={styles.mobileContainer}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Messages</Text>
          <Text style={styles.headerSubtitle}>Chat with your patients</Text>
        </View>

        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search patients..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#3498db" />
            <Text style={styles.loadingText}>Loading patients...</Text>
          </View>
        ) : filteredPatients.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>👥</Text>
            <Text style={styles.emptyTitle}>No Patients Found</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery ? 'Try adjusting your search' : 'You don\'t have any patients yet'}
            </Text>
          </View>
        ) : (
          <ScrollView style={styles.patientsList} showsVerticalScrollIndicator={false}>
            {filteredPatients.map((patient) => (
              <TouchableOpacity
                key={patient.id}
                style={[
                  styles.patientItem,
                  selectedPatient ? (selectedPatient as Patient).id === patient.id && styles.selectedPatientItem : false
                ]}
                onPress={() => handlePatientPress(patient)}
              >
                <View style={styles.patientAvatar}>
                  <Text style={styles.avatarText}>
                    {patient.first_name.charAt(0)}{patient.last_name.charAt(0)}
                  </Text>
                </View>
                
                <View style={styles.patientInfo}>
                  <Text style={styles.patientName}>
                    {patient.first_name} {patient.last_name}
                  </Text>
                  <Text style={styles.lastMessage} numberOfLines={1}>
                    {patient.lastMessage}
                  </Text>
                  <Text style={styles.lastMessageTime}>
                    {patient.lastMessageTime || 'No recent activity'}
                  </Text>
                  {selectedPatient ? (selectedPatient as Patient).id === patient.id && (
                    <Text style={styles.selectedPatientText}>← Continue chat</Text>
                  ) : null}
                </View>
                
                <View style={styles.patientStatus}>
                  {patient.unreadCount > 0 && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadCount}>{patient.unreadCount}</Text>
                    </View>
                  )}
                  <View style={[styles.onlineIndicator, { backgroundColor: patient.isOnline ? '#27ae60' : '#95a5a6' }]} />
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>
    );
  }

  // Desktop version
  return (
    <View style={styles.desktopContainer}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Messages</Text>
        <Text style={styles.headerSubtitle}>Chat with your patients</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search patients..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#3498db" />
            <Text style={styles.loadingText}>Loading patients...</Text>
          </View>
        ) : filteredPatients.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>👥</Text>
            <Text style={styles.emptyTitle}>No Patients Found</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery ? 'Try adjusting your search' : 'You don\'t have any patients yet'}
            </Text>
          </View>
        ) : (
          <ScrollView style={styles.patientsList}>
            {filteredPatients.map((patient) => (
              <TouchableOpacity
                key={patient.id}
                style={[
                  styles.patientItem,
                  selectedPatient ? (selectedPatient as Patient).id === patient.id && styles.selectedPatientItem : false
                ]}
                onPress={() => handlePatientPress(patient)}
              >
                <View style={styles.patientAvatar}>
                  <Text style={styles.avatarText}>
                    {patient.first_name.charAt(0)}{patient.last_name.charAt(0)}
                  </Text>
                </View>
                
                <View style={styles.patientInfo}>
                  <Text style={styles.patientName}>
                    {patient.first_name} {patient.last_name}
                  </Text>
                  <Text style={styles.lastMessage} numberOfLines={1}>
                    {patient.lastMessage}
                  </Text>
                  <Text style={styles.lastMessageTime}>
                    {patient.lastMessageTime || 'No recent activity'}
                  </Text>
                  {selectedPatient ? (selectedPatient as Patient).id === patient.id && (
                    <Text style={styles.selectedPatientText}>← Continue chat</Text>
                  ) : null}
                </View>
                
                <View style={styles.patientStatus}>
                  {patient.unreadCount > 0 && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadCount}>{patient.unreadCount}</Text>
                    </View>
                  )}
                  <View style={[styles.onlineIndicator, { backgroundColor: patient.isOnline ? '#27ae60' : '#95a5a6' }]} />
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Chat container styles
  chatContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backButton: {
    marginRight: 16,
    padding: 8,
  },
  backButtonText: {
    fontSize: 16,
    color: '#3b82f6',
    fontWeight: '600',
  },
  chatHeaderTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },

  // Mobile container styles
  mobileContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
    padding: 20,
  },
  header: {
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#64748b',
  },
  searchContainer: {
    marginBottom: 20,
  },
  searchInput: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#1e293b',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#64748b',
    marginTop: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
    opacity: 0.5,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 24,
  },
  patientsList: {
    flex: 1,
  },
  patientItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  selectedPatientItem: {
    borderColor: '#3b82f6',
    borderWidth: 2,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  selectedPatientText: {
    fontSize: 14,
    color: '#3b82f6',
    marginTop: 8,
  },
  patientAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  patientInfo: {
    flex: 1,
  },
  patientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  lastMessage: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 4,
  },
  lastMessageTime: {
    fontSize: 12,
    color: '#94a3b8',
  },
  patientStatus: {
    alignItems: 'flex-end',
  },
  unreadBadge: {
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  unreadCount: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
  onlineIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },

  // Desktop container styles
  desktopContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
    padding: 24,
  },
  content: {
    flex: 1,
  },
});
