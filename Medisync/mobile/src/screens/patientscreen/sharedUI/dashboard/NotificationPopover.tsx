import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Modal, Alert } from 'react-native';
import { Bell } from 'lucide-react-native';
import { useAuth } from '../../../../context/AuthContext';
import { useSocket } from '../../../../context/SocketContext';
import { secureStorage } from '../../../../utils/secureStorage';
import axios from 'axios';
import { getApiUrl } from '../../../../utils/networkConfig';
import notificationService from '../../../../services/notificationService';

interface Notification {
  id: string;
  user_id: string;
  notification_type: string;
  title: string;
  message: string;
  is_read: boolean;
  related_entity_id?: string;
  created_at: string;
}

export function NotificationPopover() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const { socket } = useSocket();

  // Initialize notification service
  useEffect(() => {
    notificationService.initialize();
  }, []);

  // Fetch notifications from backend
  const fetchNotifications = async () => {
    if (!user?.id) return;
    
    try {
      setLoading(true);
      const token = await secureStorage.getItem('access_token');
      const response = await axios.get(getApiUrl('/notifications'), {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setNotifications(response.data as Notification[]);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  // Mark notification as read
  const markAsRead = async (notificationId: string) => {
    try {
      const token = await secureStorage.getItem('access_token');
      await axios.post(getApiUrl('/notifications/mark-read'), 
        { notification_id: notificationId },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      
      // Update local state
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId ? { ...n, is_read: true } : n
        )
      );
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  // Handle notification click
  const handleNotificationPress = (notification: Notification) => {
    if (!notification.is_read) {
      markAsRead(notification.id);
    }
    
    // Handle different notification types
    switch (notification.notification_type) {
      case 'QUEUE_UPDATE':
        Alert.alert(notification.title, notification.message);
        break;
      case 'APPOINTMENT_REMINDER':
        Alert.alert(notification.title, notification.message);
        break;
      default:
        Alert.alert(notification.title, notification.message);
    }
  };

  // Socket listeners for real-time notifications
  useEffect(() => {
    if (!socket || !user?.id) return;

    // Join patient's notification room
    socket.emit('notifications:join', { userId: user.id });

    // Listen for new notifications
    const handleNewNotification = (notification: Notification) => {
      setNotifications(prev => [notification, ...prev]);
      
      // Show push notification
      notificationService.scheduleLocalNotification(
        notification.title,
        notification.message,
        { notificationId: notification.id, type: notification.notification_type }
      );
    };

    // Listen for queue call notifications
    const handleQueueCalled = (data: any) => {
      const notification: Notification = {
        id: `queue-${Date.now()}`,
        user_id: user.id,
        notification_type: 'QUEUE_UPDATE',
        title: 'You are being called!',
        message: data.message || 'Dr. is ready to see you. Please proceed to the consultation room.',
        is_read: false,
        created_at: new Date().toISOString()
      };
      
      setNotifications(prev => [notification, ...prev]);
      
      // Show push notification
      notificationService.scheduleLocalNotification(
        'You are being called!',
        'Dr. is ready to see you. Please proceed to the consultation room.',
        { notificationId: notification.id, type: 'QUEUE_UPDATE' }
      );
    };

    socket.on('notification:new', handleNewNotification);
    socket.on('queue:patient_called', handleQueueCalled);

    return () => {
      socket.emit('notifications:leave', { userId: user.id });
      socket.off('notification:new', handleNewNotification);
      socket.off('queue:patient_called', handleQueueCalled);
    };
  }, [socket, user?.id]);

  // Fetch notifications on mount and when modal opens
  useEffect(() => {
    fetchNotifications();
  }, [user?.id]);

  // Unread count
  const unreadCount = notifications.filter(n => !n.is_read).length;

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'just now';
    if (diffInMinutes < 60) return `${diffInMinutes} minutes ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)} hours ago`;
    return `${Math.floor(diffInMinutes / 1440)} days ago`;
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.bellButton}
        onPress={() => setIsOpen(true)}
        activeOpacity={0.7}
      >
        <Bell size={18} {...({ color: '#0f172a' } as any)} />
        {unreadCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unreadCount}</Text>
          </View>
        )}
      </TouchableOpacity>

      <Modal
        visible={isOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsOpen(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Notifications</Text>
              <TouchableOpacity
                onPress={() => setIsOpen(false)}
                style={styles.closeButton}
              >
                <Text style={styles.closeIcon}>✕</Text>
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.notificationsList}>
              {loading ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>Loading notifications...</Text>
                </View>
              ) : notifications.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>No notifications</Text>
                </View>
              ) : (
                notifications.map((notification) => (
                  <TouchableOpacity
                    key={notification.id}
                    style={[
                      styles.notificationItem,
                      !notification.is_read && styles.unreadNotification
                    ]}
                    onPress={() => handleNotificationPress(notification)}
                  >
                    <View style={styles.avatarPlaceholder}>
                      <Text style={styles.avatarText}>
                        {notification.notification_type === 'QUEUE_UPDATE' ? '🏥' : '📋'}
                      </Text>
                    </View>
                    <View style={styles.notificationContent}>
                      <Text style={styles.notificationText}>
                        <Text style={styles.userName}>{notification.title}</Text>
                      </Text>
                      <Text style={styles.notificationMessage}>{notification.message}</Text>
                      <Text style={styles.timestamp}>{formatTimestamp(notification.created_at)}</Text>
                    </View>
                    {!notification.is_read && (
                      <View style={styles.unreadDot} />
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  bellButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bellIcon: {
    fontSize: 22,
    color: '#0f172a',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#1f2937',
  },
  badgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
    boxShadow: '0px 2px 8px rgba(0,0,0,0.25)',
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
    borderRadius: 4,
  },
  closeIcon: {
    fontSize: 16,
    color: '#6b7280',
  },
  notificationsList: {
    maxHeight: 320,
  },
  emptyState: {
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    color: '#9ca3af',
    fontSize: 14,
  },
  notificationItem: {
    flexDirection: 'row',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    alignItems: 'flex-start',
    backgroundColor: 'white',
  },
  unreadNotification: {
    backgroundColor: '#fef3c7',
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 16,
  },
  notificationContent: {
    flex: 1,
  },
  notificationText: {
    fontSize: 14,
    color: '#111827',
    lineHeight: 20,
  },
  notificationMessage: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
    lineHeight: 18,
  },
  userName: {
    fontWeight: '500',
  },
  timestamp: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 4,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ef4444',
    marginLeft: 8,
    marginTop: 4,
  },
});

// Demo App layout
export default function App() {
  return (
    <View style={{ flex: 1, backgroundColor: '#f3f4f6' }}>
      <View style={{ backgroundColor: '#1f2937', padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: 'white', fontSize: 18, fontWeight: 'bold' }}>Medisync</Text>
        <NotificationPopover />
      </View>
      <View style={{ padding: 32 }}>
        <Text style={{ fontSize: 24, fontWeight: '600', color: '#111827', marginBottom: 16 }}>Welcome to the Patient Dashboard</Text>
        <Text style={{ color: '#374151' }}>This is a demo of the notification popover. Tap the bell icon in the top right to view your notifications.</Text>
      </View>
    </View>
  );
}
