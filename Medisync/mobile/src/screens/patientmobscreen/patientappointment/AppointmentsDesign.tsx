import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  StyleSheet,
  TextInput,
  SafeAreaView
} from 'react-native';

type DoctorItem = { id: string; name: string; specialization: string };

export type BookingPayload = {
  doctorUserId: string;
  appointmentDate: string; // YYYY-MM-DD
  appointmentTime: string; // HH:mm
  reasonForVisit?: string;
};

interface BookingModalProps {
  visible: boolean;
  doctors: DoctorItem[];
  onClose: () => void;
  onSubmit: (payload: BookingPayload) => void;
}

export function BookingModal({ visible, doctors, onClose, onSubmit }: BookingModalProps) {
  const [step, setStep] = useState<'doctor' | 'datetime' | 'confirm'>('doctor');
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorItem | null>(null);
  const [viewMonth, setViewMonth] = useState<Date>(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [reason, setReason] = useState<string>('');

  const today = startOfDay(new Date());

  const daysGrid = useMemo(() => buildMonthGrid(viewMonth), [viewMonth]);
  const timeSlots = useMemo(() => buildTimeSlots(selectedDate), [selectedDate]);

  const canGoPrevMonth = !isBeforeMonth(addMonths(viewMonth, -1), startOfMonth(today));

  const canConfirm = !!(selectedDoctor && selectedDate && selectedTime);

  const handleConfirm = () => {
    if (!canConfirm) return;
    const dateStr = toYMD(selectedDate!);
    onSubmit({
      doctorUserId: selectedDoctor!.id,
      appointmentDate: dateStr,
      appointmentTime: selectedTime,
      reasonForVisit: reason?.trim() || undefined,
    });
  };

  const closeAndReset = () => {
    setStep('doctor');
    setSelectedDoctor(null);
    setSelectedDate(null);
    setSelectedTime('');
    setReason('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={closeAndReset}
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Book New Appointment</Text>
          <TouchableOpacity onPress={closeAndReset} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        {step === 'doctor' && (
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Choose Your Doctor</Text>
            <Text style={styles.sectionSubtitle}>Select a healthcare provider</Text>

            <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
              {doctors.map((doctor) => (
                <TouchableOpacity
                  key={doctor.id}
                  style={[styles.card, selectedDoctor?.id === doctor.id && styles.cardActive]}
                  onPress={() => setSelectedDoctor(doctor)}
                  activeOpacity={0.8}
                >
                  <View style={styles.cardRow}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{getInitials(doctor.name)}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{doctor.name}</Text>
                      <Text style={styles.cardSubtitle}>{doctor.specialization}</Text>
                    </View>
                    <Text style={styles.chevron}>→</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.footerRow}>
              <View style={{ flex: 1 }} />
              <TouchableOpacity
                style={[styles.primaryBtn, !selectedDoctor && styles.btnDisabled]}
                onPress={() => selectedDoctor && setStep('datetime')}
                disabled={!selectedDoctor}
              >
                <Text style={styles.primaryBtnText}>Continue →</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {step === 'datetime' && (
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Select Date & Time</Text>
            <Text style={styles.sectionSubtitle}>Pick an available date and slot</Text>

            {/* Calendar */}
            <View style={styles.calendarContainer}>
              <View style={styles.calendarHeader}>
                <TouchableOpacity
                  onPress={() => setViewMonth(addMonths(viewMonth, -1))}
                  disabled={!canGoPrevMonth}
                  style={[styles.monthBtn, !canGoPrevMonth && styles.btnDisabled]}
                >
                  <Text style={styles.monthBtnText}>‹</Text>
                </TouchableOpacity>
                <Text style={styles.monthLabel}>{formatMonthYear(viewMonth)}</Text>
                <TouchableOpacity
                  onPress={() => setViewMonth(addMonths(viewMonth, 1))}
                  style={styles.monthBtn}
                >
                  <Text style={styles.monthBtnText}>›</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.weekRow}>
                {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
                  <Text key={d} style={styles.weekday}>{d}</Text>
                ))}
              </View>

              <View style={styles.daysGrid}>
                {daysGrid.map((d, idx) => {
                  if (!d) return <View key={idx} style={styles.dayCell} />;
                  const isDisabled = d < today;
                  const isSelected = !!selectedDate && sameDay(d, selectedDate);
                  return (
                    <TouchableOpacity
                      key={idx}
                      style={[styles.dayBtn, isSelected && styles.dayBtnSelected, isDisabled && styles.dayBtnDisabled]}
                      onPress={() => !isDisabled && setSelectedDate(d)}
                      disabled={isDisabled}
                    >
                      <Text style={[styles.dayText, isSelected && styles.dayTextSelected, isDisabled && styles.dayTextDisabled]}>
                        {d.getDate()}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Time slots */}
            <View style={styles.timesContainer}>
              <Text style={styles.subheading}>Available Time</Text>
              <View style={styles.timesGrid}>
                {timeSlots.map((slot) => {
                  const disabled = isSlotDisabled(selectedDate, slot);
                  const selected = selectedTime === slot;
                  return (
                    <TouchableOpacity
                      key={slot}
                      style={[styles.timeBtn, selected && styles.timeBtnSelected, disabled && styles.timeBtnDisabled]}
                      onPress={() => !disabled && setSelectedTime(slot)}
                      disabled={disabled}
                    >
                      <Text style={[styles.timeText, selected && styles.timeTextSelected, disabled && styles.timeTextDisabled]}>
                        {slot}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Reason */}
            <View style={styles.inputBlock}>
              <Text style={styles.inputLabel}>Reason (optional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Describe your symptoms or reason"
                placeholderTextColor="#94a3b8"
                value={reason}
                onChangeText={setReason}
                multiline
              />
            </View>

            <View style={styles.footerRow}>
              <TouchableOpacity style={styles.secondaryBtn} onPress={() => setStep('doctor')}>
                <Text style={styles.secondaryBtnText}>← Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.primaryBtn, !canConfirm && styles.btnDisabled]}
                onPress={() => canConfirm && setStep('confirm')}
                disabled={!canConfirm}
              >
                <Text style={styles.primaryBtnText}>Continue →</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {step === 'confirm' && (
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Confirm Your Appointment</Text>
            <Text style={styles.sectionSubtitle}>Please review the details</Text>

            <View style={styles.card}>
              <Text style={styles.summaryRow}><Text style={styles.summaryLabel}>Doctor:</Text> {selectedDoctor?.name}</Text>
              <Text style={styles.summaryRow}><Text style={styles.summaryLabel}>Specialization:</Text> {selectedDoctor?.specialization}</Text>
              <Text style={styles.summaryRow}><Text style={styles.summaryLabel}>Date:</Text> {selectedDate ? toDisplayDate(selectedDate) : ''}</Text>
              <Text style={styles.summaryRow}><Text style={styles.summaryLabel}>Time:</Text> {selectedTime}</Text>
              {reason ? (
                <Text style={styles.summaryRow}><Text style={styles.summaryLabel}>Reason:</Text> {reason}</Text>
              ) : null}
            </View>

            <View style={styles.footerRow}>
              <TouchableOpacity style={styles.secondaryBtn} onPress={() => setStep('datetime')}>
                <Text style={styles.secondaryBtnText}>← Back</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryBtn} onPress={handleConfirm}>
                <Text style={styles.primaryBtnText}>✅ Confirm Booking</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
}

// Utils
function startOfDay(d: Date) {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c;
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function addMonths(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

function formatMonthYear(d: Date) {
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function toYMD(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${da}`;
}

function toDisplayDate(d: Date) {
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function getInitials(name?: string) {
  if (!name) return 'DR';
  const parts = name.split(' ').filter(Boolean);
  if (parts.length === 1) return (parts[0][0] || 'D').toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function isBeforeMonth(a: Date, b: Date) {
  return a.getFullYear() < b.getFullYear() || (a.getFullYear() === b.getFullYear() && a.getMonth() < b.getMonth());
}

function buildMonthGrid(monthDate: Date): Array<Date | null> {
  const first = startOfMonth(monthDate);
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const startWeekday = first.getDay();
  const grid: Array<Date | null> = [];
  for (let i = 0; i < startWeekday; i++) grid.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    grid.push(new Date(first.getFullYear(), first.getMonth(), day));
  }
  return grid;
}

function buildTimeSlots(selectedDate: Date | null): string[] {
  // 08:00 - 17:30 every 30 minutes; filter out past times if selected date is today
  const slots: string[] = [];
  const startMinutes = 8 * 60;
  const endMinutes = 17 * 60 + 30;
  for (let m = startMinutes; m <= endMinutes; m += 30) {
    const hh = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    slots.push(`${hh}:${mm}`);
  }
  return slots;
}

function isSlotDisabled(selectedDate: Date | null, slot: string): boolean {
  if (!selectedDate) return true;
  const [hh, mm] = slot.split(':').map((s) => parseInt(s, 10));
  const slotDate = new Date(selectedDate);
  slotDate.setHours(hh, mm, 0, 0);
  return slotDate.getTime() < Date.now();
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2c3e50',
  },
  closeButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
  },
  closeButtonText: {
    fontSize: 18,
    color: '#7f8c8d',
    fontWeight: '600',
  },
  sectionContainer: {
    flex: 1,
    padding: 20,
    paddingBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 4,
    textAlign: 'center',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
    marginBottom: 16,
  },
  card: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  cardActive: {
    borderColor: '#3498db',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2c3e50',
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#7f8c8d',
  },
  chevron: {
    fontSize: 18,
    color: '#3498db',
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
    paddingBottom: 8,
  },
  primaryBtn: {
    backgroundColor: '#3498db',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  secondaryBtn: {
    backgroundColor: '#95a5a6',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  secondaryBtnText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.6,
  },
  calendarContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e1e8ed',
    padding: 12,
    marginBottom: 16,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  monthBtn: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  monthBtnText: {
    fontSize: 16,
    color: '#0f172a',
  },
  monthLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 4,
  },
  weekday: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    color: '#64748b',
    fontSize: 12,
    fontWeight: '600',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: `${100 / 7}%`,
    height: 40,
  },
  dayBtn: {
    width: `${100 / 7}%`,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  dayBtnSelected: {
    backgroundColor: '#e0f2fe',
  },
  dayBtnDisabled: {
    opacity: 0.4,
  },
  dayText: {
    color: '#0f172a',
  },
  dayTextSelected: {
    color: '#0369a1',
    fontWeight: '700',
  },
  dayTextDisabled: {
    color: '#94a3b8',
  },
  timesContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e1e8ed',
    padding: 12,
    marginBottom: 16,
  },
  subheading: {
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
  },
  timesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeBtn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  timeBtnSelected: {
    backgroundColor: '#e0f2fe',
    borderColor: '#93c5fd',
  },
  timeBtnDisabled: {
    opacity: 0.5,
  },
  timeText: {
    color: '#0f172a',
    fontWeight: '600',
  },
  timeTextSelected: {
    color: '#0369a1',
  },
  timeTextDisabled: {
    color: '#94a3b8',
  },
  inputBlock: {
    marginBottom: 8,
  },
  inputLabel: {
    color: '#0f172a',
    fontWeight: '700',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#0f172a',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  summaryRow: {
    marginBottom: 8,
    color: '#0f172a',
  },
  summaryLabel: {
    fontWeight: '700',
  },
});

// Export all styles for AppointmentsScreen
export const appointmentStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingVertical: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  headerIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerIconText: {
    fontSize: 24,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 20,
    borderRadius: 16,
    padding: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 12,
    position: 'relative',
  },
  activeTab: {
    backgroundColor: '#3498db',
  },
  tabText: {
    fontWeight: '600',
    fontSize: 16,
  },
  activeTabText: {
    color: '#ffffff',
  },
  inactiveTabText: {
    color: '#7f8c8d',
  },
  activeTabIndicator: {
    position: 'absolute',
    bottom: 4,
    width: 20,
    height: 3,
    backgroundColor: '#ffffff',
    borderRadius: 2,
  },
  contentContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  loadingSpinner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  loadingIcon: {
    fontSize: 24,
  },
  loadingText: {
    fontSize: 18,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  appointmentsContainer: {
    gap: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ecf0f1',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyIcon: {
    fontSize: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 24,
    marginBottom: 32,
  },
  emptyActionButton: {
    backgroundColor: '#3498db',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  emptyActionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  appointmentCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  appointmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  appointmentTimeContainer: {
    flex: 1,
  },
  appointmentTime: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 4,
  },
  appointmentDate: {
    fontSize: 16,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  appointmentStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  appointmentDetails: {
    marginBottom: 24,
  },
  doctorInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  doctorAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  doctorInitials: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  doctorTextInfo: {
    flex: 1,
  },
  doctorDisplayName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  appointmentReason: {
    fontSize: 14,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  appointmentLocation: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  locationText: {
    fontSize: 14,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  appointmentActions: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  actionButton: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e1e8ed',
    flex: 1,
    minWidth: '30%',
  },
  actionButtonText: {
    color: '#2c3e50',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  cancelButton: {
    backgroundColor: '#fff5f5',
    borderColor: '#fed7d7',
  },
  cancelButtonText: {
    color: '#e53e3e',
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    left: '50%',
    marginLeft: -40,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  fabContent: {
    alignItems: 'center',
  },
  fabIcon: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  fabText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
});


