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
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { getApiUrl } from '../../utils/networkConfig';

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
  const { user } = useAuth();
  const navigation = useNavigation();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [conversations, setConversations] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredDoctors, setFilteredDoctors] = useState<Doctor[]>([]);

  useEffect(() => {
    fetchDoctors();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredDoctors(doctors);
    } else {
      const filtered = doctors.filter(doctor =>
        `${doctor.first_name} ${doctor.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doctor.specialization.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredDoctors(filtered);
    }
  }, [searchQuery, doctors]);

  // Fetch doctors from database
  const fetchDoctors = async () => {
    try {
      setLoading(true);
      const token = await SecureStore.getItemAsync('access_token');
      
      if (!token) {
        console.error('No access token found');
        return;
      }

      const apiUrl = getApiUrl('/users/doctors/conversations');
      console.log('Fetching doctors from:', apiUrl);
      
      const response = await axios.get(apiUrl, {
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
          specialization: doctor.specialization || 'General',
          lastMessage: doctor.lastMessage || 'No messages yet',
          lastMessageTime: doctor.lastMessageTime,
          unreadCount: doctor.unreadCount || 0,
          isOnline: false, // This would be updated with real-time online status
          lastSeen: doctor.lastSeen || 'No recent activity'
        }));
        
        // Separate doctors with conversations and sort by last message time
        const withConversations = doctorsData
          .filter((doctor: Doctor) => doctor.lastMessage && doctor.lastMessage !== 'No messages yet')
          .sort((a, b) => {
            if (!a.lastMessageTime || !b.lastMessageTime) return 0;
            return new Date(b.lastMessageTime).getTime() - new Date(a.lastMessageTime).getTime();
          });
        
        const withoutConversations = doctorsData.filter((doctor: Doctor) => 
          !doctor.lastMessage || doctor.lastMessage === 'No messages yet'
        );
        
        // Set all doctors for the carousel, conversations for the list
        setDoctors(doctorsData);
        setFilteredDoctors(doctorsData);
        setConversations(withConversations);
        
        // Log conversation data for debugging
        console.log('Doctors with conversations:', withConversations.length);
        console.log('Doctors without conversations:', withoutConversations.length);
        if (withConversations.length > 0) {
          console.log('Sample conversation:', withConversations[0]);
        }
      } else {
        console.log('No doctors data or invalid response format');
        setDoctors([]);
        setFilteredDoctors([]);
        setConversations([]);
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
    } finally {
      setLoading(false);
    }
  };

  const handleDoctorPress = (doctor: Doctor) => {
    navigation.navigate('Chat', {
      doctorId: doctor.id,
      doctorName: `${doctor.first_name} ${doctor.last_name}`,
    });
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const messageTime = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - messageTime.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Loading messages...</Text>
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
            {user?.first_name?.charAt(0)}{user?.last_name?.charAt(0)}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search doctors..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#9ca3af"
          />
        </View>
      </View>

      {/* Available Doctors (Horizontal Carousel) */}
      <View style={styles.carouselSection}>
        <Text style={styles.sectionTitle}>Available Doctors</Text>
        {filteredDoctors.length > 0 ? (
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
                    {item.first_name.charAt(0)}{item.last_name.charAt(0)}
                  </Text>
                  {item.unreadCount > 0 && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadCount}>{item.unreadCount}</Text>
                    </View>
                  )}
                  {item.isOnline && <View style={styles.onlineIndicator} />}
                </View>
                
                {/* Doctor Info */}
                <Text style={styles.doctorName} numberOfLines={1}>
                  Dr. {item.first_name} {item.last_name}
                </Text>
                <Text style={styles.doctorSpecialization} numberOfLines={1}>
                  {item.specialization}
                </Text>
              </TouchableOpacity>
            )}
            keyExtractor={(item) => item.id}
          />
        ) : (
          <View style={styles.emptyCarouselState}>
            <Text style={styles.emptyStateText}>No doctors available</Text>
            <Text style={styles.emptyStateSubtext}>Check back later</Text>
          </View>
        )}
      </View>

      {/* Recent Conversations */}
      <View style={styles.conversationsSection}>
        <Text style={styles.sectionTitle}>Recent Conversations</Text>
        {conversations.length > 0 ? (
          conversations.map((doctor) => (
            <TouchableOpacity
              key={doctor.id}
              style={styles.conversationItem}
              onPress={() => handleDoctorPress(doctor)}
              activeOpacity={0.7}
            >
              {/* Avatar */}
              <View style={styles.conversationAvatar}>
                <Text style={styles.conversationAvatarText}>
                  {doctor.first_name.charAt(0)}{doctor.last_name.charAt(0)}
                </Text>
                {doctor.unreadCount > 0 && (
                  <View style={styles.conversationUnreadBadge}>
                    <Text style={styles.conversationUnreadCount}>{doctor.unreadCount}</Text>
                  </View>
                )}
              </View>
              
              {/* Conversation Details */}
              <View style={styles.conversationDetails}>
                <View style={styles.conversationHeader}>
                  <Text style={styles.conversationName}>
                    Dr. {doctor.first_name} {doctor.last_name}
                  </Text>
                  {doctor.lastMessageTime && (
                    <Text style={styles.conversationTime}>
                      {formatTimeAgo(doctor.lastMessageTime)}
                    </Text>
                  )}
                </View>
                
                {doctor.lastMessage && doctor.lastMessage !== 'No messages yet' ? (
                  <Text style={styles.lastMessage} numberOfLines={1}>
                    {doctor.lastMessage}
                  </Text>
                ) : (
                  <Text style={styles.noMessageText} numberOfLines={1}>
                    Start a conversation
                  </Text>
                )}
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.emptyConversationsState}>
            <Text style={styles.emptyStateText}>No conversations yet</Text>
            <Text style={styles.emptyStateSubtext}>Start a conversation with your doctor</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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

  // Main Container
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },

  // Modern Blue Header
  header: {
    backgroundColor: '#3b82f6',
    paddingTop: 50,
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 25,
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
    marginBottom: 8,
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
    marginRight: 16,
    width: 80,
  },
  avatarContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    position: 'relative',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
  unreadBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  unreadCount: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#10b981',
    borderWidth: 2,
    borderColor: '#ffffff',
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
  emptyCarouselState: {
    paddingHorizontal: 20,
    alignItems: 'center',
    marginTop: 20,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#64748b',
    marginBottom: 4,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#94a3b8',
  },

  // Recent Conversations
  conversationsSection: {
    backgroundColor: '#ffffff',
    paddingTop: 16,
    flex: 0,
    marginTop: 8,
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
    position: 'relative',
  },
  conversationAvatarText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  conversationUnreadBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  conversationUnreadCount: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  conversationDetails: {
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
     emptyConversationsState: {
     paddingHorizontal: 20,
     paddingVertical: 40,
     alignItems: 'center',
   },
   emptyStateText: {
     fontSize: 16,
     fontWeight: '600',
     color: '#64748b',
     marginBottom: 8,
   },
   emptyStateSubtext: {
     fontSize: 14,
     color: '#94a3b8',
   },
   noMessageText: {
     fontSize: 14,
     color: '#94a3b8',
     fontStyle: 'italic',
     lineHeight: 20,
   },
 });

