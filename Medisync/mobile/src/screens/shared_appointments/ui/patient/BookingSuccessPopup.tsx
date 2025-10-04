import React from 'react';
import { View, Text, TouchableOpacity, Modal } from 'react-native';
import { appointmentTheme, commonStyles } from '../../theme';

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
        padding: appointmentTheme.spacing.lg,
      }}>
        <View style={[
          commonStyles.card,
          {
            backgroundColor: appointmentTheme.colors.white,
            padding: appointmentTheme.spacing.xl,
            alignItems: 'center',
            maxWidth: 320,
            width: '100%',
            ...appointmentTheme.shadows.xl,
          }
        ]}>
          <View style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: appointmentTheme.colors.successLight,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: appointmentTheme.spacing.lg,
          }}>
            <Text style={{ fontSize: 36 }}>✅</Text>
          </View>
          
          <Text style={[
            commonStyles.textPrimary,
            {
              fontSize: 20,
              fontWeight: '800',
              marginBottom: appointmentTheme.spacing.sm,
              textAlign: 'center',
            }
          ]}>
            Appointment Booked!
          </Text>
          
          <Text style={[
            commonStyles.textSecondary,
            {
              textAlign: 'center',
              marginBottom: appointmentTheme.spacing.xl,
              lineHeight: 20,
            }
          ]}>
            Your appointment has been successfully booked. We'll send you reminders before your visit.
          </Text>
          
          <TouchableOpacity
            onPress={onClose}
            style={[
              commonStyles.buttonPrimary,
              {
                backgroundColor: appointmentTheme.colors.success,
                paddingHorizontal: appointmentTheme.spacing.xl,
                paddingVertical: appointmentTheme.spacing.md,
                minWidth: 120,
              }
            ]}
          >
            <Text style={[
              commonStyles.buttonTextPrimary,
              { textAlign: 'center' }
            ]}>
              Got it
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default BookingSuccessPopup;