import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Modal, Alert } from 'react-native';
import { Bell } from 'lucide-react-native';
import { useAuth } from '../../../../context/AuthContext';
import { useSocket } from '../../../../context/SocketContext';
import { secureStorage } from '../../../../utils/secureStorage';
import axios from 'axios';
import { getApiUrl } from '../../../../utils/networkConfig';
import notificationService, { NotificationService } from '../../../../services/notificationService';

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
      const sanitizedData = (response.data as Notification[]).map(n => ({
        ...n,
        message: sanitizeNotificationMessage(n.message)
      }));
      setNotifications(sanitizedData);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  // Helper to check if notification ID is a real database UUID (not locally generated)
  const isRealNotificationId = (id: string): boolean => {
    // Locally generated IDs start with 'queue-called-', 'queue-recall-', or 'appointment-approved-'
    if (id.startsWith('queue-called-') || id.startsWith('queue-recall-') || id.startsWith('queue-') || id.startsWith('appointment-approved-')) {
      return false;
    }
    // Check if it looks like a UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return uuidRegex.test(id);
  };

  // Mark notification as read
  const markAsRead = async (notificationId: string) => {
    try {
      // Only call API for real database notifications
      if (isRealNotificationId(notificationId)) {
        const token = await secureStorage.getItem('access_token');
        await axios.post(getApiUrl('/notifications/mark-read'), 
          { notification_id: notificationId },
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
      }
      
      // Update local state for all notifications
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId ? { ...n, is_read: true } : n
        )
      );
    } catch (error) {
      console.error('Error marking notification as read:', error);
      // Still update local state even if API fails
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId ? { ...n, is_read: true } : n
        )
      );
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    const unreadNotifications = notifications.filter(n => !n.is_read);
    if (unreadNotifications.length === 0) return;

    try {
      const token = await secureStorage.getItem('access_token');
      
      // Only call API for real database notifications (UUIDs)
      const realNotifications = unreadNotifications.filter(n => isRealNotificationId(n.id));
      
      if (realNotifications.length > 0) {
        await Promise.all(
          realNotifications.map(n =>
            axios.post(getApiUrl('/notifications/mark-read'), 
              { notification_id: n.id },
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              }
            )
          )
        );
      }
      
      // Update local state - mark all as read (including local notifications)
      setNotifications(prev => 
        prev.map(n => ({ ...n, is_read: true }))
      );
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      // Still update local state even if API fails
      setNotifications(prev => 
        prev.map(n => ({ ...n, is_read: true }))
      );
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
    
    // Join patient-specific appointment and queue rooms to receive updates/notifications
    socket.emit('appointment:join', { userId: user.id });
    socket.emit('join', { room: `queue:patient:${user.id}` });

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

    // Listen for queue call notifications — only fire for THIS patient
    const handleQueueCalled = (data: any) => {
      // OWNERSHIP CHECK: verify the call is actually for the current user
      const calledPatientUserId =
        data?.queueEntry?.patient_user_id ||
        data?.patientUserId ||
        data?.patient_user_id;
      if (calledPatientUserId && calledPatientUserId !== user.id) {
        // This call is for a different patient — ignore silently
        console.log('[NotificationPopover] Ignoring queue:patient_called for different patient:', calledPatientUserId);
        return;
      }

      const notification: Notification = {
        id: `queue-called-${Date.now()}`,
        user_id: user.id,
        notification_type: 'QUEUE_UPDATE',
        title: 'You are being called!',
        message: data.message || 'Dr. is ready to see you. Please proceed to the consultation room.',
        is_read: false,
        created_at: new Date().toISOString()
      };
      
      setNotifications(prev => [notification, ...prev]);
      
      // Show local notification
      notificationService.scheduleLocalNotification(
        'You are being called!',
        data.message || 'Dr. is ready to see you. Please proceed to the consultation room.',
        { notificationId: notification.id, type: 'QUEUE_UPDATE' }
      );
    };

    // Listen for queue recall notifications — only fire for THIS patient
    const handleQueueRecalled = (data: any) => {
      // OWNERSHIP CHECK: verify the recall is actually for the current user
      const recalledPatientUserId =
        data?.queueEntry?.patient_user_id ||
        data?.patientUserId ||
        data?.patient_user_id;
      if (recalledPatientUserId && recalledPatientUserId !== user.id) {
        console.log('[NotificationPopover] Ignoring queue:patient_recalled for different patient:', recalledPatientUserId);
        return;
      }

      const notification: Notification = {
        id: `queue-recall-${Date.now()}`,
        user_id: user.id,
        notification_type: 'QUEUE_UPDATE',
        title: '🔔 Recall: Please proceed immediately!',
        message: data.message || 'You are being urgently recalled to the consultation room.',
        is_read: false,
        created_at: new Date().toISOString()
      };
      
      setNotifications(prev => [notification, ...prev]);
      
      // Show local notification with urgency
      notificationService.scheduleLocalNotification(
        '🔔 Recall: Please proceed immediately!',
        data.message || 'You are being urgently recalled to the consultation room.',
        { notificationId: notification.id, type: 'QUEUE_UPDATE' }
      );
    };

    // Listen for appointment approval notifications
    const handleAppointmentApproved = (data: any) => {
      const msg = data?.message || data?.appointment?.message || 'Your appointment has been approved.';
      const sanitizedMessage = NotificationService.sanitizeMessage(msg);
      
      const notification: Notification = {
        id: `appointment-approved-${Date.now()}`,
        user_id: user.id,
        notification_type: 'APPOINTMENT_UPDATE',
        title: 'Appointment Approved! 📅',
        message: sanitizedMessage,
        is_read: false,
        created_at: new Date().toISOString()
      };
      
      setNotifications(prev => [notification, ...prev]);
      
      // Show local push notification
      notificationService.scheduleLocalNotification(
        'Appointment Approved! 📅',
        sanitizedMessage,
        { notificationId: notification.id, type: 'APPOINTMENT_UPDATE' }
      );
    };

    socket.on('notification:new', handleNewNotification);
    socket.on('queue:patient_called', handleQueueCalled);
    socket.on('queue:patient_recalled', handleQueueRecalled);
    socket.on('appointment:approved', handleAppointmentApproved);

    return () => {
      socket.emit('notifications:leave', { userId: user.id });
      socket.emit('leave', { room: `queue:patient:${user.id}` });
      socket.off('notification:new', handleNewNotification);
      socket.off('queue:patient_called', handleQueueCalled);
      socket.off('queue:patient_recalled', handleQueueRecalled);
      socket.off('appointment:approved', handleAppointmentApproved);
    };
  }, [socket, user?.id]);

  // Helper to sanitize notification messages (Remove time info if it only has a date)
  const sanitizeNotificationMessage = (message: string): string => {
    if (!message) return '';
    
    // 1. Remove specific time components that appear in backend timestamps
    // Catch patterns like "00:00", "00:00:00", "GMT", "UTC", etc.
    let sanitized = message.replace(/\s+\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM|am|pm|GMT|UTC)?/gi, '');
    sanitized = sanitized.replace(/\s+(?:GMT|UTC)\b/gi, '');
    
    // 2. Remove time patterns like "at 10:00 AM", "for 9:00", "at 2:30pm", etc.
    const timeRegex = /\s+(?:at|on|for|time:?)\s+\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?/gi;
    sanitized = sanitized.replace(timeRegex, '');
    
    // 3. Catch loose time strings that might not have a prefix
    sanitized = sanitized.replace(/\b\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?\b/gi, '');
    
    // 4. Remove "Coordinated Time" lines (often added by backend/systems)
    sanitized = sanitized.replace(/Coordinated Time:?.*$/gi, '');
    
    // 5. Remove any trailing prepositions left over at the end of the sentence
    sanitized = sanitized.replace(/\s+(?:at|for|on|time:?)\.?\s*$/gi, '.');
    
    // 6. Clean up multiple spaces and trim
    sanitized = sanitized.replace(/\s{2,}/g, ' ').trim();
    
    // 7. Final cleanup: Ensure the sentence doesn't end with a comma/colon and add a period if missing
    sanitized = sanitized.replace(/[,:]\s*$/, '');
    if (sanitized && !sanitized.endsWith('.') && !sanitized.endsWith('!') && !sanitized.endsWith('?')) {
      sanitized += '.';
    }
    
    return sanitized;
  };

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
              <View style={styles.headerActions}>
                {unreadCount > 0 && (
                  <TouchableOpacity
                    onPress={markAllAsRead}
                    style={styles.markAllButton}
                  >
                    <Text style={styles.markAllText}>Mark all as read</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={() => setIsOpen(false)}
                  style={styles.closeButton}
                >
                  <Text style={styles.closeIcon}>✕</Text>
                </TouchableOpacity>
              </View>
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  markAllButton: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
    backgroundColor: '#f3f4f6',
  },
  markAllText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#3b82f6',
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
        <Text style={{ color: 'white', fontSize: 18, fontWeight: 'bold' }}>GSY Pharma</Text>
        <NotificationPopover />
      </View>
      <View style={{ padding: 32 }}>
        <Text style={{ fontSize: 24, fontWeight: '600', color: '#111827', marginBottom: 16 }}>Welcome to the Patient Dashboard</Text>
        <Text style={{ color: '#374151' }}>This is a demo of the notification popover. Tap the bell icon in the top right to view your notifications.</Text>
      </View>
    </View>
  );
}
