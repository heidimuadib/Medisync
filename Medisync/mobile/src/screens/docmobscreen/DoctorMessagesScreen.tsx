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
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import * as SecureStore from 'expo-secure-store';
import axios from 'axios';
import Constants from 'expo-constants';

// Use the same API configuration as AuthContext for consistency
const expoHost = Constants?.expoConfig?.hostUri?.split(':')[0];
const API_BASE_URL = (expoHost
  ? `http://${expoHost}:3001/api`
  : Platform.select({
      android: 'http://10.0.2.2:3001/api',
      ios: 'http://localhost:3001/api',
      default: 'http://localhost:3001/api',
    })) as string;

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

export default function DoctorMessagesScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>([]);

  // Fetch patients from database
  const fetchPatients = async () => {
    try {
      setLoading(true);
      const token = await SecureStore.getItemAsync('access_token');
      
      if (!token) {
        console.error('No authentication token');
        return;
      }

      console.log('Fetching patients from:', `${API_BASE_URL}/users/patients/conversations`);
      
      const response = await axios.get(`${API_BASE_URL}/users/patients/conversations`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log('Patients response:', response.data);
      
      if (response.data && Array.isArray(response.data)) {
        const patientsData: Patient[] = response.data.map((patient: any) => ({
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
        patient.first_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        patient.last_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        patient.email.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredPatients(filtered);
    }
  }, [searchQuery, patients]);

  // Fetch patients on component mount
  useEffect(() => {
    fetchPatients();
  }, []);

  // Navigate to chat with selected patient
  const handlePatientPress = (patient: Patient) => {
    console.log('Navigating to chat with:', patient);
    (navigation as any).navigate('DoctorChat', { 
      patient: {
        id: patient.id,
        name: `${patient.first_name} ${patient.last_name}`,
        email: patient.email,
        isOnline: patient.isOnline,
        lastSeen: patient.lastSeen
      }
    });
  };

  // Get initials for avatar
  const getInitials = (firstName: string, lastName: string): string => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  // Format last message time
  const formatLastMessageTime = (timestamp: string | undefined): string => {
    if (!timestamp) return '';
    
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${Math.floor(diffInHours)}h ago`;
    if (diffInHours < 48) return 'Yesterday';
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#ffffff" />
        <Text style={styles.loadingText}>Loading conversations...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Modern Blue Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.menuButton}>
          <Text style={styles.menuIcon}>☰</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Patient Messages</Text>
        <View style={styles.userAvatar}>
          <Text style={styles.userAvatarText}>
            {getInitials(user?.first_name || '', user?.last_name || '')}
          </Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchWrapper}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search patients..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      {/* Horizontal Patients Carousel */}
      <View style={styles.carouselSection}>
        <Text style={styles.sectionTitle}>All Patients</Text>
        <FlatList
          data={filteredPatients}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.patientsCarousel}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.patientCard}
              onPress={() => handlePatientPress(item)}
              activeOpacity={0.7}
            >
              {/* Avatar with Unread Badge */}
              <View style={styles.avatarContainer}>
                <Text style={styles.avatarText}>
                  {getInitials(item.first_name, item.last_name)}
                </Text>
                {item.unreadCount > 0 && (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadCount}>{item.unreadCount}</Text>
                  </View>
                )}
              </View>
              
              {/* Patient Name */}
              <Text style={styles.patientName} numberOfLines={1}>
                {item.first_name} {item.last_name}
              </Text>
              
              {/* Email */}
              <Text style={styles.patientEmail} numberOfLines={1}>
                {item.email}
              </Text>
            </TouchableOpacity>
          )}
          keyExtractor={(item) => item.id}
        />
      </View>

      {/* Recent Conversations List */}
      <View style={styles.conversationsSection}>
        <Text style={styles.sectionTitle}>Recent Conversations</Text>
        {filteredPatients.length > 0 ? (
          <FlatList
            data={filteredPatients}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.conversationItem}
                onPress={() => handlePatientPress(item)}
                activeOpacity={0.7}
              >
                {/* Avatar */}
                <View style={styles.conversationAvatar}>
                  <Text style={styles.conversationAvatarText}>
                    {getInitials(item.first_name, item.last_name)}
                  </Text>
                </View>

                {/* Conversation Details */}
                <View style={styles.conversationContent}>
                  <View style={styles.conversationHeader}>
                    <Text style={styles.conversationName}>
                      {item.first_name} {item.last_name}
                    </Text>
                    <Text style={styles.conversationTime}>
                      {formatLastMessageTime(item.lastMessageTime)}
                    </Text>
                  </View>
                  
                  <Text style={styles.lastMessage} numberOfLines={1}>
                    {item.lastMessage}
                  </Text>
                </View>

                {/* Unread Badge */}
                {item.unreadCount > 0 && (
                  <View style={styles.conversationUnreadBadge}>
                    <Text style={styles.conversationUnreadCount}>{item.unreadCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
            )}
            keyExtractor={(item) => item.id}
          />
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateTitle}>
              {searchQuery.trim() ? 'No patients found' : 'No conversations yet'}
            </Text>
            <Text style={styles.emptyStateSubtitle}>
              {searchQuery.trim() 
                ? 'Try adjusting your search terms'
                : 'Start a conversation with your patients'
              }
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  
  // Loading State
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#3b82f6',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#ffffff',
  },

  // Modern Blue Header
  header: {
    backgroundColor: '#3b82f6',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  menuButton: {
    padding: 8,
  },
  menuIcon: {
    fontSize: 24,
    color: '#ffffff',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 1,
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  userAvatarText: {
    color: '#3b82f6',
    fontWeight: '700',
    fontSize: 14,
  },

  // Search Bar
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchIcon: {
    fontSize: 18,
    marginRight: 12,
    color: '#64748b',
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1e293b',
  },

  // Horizontal Patients Carousel
  carouselSection: {
    backgroundColor: '#ffffff',
    paddingVertical: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  patientsCarousel: {
    paddingHorizontal: 20,
  },
  patientCard: {
    alignItems: 'center',
    marginRight: 16,
    padding: 16,
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    minWidth: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 8,
  },
  avatarText: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#3b82f6',
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 48,
  },
  unreadBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  unreadCount: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '600',
  },
  patientName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 4,
  },
  patientEmail: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
  },

  // Recent Conversations List
  conversationsSection: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingTop: 16,
  },
  conversationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  conversationAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  conversationAvatarText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  conversationContent: {
    flex: 1,
  },
  conversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  conversationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  conversationTime: {
    fontSize: 12,
    color: '#64748b',
  },
  lastMessage: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
  },
  conversationUnreadBadge: {
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  conversationUnreadCount: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '600',
  },

  // Empty State
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateSubtitle: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 20,
  },
});
