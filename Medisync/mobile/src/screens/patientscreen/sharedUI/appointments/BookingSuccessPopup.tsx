import React from 'react';
import { View, Text, TouchableOpacity, Modal } from 'react-native';

interface BookingSuccessPopupProps {
  visible: boolean;
  onClose: () => void;
}

export const BookingSuccessPopup: React.FC<BookingSuccessPopupProps> = ({ visible, onClose }) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={{
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
      }}>
        <View style={{
          backgroundColor: 'white',
          borderRadius: 16,
          padding: 24,
          alignItems: 'center',
          maxWidth: 320,
          width: '100%',
          shadowColor: '#000',
          shadowOpacity: 0.1,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 10 },
        }}>
          <View style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: '#d1fae5',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
          }}>
            <Text style={{ fontSize: 36 }}>✅</Text>
          </View>
          
          <Text style={{
            fontSize: 20,
            fontWeight: '800',
            color: '#111827',
            marginBottom: 8,
            textAlign: 'center',
          }}>
            Appointment Booked!
          </Text>
          
          <Text style={{
            color: '#6b7280',
            textAlign: 'center',
            marginBottom: 24,
            lineHeight: 20,
          }}>
            Your appointment has been successfully booked. We'll send you reminders before your visit.
          </Text>
          
          <TouchableOpacity
            onPress={onClose}
            style={{
              backgroundColor: '#10b981',
              paddingHorizontal: 32,
              paddingVertical: 12,
              borderRadius: 12,
              minWidth: 120,
            }}
          >
            <Text style={{
              color: 'white',
              fontWeight: '700',
              textAlign: 'center',
            }}>
              Got it
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};


