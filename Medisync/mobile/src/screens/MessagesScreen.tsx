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
import { useAuth } from '../context/AuthContext';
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

interface Doctor {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  specialization: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount: number;
  isOnline: boolean;
  lastSeen?: string;
}

export default function MessagesScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredDoctors, setFilteredDoctors] = useState<Doctor[]>([]);

  // Fetch doctors from database
  const fetchDoctors = async () => {
    try {
      setLoading(true);
      const token = await SecureStore.getItemAsync('access_token');
      
      if (!token) {
        console.error('No authentication token');
        return;
      }

      console.log('Fetching doctors from:', `${API_BASE_URL}/users/doctors/conversations`);
      
      const response = await axios.get(`${API_BASE_URL}/users/doctors/conversations`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log('Doctors response:', response.data);
      
      if (response.data && Array.isArray(response.data)) {
        const doctorsData: Doctor[] = response.data.map((doctor: any) => ({
          id: doctor.id,
          first_name: doctor.first_name || '',
          last_name: doctor.last_name || '',
          email: doctor.email,
          specialization: doctor.specialization || 'General Medicine',
          lastMessage: doctor.lastMessage || 'No messages yet',
          lastMessageTime: doctor.lastMessageTime,
          unreadCount: doctor.unreadCount || 0,
          isOnline: false, // This would be updated with real-time online status
          lastSeen: doctor.lastSeen || 'No recent activity'
        }));
        
        setDoctors(doctorsData);
        setFilteredDoctors(doctorsData);
      } else {
        console.log('No doctors data or invalid response format');
        setDoctors([]);
        setFilteredDoctors([]);
      }
    } catch (error) {
      console.error('Error fetching doctors:', error);
      setDoctors([]);
      setFilteredDoctors([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter doctors based on search query
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredDoctors(doctors);
    } else {
      const filtered = doctors.filter(doctor => 
        doctor.first_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doctor.last_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doctor.specialization.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredDoctors(filtered);
    }
  }, [searchQuery, doctors]);

  // Fetch doctors on component mount
  useEffect(() => {
    fetchDoctors();
  }, []);

  // Navigate to chat with selected doctor
  const handleDoctorPress = (doctor: Doctor) => {
    console.log('Navigating to chat with:', doctor);
    (navigation as any).navigate('Chat', { 
      doctor: {
        id: doctor.id,
        name: `${doctor.first_name} ${doctor.last_name}`,
        specialization: doctor.specialization,
        isOnline: doctor.isOnline,
        lastSeen: doctor.lastSeen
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
        <Text style={styles.loadingText}>Loading doctors...</Text>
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
        <Text style={styles.headerTitle}>MESSAGES</Text>
        <TouchableOpacity style={styles.userAvatar}>
          <Text style={styles.userAvatarText}>
            {user ? getInitials(user.first_name || '', user.last_name || '') : 'U'}
            </Text>
        </TouchableOpacity>
          </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchWrapper}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search doctors..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#94a3b8"
          />
        </View>
              </View>
              
      {/* Horizontal Doctors Carousel */}
      {filteredDoctors.length > 0 && (
        <View style={styles.carouselSection}>
          <Text style={styles.sectionTitle}>Available Doctors</Text>
          <FlatList
            data={filteredDoctors}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.doctorsCarousel}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.doctorCard}
                onPress={() => handleDoctorPress(item)}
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
                
                {/* Doctor Name */}
                <Text style={styles.doctorName} numberOfLines={1}>
                  Dr. {item.first_name} {item.last_name}
                </Text>
                
                {/* Specialization */}
                <Text style={styles.doctorSpecialization} numberOfLines={1}>
                  {item.specialization}
                </Text>
            </TouchableOpacity>
            )}
            keyExtractor={(item) => item.id}
          />
                  </View>
                )}
                
      {/* Recent Conversations List */}
      <View style={styles.conversationsSection}>
        <Text style={styles.sectionTitle}>Recent Conversations</Text>
        {filteredDoctors.length > 0 ? (
          <FlatList
            data={filteredDoctors}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.conversationItem}
                onPress={() => handleDoctorPress(item)}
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
                      Dr. {item.first_name} {item.last_name}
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
              {searchQuery.trim() ? 'No doctors found' : 'No conversations yet'}
            </Text>
            <Text style={styles.emptyStateSubtitle}>
              {searchQuery.trim() 
                ? 'Try adjusting your search terms'
              : 'Start a conversation with your doctor'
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

  // Horizontal Doctors Carousel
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
  doctorsCarousel: {
    paddingHorizontal: 20,
  },
  doctorCard: {
    alignItems: 'center',
    marginRight: 20,
    width: 80,
  },
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    position: 'relative',
  },
  avatarText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 18,
  },
  unreadBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#ef4444',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  unreadCount: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  doctorName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 2,
  },
  doctorSpecialization: {
    fontSize: 10,
    color: '#64748b',
    textAlign: 'center',
  },

  // Recent Conversations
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
    fontWeight: '700',
    fontSize: 16,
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
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  conversationUnreadCount: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },

  // Empty State
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateSubtitle: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 24,
  },
});