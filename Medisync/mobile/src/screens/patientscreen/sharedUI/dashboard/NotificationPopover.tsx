import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Modal } from 'react-native';

// Mock notification data
const mockNotifications = [
  {
    id: '1',
    userAvatarUrl: 'https://randomuser.me/api/portraits/men/32.jpg',
    userName: 'Juan Dela Cruz',
    actionText: 'commented on your post',
    timestamp: '2 hours ago',
  },
  {
    id: '2',
    userAvatarUrl: 'https://randomuser.me/api/portraits/women/44.jpg',
    userName: 'Maria Santos',
    actionText: 'liked your photo',
    timestamp: '1 hour ago',
  },
  {
    id: '3',
    userAvatarUrl: 'https://randomuser.me/api/portraits/men/65.jpg',
    userName: 'Pedro Reyes',
    actionText: 'sent you a message',
    timestamp: 'just now',
  },
];

export function NotificationPopover() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState(mockNotifications);

  // Unread count (all for demo)
  const unreadCount = notifications.length;

  const handlePress = () => {
    console.log('NotificationPopover pressed, current state:', isOpen);
    setIsOpen(true);
    console.log('Modal should now be open');
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.bellButton}
        onPress={handlePress}
        activeOpacity={0.7}
      >
        <Text style={styles.bellIcon}>🔔</Text>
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
              {notifications.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>No notifications</Text>
                </View>
              ) : (
                notifications.map((n) => (
                  <View key={n.id} style={styles.notificationItem}>
                    <View style={styles.avatarPlaceholder}>
                      <Text style={styles.avatarText}>
                        {n.userName.charAt(0)}
                      </Text>
                    </View>
                    <View style={styles.notificationContent}>
                      <Text style={styles.notificationText}>
                        <Text style={styles.userName}>{n.userName}</Text> {n.actionText}
                      </Text>
                      <Text style={styles.timestamp}>{n.timestamp}</Text>
                    </View>
                  </View>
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
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'transparent',
  },
  bellIcon: {
    fontSize: 24,
    color: 'white',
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
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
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
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  notificationContent: {
    flex: 1,
  },
  notificationText: {
    fontSize: 14,
    color: '#111827',
    lineHeight: 20,
  },
  userName: {
    fontWeight: '500',
  },
  timestamp: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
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
