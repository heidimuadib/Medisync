import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Modal, 
  TouchableOpacity, 
  Animated, 
  Dimensions,
  Platform
} from 'react-native';
import { CheckCircle2, Calendar, User, Building2, X, LucideProps } from 'lucide-react-native';
import { appointmentTheme } from '../../theme';

// Helper for Lucide icon colors to avoid TS errors
const iconProps = (color: string): any => ({
  color,
  stroke: color
});

interface AppointmentSuccessModalProps {
  visible: boolean;
  onClose: () => void;
  appointment: {
    status: string;
    appointmentDate: string;
    doctor?: {
      firstName?: string;
      lastName?: string;
      specialization?: string;
    };
    clinicName?: string;
  } | null;
  title?: string;
  buttonLabel?: string;
}

const AppointmentSuccessModal: React.FC<AppointmentSuccessModalProps> = ({
  visible,
  onClose,
  appointment,
  title = "Appointment Approved",
  buttonLabel = "Great, thanks!"
}) => {
  const [animation] = React.useState(new Animated.Value(0));

  React.useEffect(() => {
    if (visible) {
      Animated.spring(animation, {
        toValue: 1,
        useNativeDriver: true,
        tension: 50,
        friction: 7
      }).start();
    } else {
      animation.setValue(0);
    }
  }, [visible]);

  if (!appointment) return null;

  const formatDate = (dateString: string) => {
    try {
      const [year, month, day] = dateString.split('-');
      const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      return date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (e) {
      return dateString;
    }
  };

  const modalScale = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1]
  });

  const modalOpacity = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1]
  });

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity 
          style={styles.backdrop} 
          activeOpacity={1} 
          onPress={onClose} 
        />
        
        <Animated.View style={[
          styles.content,
          {
            opacity: modalOpacity,
            transform: [{ scale: modalScale }]
          }
        ]}>
          <TouchableOpacity 
            style={styles.closeButton} 
            onPress={onClose}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <X size={20} {...iconProps('#94a3b8')} />
          </TouchableOpacity>

          <View style={styles.header}>
            <View style={styles.iconContainer}>
              <CheckCircle2 size={48} {...iconProps('#10b981')} strokeWidth={2.5} />
            </View>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>The appointment has been successfully updated and confirmed.</Text>
          </View>

          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <View style={styles.detailIcon}>
                <Calendar size={18} {...iconProps('#3b82f6')} />
              </View>
              <View style={styles.detailTextContainer}>
                <Text style={styles.detailLabel}>Date</Text>
                <Text style={styles.detailValue}>{formatDate(appointment.appointmentDate)}</Text>
              </View>
            </View>

            {appointment.doctor && (
              <View style={{...styles.detailRow, borderBottomWidth: 1, borderBottomColor: '#f1f5f9'}}>
                <View style={styles.detailIcon}>
                  <User size={18} {...iconProps('#8b5cf6')} />
                </View>
                <View style={styles.detailTextContainer}>
                  <Text style={styles.detailLabel}>Doctor</Text>
                  <Text style={styles.detailValue}>
                    Dr. {appointment.doctor.firstName} {appointment.doctor.lastName}
                    {appointment.doctor.specialization ? ` (${appointment.doctor.specialization})` : ''}
                  </Text>
                </View>
              </View>
            )}

            <View style={{...styles.detailRow, borderBottomWidth: 0}}>
              <View style={styles.detailIcon}>
                <Building2 size={18} {...iconProps('#f59e0b')} />
              </View>
              <View style={styles.detailTextContainer}>
                <Text style={styles.detailLabel}>Clinic / Department</Text>
                <Text style={styles.detailValue}>{appointment.clinicName || 'GYS Pharma Clinic'}</Text>
              </View>
            </View>
          </View>

          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={onClose}
            activeOpacity={0.8}
          >
            <Text style={styles.actionButtonText}>{buttonLabel}</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.6)'
  },
  content: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    width: '100%',
    maxWidth: 400,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
    position: 'relative'
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 10
  },
  header: {
    alignItems: 'center',
    marginBottom: 24
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ecfdf5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
    marginBottom: 8
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 10
  },
  detailsContainer: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#f1f5f9'
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1
  },
  detailTextContainer: {
    flex: 1
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155'
  },
  actionButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700'
  }
});

export default AppointmentSuccessModal;
