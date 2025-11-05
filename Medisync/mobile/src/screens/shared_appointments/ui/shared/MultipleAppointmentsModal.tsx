import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, Platform, useWindowDimensions } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { DoctorAppointment } from '../../types/appointment.types';
import { AppointmentStatus } from '../../types/appointment.types';

interface MultipleAppointmentsModalProps {
  visible: boolean;
  appointments: DoctorAppointment[] | null;
  date: string | null;
  onClose: () => void;
  onAppointmentPress: (appointment: DoctorAppointment) => void;
  modalHeight?: number;
}

// Helper function for status colors
const getStatusColor = (status: AppointmentStatus | string) => {
  switch (status) {
    case AppointmentStatus.APPROVED:
    case AppointmentStatus.SCHEDULED:
    case 'APPROVED':
    case 'SCHEDULED':
      return '#10B981';
    case AppointmentStatus.COMPLETED:
    case 'COMPLETED':
      return '#3B82F6';
    case AppointmentStatus.CANCELLED:
    case 'CANCELLED':
      return '#F59E0B';
    case AppointmentStatus.IN_PROGRESS:
    case 'IN_PROGRESS':
      return '#8B5CF6';
    default:
      return '#6B7280';
  }
};

export default function MultipleAppointmentsModal({
  visible,
  appointments,
  date,
  onClose,
  onAppointmentPress,
  modalHeight
}: MultipleAppointmentsModalProps) {
  const { width, height } = useWindowDimensions();
  const isSmallScreen = width < 375;
  const isMediumScreen = width >= 375 && width < 414;
  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Select Date';
    try {
      const date = new Date(dateString + 'T00:00:00');
      return date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const sortedAppointments = React.useMemo(() => {
    if (!appointments) return [];
    return [...appointments].sort((a, b) => {
      const timeA = (a as any).appointmentTime || '00:00';
      const timeB = (b as any).appointmentTime || '00:00';
      return timeA.localeCompare(timeB);
    });
  }, [appointments]);

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[
          styles.modalContent, 
          modalHeight && Platform.OS !== 'web' ? { height: modalHeight } : undefined
        ]}>
          {/* Header - Fixed */}
          <View style={styles.modalHeader}>
            <View style={styles.headerContent}>
              <View style={styles.headerIconContainer}>
                <Text style={styles.headerIcon} allowFontScaling={false}>📅</Text>
              </View>
              <View style={styles.headerTextContainer}>
                <Text style={styles.modalTitle}>
                  {formatDate(date)}
                </Text>
                <Text style={styles.modalSubtitle}>
                  {appointments?.length || 0} Appointment{(appointments?.length || 0) > 1 ? 's' : ''} Scheduled
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Quick Stats Summary - Fixed */}
          {appointments && appointments.length > 1 && (
            <View style={styles.statsContainer}>
              {['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map((status) => {
                const count = appointments.filter(apt => apt.status === status).length;
                if (count === 0) return null;
                return (
                  <View key={status} style={styles.statItem}>
                    <View style={[styles.statDot, { backgroundColor: getStatusColor(status) }]} />
                    <Text style={styles.statText}>{count} {status}</Text>
                  </View>
                );
              })}
            </View>
          )}

          {/* Scrollable Content */}
          <ScrollView 
            style={styles.appointmentList}
            contentContainerStyle={styles.appointmentListContent}
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled={true}
            bounces={true}
          >
            {/* Timeline/Schedule View */}
            {appointments && appointments.length > 0 ? (
              <View style={styles.timelineContainer}>
                {sortedAppointments.map((apt: DoctorAppointment, index: number) => (
                  <TouchableOpacity
                    key={apt.id}
                    style={styles.timelineCard}
                    onPress={() => onAppointmentPress(apt)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.cardContent}>
                      <View style={styles.cardHeader}>
                        <View style={styles.cardHeaderLeft}>
                          <View style={styles.patientNameRow}>
                            <MaterialIcons name="person" size={18} color="#3B82F6" style={styles.detailIcon} />
                            <Text style={[styles.timelinePatientName, isSmallScreen && styles.timelinePatientNameSmall]}>
                              {apt.patient.firstName} {apt.patient.lastName}
                            </Text>
                          </View>
                          <View style={styles.patientInfoRow}>
                            {(apt as any).appointmentTime && (
                              <View style={styles.infoItem}>
                                <MaterialIcons name="access-time" size={16} color="#10B981" style={styles.detailIconSmall} />
                                <Text style={[styles.appointmentTimeCard, isSmallScreen && styles.appointmentTimeCardSmall]}>
                                  {(apt as any).appointmentTime}
                                </Text>
                              </View>
                            )}
                            {apt.patient.dateOfBirth && (
                              <View style={styles.infoItem}>
                                <MaterialIcons name="cake" size={16} color="#F59E0B" style={styles.detailIconSmall} />
                                <Text style={[styles.patientAge, isSmallScreen && styles.patientAgeSmall]}>
                                  {(() => {
                                    const dob = new Date(apt.patient.dateOfBirth);
                                    const today = new Date();
                                    let age = today.getFullYear() - dob.getFullYear();
                                    const monthDiff = today.getMonth() - dob.getMonth();
                                    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
                                      age--;
                                    }
                                    return `${age} years old`;
                                  })()}
                                </Text>
                              </View>
                            )}
                            {apt.patient.phoneNumber && (
                              <View style={styles.infoItem}>
                                <MaterialIcons name="phone" size={16} color="#8B5CF6" style={styles.detailIconSmall} />
                                <Text style={[styles.patientPhone, isSmallScreen && styles.patientPhoneSmall]}>
                                  {apt.patient.phoneNumber}
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>
                        <View style={[styles.timelineStatusBadge, { backgroundColor: getStatusColor(apt.status) }]}>
                          <Text style={[styles.timelineStatusText, isSmallScreen && styles.timelineStatusTextSmall]}>
                            {apt.status}
                          </Text>
                        </View>
                      </View>
                      
                      {apt.reasonForVisit && (
                        <View style={styles.reasonContainer}>
                          <View style={styles.reasonLabelRow}>
                            <MaterialIcons name="description" size={16} color="#6366F1" style={styles.detailIconSmall} />
                            <Text style={styles.reasonLabel}>Reason</Text>
                          </View>
                          <Text style={[styles.timelineReason, isSmallScreen && styles.timelineReasonSmall]} numberOfLines={2}>
                            {apt.reasonForVisit}
                          </Text>
                        </View>
                      )}
                      
                      <View style={styles.cardFooter}>
                        <View style={styles.footerLeft}>
                          {apt.patient.email && (
                            <View style={styles.emailRow}>
                              <MaterialIcons name="email" size={14} color="#EC4899" style={styles.detailIconSmall} />
                              <Text style={[styles.patientEmail, isSmallScreen && styles.patientEmailSmall]} numberOfLines={1}>
                                {apt.patient.email}
                              </Text>
                            </View>
                          )}
                        </View>
                        <TouchableOpacity 
                          style={styles.viewDetailsButton} 
                          activeOpacity={0.7}
                          onPress={() => onAppointmentPress(apt)}
                        >
                          <Text style={[styles.timelineAction, isSmallScreen && styles.timelineActionSmall]}>View Details</Text>
                          <MaterialIcons name="arrow-forward" size={14} color="#3B82F6" style={styles.detailIconSmall} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>No appointments for this date</Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Platform.OS === 'web' ? 24 : 16,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: Platform.OS === 'web' ? 20 : 24,
    padding: Platform.OS === 'web' ? 28 : 16,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 800 : '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 32,
    elevation: 16,
    ...(Platform.OS === 'web' ? { display: 'flex', height: 700, maxHeight: 700 } : {}),
    flexDirection: 'column',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 0,
    paddingBottom: Platform.OS === 'web' ? 16 : 12,
    borderBottomWidth: 2,
    borderBottomColor: '#F1F5F9',
    flexShrink: 0,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerIconContainer: {
    width: Platform.OS === 'web' ? 48 : 40,
    height: Platform.OS === 'web' ? 48 : 40,
    borderRadius: Platform.OS === 'web' ? 24 : 20,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Platform.OS === 'web' ? 12 : 10,
  },
  headerIcon: {
    fontSize: Platform.OS === 'web' ? 24 : 20,
    textAlign: 'center',
    includeFontPadding: false,
  },
  headerTextContainer: {
    flex: 1,
    flexShrink: 1,
  },
  modalTitle: {
    fontSize: Platform.OS === 'web' ? 28 : 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: Platform.OS === 'web' ? 4 : 2,
    letterSpacing: -0.5,
    lineHeight: Platform.OS === 'web' ? undefined : 22,
  },
  modalSubtitle: {
    fontSize: Platform.OS === 'web' ? 15 : 12,
    color: '#6B7280',
    fontWeight: '500',
    lineHeight: Platform.OS === 'web' ? undefined : 16,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
  },
  closeButtonText: {
    fontSize: 20,
    color: '#6B7280',
    fontWeight: '600',
    lineHeight: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 0,
    paddingBottom: Platform.OS === 'web' ? 12 : 8,
    flexShrink: 0,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  statDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  appointmentList: {
    flex: 1,
    minHeight: 200,
  },
  appointmentListContent: {
    paddingBottom: Platform.OS === 'web' ? 12 : 8,
    paddingTop: 0,
    flexGrow: 1,
  },
  timelineContainer: {
    paddingRight: 8,
    paddingTop: 4,
  },
  timelineCard: {
    flexDirection: 'row',
    marginBottom: Platform.OS === 'web' ? 16 : 10,
    backgroundColor: '#FFFFFF',
    borderRadius: Platform.OS === 'web' ? 16 : 14,
    padding: Platform.OS === 'web' ? 20 : 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    ...(Platform.OS === 'web' ? { 
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      minHeight: 120,
    } : {
      minHeight: 100,
    }),
  },
  cardContent: {
    flex: 1,
    width: '100%',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Platform.OS === 'web' ? 12 : 10,
  },
  cardHeaderLeft: {
    flex: 1,
    marginRight: 12,
  },
  patientNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  detailIcon: {
    marginRight: 8,
    width: 18,
    height: 18,
  },
  detailIconSmall: {
    marginRight: 6,
    width: 16,
    height: 16,
  },
  timelinePatientName: {
    fontSize: Platform.OS === 'web' ? 18 : 15,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.3,
    flex: 1,
  },
  timelinePatientNameSmall: {
    fontSize: 14,
  },
  patientInfoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  patientAge: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  patientAgeSmall: {
    fontSize: 11,
  },
  patientPhone: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '400',
  },
  patientPhoneSmall: {
    fontSize: 11,
  },
  timelineStatusBadge: {
    paddingHorizontal: Platform.OS === 'web' ? 12 : 10,
    paddingVertical: Platform.OS === 'web' ? 6 : 5,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  timelineStatusText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  timelineStatusTextSmall: {
    fontSize: 8,
    letterSpacing: 0.5,
  },
  reasonContainer: {
    marginBottom: Platform.OS === 'web' ? 12 : 10,
    paddingBottom: Platform.OS === 'web' ? 12 : 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  reasonLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  reasonLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  timelineReason: {
    fontSize: Platform.OS === 'web' ? 14 : 13,
    color: '#374151',
    lineHeight: Platform.OS === 'web' ? 20 : 18,
    fontWeight: '500',
  },
  timelineReasonSmall: {
    fontSize: 12,
    lineHeight: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'web' ? 12 : 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  footerLeft: {
    flex: 1,
  },
  appointmentTimeCard: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '600',
  },
  appointmentTimeCardSmall: {
    fontSize: 12,
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  patientEmail: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '400',
    flex: 1,
  },
  patientEmailSmall: {
    fontSize: 11,
  },
  viewDetailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#EFF6FF',
  },
  timelineAction: {
    fontSize: 12,
    color: '#3B82F6',
    fontWeight: '600',
    letterSpacing: 0.3,
    marginRight: 4,
  },
  timelineActionSmall: {
    fontSize: 11,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#9CA3AF',
    fontWeight: '500',
  },
});

