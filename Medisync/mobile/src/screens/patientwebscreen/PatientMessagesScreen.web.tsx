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
  useWindowDimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext.web';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:3001/api';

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

export default function PatientMessagesScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredDoctors, setFilteredDoctors] = useState<Doctor[]>([]);

  const isMobile = width < 1024; // Better breakpoint for tablets and mobile

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('access_token');
      
      if (!token) {
        console.error('No authentication token found');
        setLoading(false);
        return;
      }

      console.log('Fetching doctors from:', `${API_BASE_URL}/users/doctors/conversations`);
      
      const response = await axios.get(`${API_BASE_URL}/users/doctors/conversations`, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 10000, // 10 second timeout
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
          isOnline: false,
          lastSeen: doctor.lastSeen || 'No recent activity'
        }));
        
        setDoctors(doctorsData);
        setFilteredDoctors(doctorsData);
        console.log('Successfully loaded doctors:', doctorsData.length);
      } else {
        console.log('No doctors data or invalid response format');
        // Even if no conversations, try to get all doctors
        try {
          const allDoctorsResponse = await axios.get(`${API_BASE_URL}/users/doctors`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          
          if (allDoctorsResponse.data && Array.isArray(allDoctorsResponse.data)) {
            const allDoctorsData: Doctor[] = allDoctorsResponse.data.map((doctor: any) => ({
              id: doctor.id,
              first_name: doctor.first_name || '',
              last_name: doctor.last_name || '',
              email: doctor.email,
              specialization: doctor.specialization || 'General Medicine',
              lastMessage: 'No messages yet',
              lastMessageTime: undefined,
              unreadCount: 0,
              isOnline: false,
              lastSeen: 'No recent activity'
            }));
            
            setDoctors(allDoctorsData);
            setFilteredDoctors(allDoctorsData);
            console.log('Loaded all doctors as fallback:', allDoctorsData.length);
          } else {
            setDoctors([]);
            setFilteredDoctors([]);
          }
        } catch (fallbackError) {
          console.error('Fallback fetch also failed:', fallbackError);
          setDoctors([]);
          setFilteredDoctors([]);
        }
      }
    } catch (error: any) {
      console.error('Error fetching doctors:', error);
      if (error.response) {
        console.error('Response status:', error.response.status);
        console.error('Response data:', error.response.data);
      } else if (error.request) {
        console.error('Request error:', error.request);
      } else {
        console.error('Error message:', error.message);
      }
      
      // Set empty state
      setDoctors([]);
      setFilteredDoctors([]);
    } finally {
      setLoading(false);
    }
  };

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

  useEffect(() => {
    fetchDoctors();
  }, []);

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

  const getInitials = (firstName: string, lastName: string): string => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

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

  // MOBILE LAYOUT
  if (isMobile) {
    return (
      <View style={styles.mobileContainer}>
        {/* Header */}
        <View style={styles.mobileHeader}>
          <TouchableOpacity style={styles.menuButton}>
            <Text style={styles.menuIcon}>☰</Text>
          </TouchableOpacity>
          <Text style={styles.mobileHeaderTitle}>MESSAGES</Text>
          <TouchableOpacity style={styles.userAvatar}>
            <Text style={styles.userAvatarText}>
              {user ? getInitials(user.first_name || '', user.last_name || '') : 'U'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={styles.mobileSearchContainer}>
          <View style={styles.mobileSearchWrapper}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.mobileSearchInput}
              placeholder="Search doctors..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor="#94a3b8"
            />
          </View>
        </View>
        
        {/* Available Doctors - ALWAYS SHOW THIS SECTION */}
        <View style={styles.mobileCarouselSection}>
          <Text style={styles.mobileSectionTitle}>Available Doctors</Text>
          {filteredDoctors.length > 0 ? (
            <FlatList
              data={filteredDoctors}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.mobileDoctorsCarousel}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.mobileDoctorCard}
                  onPress={() => handleDoctorPress(item)}
                  activeOpacity={0.7}
                >
                  <View style={styles.mobileAvatarContainer}>
                    <Text style={styles.mobileAvatarText}>
                      {getInitials(item.first_name, item.last_name)}
                    </Text>
                    {item.unreadCount > 0 && (
                      <View style={styles.mobileUnreadBadge}>
                        <Text style={styles.mobileUnreadCount}>{item.unreadCount}</Text>
                      </View>
                    )}
                  </View>
                  
                  <Text style={styles.mobileDoctorName} numberOfLines={1}>
                    Dr. {item.first_name} {item.last_name}
                  </Text>
                  
                  <Text style={styles.mobileDoctorSpecialization} numberOfLines={1}>
                    {item.specialization}
                  </Text>
                </TouchableOpacity>
              )}
              keyExtractor={(item) => item.id}
            />
          ) : (
            <View style={styles.mobileEmptyCarouselState}>
              <Text style={styles.mobileEmptyCarouselIcon}>👨‍⚕️</Text>
              <Text style={styles.mobileEmptyCarouselText}>No doctors available</Text>
              <Text style={styles.mobileEmptyCarouselSubtext}>Check your network connection or try refreshing</Text>
              <TouchableOpacity style={styles.mobileRefreshButton} onPress={fetchDoctors}>
                <Text style={styles.mobileRefreshButtonText}>Refresh</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
                
        {/* Recent Conversations */}
        <View style={styles.mobileConversationsSection}>
          <Text style={styles.mobileSectionTitle}>Recent Conversations</Text>
          {filteredDoctors.length > 0 ? (
            <FlatList
              data={filteredDoctors}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.mobileConversationItem}
                  onPress={() => handleDoctorPress(item)}
                  activeOpacity={0.7}
                >
                  <View style={styles.mobileConversationAvatar}>
                    <Text style={styles.mobileConversationAvatarText}>
                      {getInitials(item.first_name, item.last_name)}
                    </Text>
                  </View>

                  <View style={styles.mobileConversationContent}>
                    <View style={styles.mobileConversationHeader}>
                      <Text style={styles.mobileConversationName}>
                        Dr. {item.first_name} {item.last_name}
                      </Text>
                      <Text style={styles.mobileConversationTime}>
                        {formatLastMessageTime(item.lastMessageTime)}
                      </Text>
                    </View>
                    
                    <Text style={styles.mobileLastMessage} numberOfLines={1}>
                      {item.lastMessage}
                    </Text>
                  </View>

                  {item.unreadCount > 0 && (
                    <View style={styles.mobileConversationUnreadBadge}>
                      <Text style={styles.mobileConversationUnreadCount}>{item.unreadCount}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              )}
              keyExtractor={(item) => item.id}
            />
          ) : (
            <View style={styles.mobileEmptyState}>
              <Text style={styles.mobileEmptyStateTitle}>
                {searchQuery.trim() ? 'No doctors found' : 'No conversations yet'}
              </Text>
              <Text style={styles.mobileEmptyStateSubtitle}>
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

  // DESKTOP LAYOUT
  return (
    <View style={styles.desktopContainer}>
      <View style={styles.desktopHeader}>
        <Text style={styles.desktopHeaderTitle}>Messages</Text>
        <View style={styles.desktopUserInfo}>
          <Text style={styles.desktopUserName}>
            {user ? `${user.first_name} ${user.last_name}` : 'User'}
          </Text>
          <TouchableOpacity style={styles.desktopUserAvatar}>
            <Text style={styles.desktopUserAvatarText}>
              {user ? getInitials(user.first_name || '', user.last_name || '') : 'U'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.desktopContent}>
        <View style={styles.desktopLeftPanel}>
          <View style={styles.desktopSearchContainer}>
            <Text style={styles.desktopSearchIcon}>🔍</Text>
            <TextInput
              style={styles.desktopSearchInput}
              placeholder="Search doctors..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor="#94a3b8"
            />
          </View>
          
          <Text style={styles.desktopSectionTitle}>Available Doctors</Text>
          
          {filteredDoctors.length > 0 ? (
            <ScrollView style={styles.desktopDoctorsList}>
              {filteredDoctors.map((doctor) => (
                <TouchableOpacity
                  key={doctor.id}
                  style={styles.desktopDoctorItem}
                  onPress={() => handleDoctorPress(doctor)}
                  activeOpacity={0.7}
                >
                  <View style={styles.desktopDoctorAvatar}>
                    <Text style={styles.desktopDoctorAvatarText}>
                      {getInitials(doctor.first_name, doctor.last_name)}
                    </Text>
                    {doctor.unreadCount > 0 && (
                      <View style={styles.desktopUnreadBadge}>
                        <Text style={styles.desktopUnreadCount}>{doctor.unreadCount}</Text>
                      </View>
                    )}
                  </View>
                  
                  <View style={styles.desktopDoctorInfo}>
                    <Text style={styles.desktopDoctorName}>
                      Dr. {doctor.first_name} {doctor.last_name}
                    </Text>
                    <Text style={styles.desktopDoctorSpecialization}>
                      {doctor.specialization}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.desktopEmptyState}>
              <Text style={styles.desktopEmptyStateIcon}>👨‍⚕️</Text>
              <Text style={styles.desktopEmptyStateText}>No doctors available</Text>
              <Text style={styles.desktopEmptyStateSubtext}>Check your network connection or try refreshing</Text>
              <TouchableOpacity style={styles.desktopRefreshButton} onPress={fetchDoctors}>
                <Text style={styles.desktopRefreshButtonText}>Refresh</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.desktopRightPanel}>
          <Text style={styles.desktopSectionTitle}>Recent Conversations</Text>
          
          {filteredDoctors.length > 0 ? (
            <ScrollView style={styles.desktopConversationsList}>
              {filteredDoctors.map((doctor) => (
                <TouchableOpacity
                  key={doctor.id}
                  style={styles.desktopConversationItem}
                  onPress={() => handleDoctorPress(doctor)}
                  activeOpacity={0.7}
                >
                  <View style={styles.desktopConversationAvatar}>
                    <Text style={styles.desktopConversationAvatarText}>
                      {getInitials(doctor.first_name, doctor.last_name)}
                    </Text>
                  </View>

                  <View style={styles.desktopConversationContent}>
                    <View style={styles.desktopConversationHeader}>
                      <Text style={styles.desktopConversationName}>
                        Dr. {doctor.first_name} {doctor.last_name}
                      </Text>
                      <Text style={styles.desktopConversationTime}>
                        {formatLastMessageTime(doctor.lastMessageTime)}
                      </Text>
                    </View>
                    
                    <Text style={styles.desktopLastMessage} numberOfLines={2}>
                      {doctor.lastMessage}
                    </Text>
                  </View>

                  {doctor.unreadCount > 0 && (
                    <View style={styles.desktopConversationUnreadBadge}>
                      <Text style={styles.desktopConversationUnreadCount}>{doctor.unreadCount}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.desktopEmptyState}>
              <Text style={styles.desktopEmptyStateText}>No conversations yet</Text>
              <Text style={styles.desktopEmptyStateSubtext}>Start a conversation with your doctor</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Loading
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

  // Common
  menuButton: { padding: 8 },
  menuIcon: { fontSize: 24, color: '#ffffff', fontWeight: '600' },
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
  searchIcon: {
    fontSize: 18,
    marginRight: 12,
    color: '#64748b',
  },

  // MOBILE STYLES
  mobileContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  mobileHeader: {
    backgroundColor: '#3b82f6',
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 16,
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
  mobileHeaderTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 1,
  },
  mobileSearchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
  },
  mobileSearchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  mobileSearchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1e293b',
  },
  mobileCarouselSection: {
    backgroundColor: '#ffffff',
    paddingVertical: 12,
    marginBottom: 4,
  },
  mobileSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  mobileDoctorsCarousel: {
    paddingHorizontal: 16,
  },
  mobileDoctorCard: {
    alignItems: 'center',
    marginRight: 16,
    width: 70,
  },
  mobileAvatarContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
    position: 'relative',
  },
  mobileAvatarText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 18,
  },
  mobileUnreadBadge: {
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
  mobileUnreadCount: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  mobileDoctorName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 2,
  },
  mobileDoctorSpecialization: {
    fontSize: 10,
    color: '#64748b',
    textAlign: 'center',
  },
  mobileEmptyCarouselState: {
    paddingHorizontal: 16,
    alignItems: 'center',
    marginTop: 16,
    paddingBottom: 20,
  },
  mobileEmptyCarouselIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  mobileEmptyCarouselText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
    textAlign: 'center',
  },
  mobileEmptyCarouselSubtext: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 16,
  },
  mobileRefreshButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  mobileRefreshButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  mobileConversationsSection: {
    backgroundColor: '#ffffff',
    paddingTop: 12,
    flex: 0,
    marginTop: 4,
  },
  mobileConversationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  mobileConversationAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  mobileConversationAvatarText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 16,
  },
  mobileConversationContent: {
    flex: 1,
  },
  mobileConversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  mobileConversationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  mobileConversationTime: {
    fontSize: 12,
    color: '#64748b',
  },
  mobileLastMessage: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
  },
  mobileConversationUnreadBadge: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mobileConversationUnreadCount: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  mobileEmptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  mobileEmptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
    textAlign: 'center',
  },
  mobileEmptyStateSubtitle: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 24,
  },

  // DESKTOP STYLES
  desktopContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  desktopHeader: {
    backgroundColor: '#3b82f6',
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 16,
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
  desktopHeaderTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 1,
  },
  desktopUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  desktopUserName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginRight: 10,
  },
  desktopUserAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  desktopUserAvatarText: {
    color: '#3b82f6',
    fontWeight: '700',
    fontSize: 14,
  },
  desktopContent: {
    flexDirection: 'row',
    flex: 1,
    minHeight: 0, // Prevent overflow
  },
  desktopLeftPanel: {
    width: '30%',
    minWidth: 280, // Increased minimum width to prevent text overlap
    maxWidth: 400, // Increased maximum width for larger screens
    paddingRight: 20,
    borderRightWidth: 1,
    borderRightColor: '#e2e8f0',
    overflow: 'hidden', // Prevent content overflow
  },
  desktopSearchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    marginBottom: 12,
  },
  desktopSearchIcon: {
    fontSize: 18,
    marginRight: 12,
    color: '#64748b',
  },
  desktopSearchInput: {
    fontSize: 16,
    color: '#1e293b',
  },
  desktopSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  desktopDoctorsList: {
    flex: 1,
  },
  desktopDoctorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  desktopDoctorAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  desktopDoctorAvatarText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 16,
  },
  desktopUnreadBadge: {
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
  desktopUnreadCount: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  desktopDoctorInfo: {
    flex: 1,
  },
  desktopDoctorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
    flexWrap: 'wrap',
    flexShrink: 1,
  },
  desktopDoctorSpecialization: {
    fontSize: 12,
    color: '#64748b',
    flexWrap: 'wrap',
    flexShrink: 1,
  },
  desktopEmptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  desktopEmptyStateIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  desktopEmptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
    textAlign: 'center',
  },
  desktopRefreshButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    marginTop: 16,
  },
  desktopRefreshButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  desktopRightPanel: {
    width: '70%',
    minWidth: 450, // Increased minimum width to prevent text overlap
    paddingLeft: 20,
    overflow: 'hidden', // Prevent content overflow
  },
  desktopConversationsList: {
    flex: 1,
  },
  desktopConversationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  desktopConversationAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  desktopConversationAvatarText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 16,
  },
  desktopConversationContent: {
    flex: 1,
  },
  desktopConversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  desktopConversationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  desktopConversationTime: {
    fontSize: 12,
    color: '#64748b',
  },
  desktopLastMessage: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
    flexWrap: 'wrap',
    flexShrink: 1,
  },
  desktopConversationUnreadBadge: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  desktopConversationUnreadCount: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  desktopEmptyStateSubtext: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 24,
  },
});

