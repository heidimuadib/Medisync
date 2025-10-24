import React, { useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity, Platform, Modal, TextInput, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStaffAppointments } from '../../shared_appointments/hooks/useAppointments';
import { useAppointmentActions } from '../../shared_appointments/hooks/useAppointmentActions';
import { useAppointmentSocket } from '../../shared_appointments/hooks/useAppointmentSocket';
import { StaffAppointment, UserRole, AppointmentFilters, AppointmentStatus } from '../../shared_appointments/types/appointment.types';
import { AppointmentList, AppointmentStats } from '../../shared_appointments/ui/shared';
import { AppointmentDetailsModal } from '../../shared_appointments/ui/staff';
import { StaffTheme } from '../shared';
import { useSocket } from '../../../context/SocketContext';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { appointmentService } from '../../shared_appointments/services/appointment.service';
import { BookingFlow } from '../../shared_appointments/ui/patient/BookingFlow';
import PhilippineAddressSelector from '../../lsmobileandweb/sharedUI/components/PhilippineAddressSelector';
import { getApiUrl } from '../../../utils/networkConfig';
import ReasonPromptModal from '../../shared_appointments/ui/shared/ReasonPromptModal';
import { RadioButton } from 'react-native-paper'; // Add import for radio button or swap with your design system radio


export default function StaffAppointmentScreen() {
  const insets = useSafeAreaInsets();
  const { connectSocket, isConnected, socket } = useSocket();
  const { user } = useAuth();
  const { showToast } = useToast();
  // Ensure socket connection
  React.useEffect(() => {
    connectSocket();
  }, [connectSocket]);

  const currentYear = new Date().getFullYear();
  const [filters, setFilters] = useState<AppointmentFilters>({
    status: AppointmentStatus.PENDING,
    dateFrom: `${currentYear}-01-01`,
    dateTo: `${currentYear}-12-31`,
  });
  
  // Modal and UI state
  const [selectedAppointment, setSelectedAppointment] = useState<StaffAppointment | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [createStep, setCreateStep] = useState<'email' | 'emailConfirmation' | 'patientType' | 'forms' | 'booking' | 'dependentSelection'>('email');
  const [patientEmail, setPatientEmail] = useState('');
  const [patientFirstName, setPatientFirstName] = useState('');
  const [patientMiddleName, setPatientMiddleName] = useState('');
  const [patientLastName, setPatientLastName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientAddress, setPatientAddress] = useState('');
  const [patientGender, setPatientGender] = useState('');
  const [patientBirthdate, setPatientBirthdate] = useState(''); // YYYY-MM-DD
  const [showDatePicker, setShowDatePicker] = useState(false);
  const now = new Date();
  const [pickerYear, setPickerYear] = useState<number>(now.getFullYear());
  const [pickerMonth, setPickerMonth] = useState<number>(now.getMonth() + 1);
  const [pickerDay, setPickerDay] = useState<number>(now.getDate());
  const [emailSuggestions, setEmailSuggestions] = useState<string[]>([]);
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [emailExists, setEmailExists] = useState(false);
  const [existingDependents, setExistingDependents] = useState<any[]>([]);
  const [enterStep, setEnterStep] = useState<'email' | 'info'>('email');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [pendingRejectId, setPendingRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectLoading, setRejectLoading] = useState(false);
  const [appointmentTarget, setAppointmentTarget] = useState<'SELF' | 'DEPENDENT' | null>(null);
  // Section 1: Primary/Guardian info
  const [primaryFirstName, setPrimaryFirstName] = useState('');
  const [primaryMiddleName, setPrimaryMiddleName] = useState('');
  const [primaryLastName, setPrimaryLastName] = useState('');
  const [primaryPhone, setPrimaryPhone] = useState('');
  const [primaryGender, setPrimaryGender] = useState('');
  const [primaryDOB, setPrimaryDOB] = useState(''); // YYYY-MM-DD
  const [primaryAddress, setPrimaryAddress] = useState('');
  // Section 2: Dependent info
  const [depFirstName, setDepFirstName] = useState('');
  const [depMiddleName, setDepMiddleName] = useState('');
  const [depLastName, setDepLastName] = useState('');
  const [depRelationship, setDepRelationship] = useState('SON');
  const [depDOB, setDepDOB] = useState('');
  const [depGender, setDepGender] = useState('');
  const [depPhone, setDepPhone] = useState('');
  const [depAddress, setDepAddress] = useState('');
  
  // For expandable form sections
  const [expandedField, setExpandedField] = useState<string | null>(null);
  
  // Modal states for pickers
  const [showAddressModal, setShowAddressModal] = useState(false);
  
  // Additional state for appointment creation
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('');
  const [appointmentDate, setAppointmentDate] = useState<string>('');
  const [reasonForVisit, setReasonForVisit] = useState<string>('');

  // STATE ADDITIONS (for address breakdown)
  const [primaryProvince, setPrimaryProvince] = useState('');
  const [primaryCity, setPrimaryCity] = useState('');
  const [primaryBarangay, setPrimaryBarangay] = useState('');
  const [primaryProvinceName, setPrimaryProvinceName] = useState('');
  const [primaryCityName, setPrimaryCityName] = useState('');
  const [primaryBarangayName, setPrimaryBarangayName] = useState('');
  const [showPrimaryAddressModal, setShowPrimaryAddressModal] = useState(false);
  // Dependent:
  const [depProvince, setDepProvince] = useState('');
  const [depCity, setDepCity] = useState('');
  const [depBarangay, setDepBarangay] = useState('');
  const [depProvinceName, setDepProvinceName] = useState('');
  const [depCityName, setDepCityName] = useState('');
  const [depBarangayName, setDepBarangayName] = useState('');
  const [showDepAddressModal, setShowDepAddressModal] = useState(false);
  // Date picker
  const [showPrimaryDatePicker, setShowPrimaryDatePicker] = useState(false);
  const [showDepDatePicker, setShowDepDatePicker] = useState(false);
  const [showRelationshipModal, setShowRelationshipModal] = useState(false);

  // Ref for storing last fetched patient data
  const lastFetchedPatientRef = useRef<any>(null);

  // Prepend genderOptions at top of file
  const genderOptions = [
    { label: 'Male', value: 'MALE' },
    { label: 'Female', value: 'FEMALE' },
    { label: 'Other', value: 'OTHER' },
    { label: 'Non-binary', value: 'NON_BINARY' },
    { label: 'Prefer not to say', value: 'PREFER_NOT_TO_SAY' },
  ];

  const relationshipOptions = [
    { label: 'Son', value: 'SON' },
    { label: 'Daughter', value: 'DAUGHTER' },
    { label: 'Spouse', value: 'SPOUSE' },
    { label: 'Father', value: 'FATHER' },
    { label: 'Mother', value: 'MOTHER' },
    { label: 'Brother', value: 'BROTHER' },
    { label: 'Sister', value: 'SISTER' },
    { label: 'Grandfather', value: 'GRANDFATHER' },
    { label: 'Grandmother', value: 'GRANDMOTHER' },
    { label: 'Uncle', value: 'UNCLE' },
    { label: 'Aunt', value: 'AUNT' },
    { label: 'Cousin', value: 'COUSIN' },
    { label: 'Other', value: 'OTHER' },
  ];
  // Add state for modal controls
  const [showGenderModal, setShowGenderModal] = useState<'primary'|'dep'|null>(null);

  // Helper function to format date for display
  const formatDateForDisplay = (dateString: string): string => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const {
    appointments,
    stats,
    loading,
    error,
    refreshAppointments,
    setFilters: setStaffFilters
  } = useStaffAppointments(filters, {}); // remove autoRefresh and refreshInterval

  // Separate overall stats (ignore status filter)
  const [overallStats, setOverallStats] = useState(stats);
  const loadOverallStats = useCallback(async () => {
    try {
      const resp = await appointmentService.getStaffAppointments({
        // copy date filters but ignore status for overall stats
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
      }, 1, 1);
      if (resp?.stats) setOverallStats(resp.stats);
    } catch (_) {
      // ignore
    }
  }, [filters.dateFrom, filters.dateTo]);

  // Real-time socket updates are handled by useAppointmentSocket hook

  // Load overall stats on mount
  React.useEffect(() => {
    loadOverallStats();
  }, [loadOverallStats]);

  const { updateStatus, approveAppointment, rejectAppointment } = useAppointmentActions(UserRole.STAFF);
  
  // Enable real-time socket updates for staff appointments
  useAppointmentSocket(loadOverallStats);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshAppointments(); // Force refresh
    } finally {
      setRefreshing(false);
    }
  }, [refreshAppointments]);

  const getStatusVariant = (status: string): 'success' | 'warning' | 'error' | 'info' | 'pending' | 'approved' | 'completed' | 'cancelled' => {
    switch (status.toUpperCase()) {
      case 'APPROVED': return 'approved';
      case 'PENDING': return 'pending';
      case 'COMPLETED': return 'completed';
      case 'CANCELLED': return 'cancelled';
      case 'REJECTED': return 'cancelled';
      default: return 'info';
    }
  };

  const formatDate = (dateString: string): string => {
    const [year, month, day] = dateString.split('-');
    const appointmentDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    return appointmentDate.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  const handleCloseModal = useCallback(() => {
    setModalVisible(false);
    setSelectedAppointment(null);
  }, []);

  const handleStatusUpdate = useCallback(async (appointmentId: string, newStatus: string, reason?: string) => {
    console.log('🔵 handleStatusUpdate triggered:', { appointmentId, newStatus, reason });
    setIsUpdatingStatus(appointmentId);
    try {
      if (newStatus === 'APPROVED') {
        await approveAppointment(appointmentId);
        await Promise.all([
          refreshAppointments(),
          loadOverallStats()
        ]);
        handleCloseModal();
      } else if (newStatus === 'REJECTED') {
        setModalVisible(false); // Hide the details modal so the reason prompt is visible in front
        setPendingRejectId(appointmentId);
        setShowRejectModal(true);
        setIsUpdatingStatus(null);
        return;
      } else if (newStatus === 'CANCELLED') {
        if (!reason || !reason.trim()) {
          setIsUpdatingStatus(null);
          Alert.alert('Error', 'Cancellation reason is required.');
          return;
        }
        if (!appointmentService.cancelStaffAppointment) throw new Error('No cancelStaffAppointment method');
        await appointmentService.cancelStaffAppointment(appointmentId, reason);
        await Promise.all([
          refreshAppointments(),
          loadOverallStats()
        ]);
        handleCloseModal();
      } else {
        await updateStatus(appointmentId, newStatus as any);
        await Promise.all([
          refreshAppointments(),
          loadOverallStats()
        ]);
        handleCloseModal();
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update appointment status');
    } finally {
      setIsUpdatingStatus(null);
    }
  }, [approveAppointment, rejectAppointment, updateStatus, handleCloseModal, refreshAppointments, loadOverallStats]);

  const handleAppointmentPress = useCallback((appointment: StaffAppointment) => {
    setSelectedAppointment(appointment);
    setModalVisible(true);
  }, []);

  const handleFiltersChange = useCallback((newFilters: AppointmentFilters) => {
    setFilters(newFilters);
  }, []);

  // Modern modal open handler
  const handleCreateAppointment = () => {
    setCreateStep('email');
    setPatientEmail('');
    setPatientFirstName('');
    setPatientMiddleName('');
    setPatientLastName('');
    setPatientPhone('');
    setPatientAddress('');
    setPatientGender('');
    setPatientBirthdate('');
    setEmailSuggestions([]);
    // Reset new appointment creation state
    setAppointmentTarget(null);
    setPrimaryFirstName('');
    setPrimaryLastName('');
    setPrimaryPhone('');
    setPrimaryGender('');
    setPrimaryDOB('');
    setPrimaryAddress('');
    setDepFirstName('');
    setDepLastName('');
    setDepRelationship('SON');
    setDepDOB('');
    setDepGender('');
    setDepPhone('');
    setDepAddress('');
    setSelectedDoctorId('');
    setAppointmentDate('');
    setReasonForVisit('');
    setCreateModalVisible(true);
  };

  // Removed unused handleEmailInput function

  // Next step to launch the stepper
  const handleNextToStepper = () => {
    if (!patientEmail) return;
    setCreateStep('patientType');
  };

  const handleCheckEmailAndAdvance = async () => {
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(patientEmail.trim())) {
      showToast('Please enter a valid email address (e.g., paul@gmail.com).', 'error');
      return;
    }

    setIsCheckingEmail(true);
    try {
      const url = getApiUrl(`/patient/check-email?email=${encodeURIComponent(patientEmail)}`);
      const resp = await fetch(url);
      const data = await resp.json();

      if (data.exists) {
        setEmailExists(true);
        setPatientFirstName(data.patient?.first_name || '');
        setPatientMiddleName(data.patient?.middle_name || '');
        setPatientLastName(data.patient?.last_name || '');
        setPatientPhone(data.patient?.phone || '');
        setPatientAddress(data.patient?.address || '');
        setPatientGender(data.patient?.gender || '');
        setPatientBirthdate(data.patient?.date_of_birth || '');
        setExistingDependents(data.dependents || []);
        setIsCheckingEmail(false);
        setCreateStep('emailConfirmation'); // Show confirmation card
        lastFetchedPatientRef.current = data.patient || {};
      } else {
        setEmailExists(false);
        setExistingDependents([]);
        setIsCheckingEmail(false);
        setCreateStep('patientType'); // Show "Email not found" + Self/Dependent choice
      }
    } catch (err) {
      setIsCheckingEmail(false);
      Alert.alert('Error', 'Network or server error checking email.');
    }
  };

  // Reset enterStep when closing or opening modal
  React.useEffect(() => {
    if (!createModalVisible) {
      setEnterStep('email');
    }
  }, [createModalVisible]);

  const canEditPatientFields = !!patientEmail && !isCheckingEmail && !emailExists;

  // Removed auto-advance logic - user must click Next button

  // Step after email check - shows when email doesn't exist
  const renderAfterEmail = () => (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, marginBottom: 8 }}>
        <TouchableOpacity 
          onPress={() => setCreateStep('email')} 
          style={{ marginRight: 12 }}
        >
          <Text style={{ fontSize: 18, color: '#2563eb' }}>←</Text>
        </TouchableOpacity>
        <Text style={styles.createModalTitle}>Email Not Found</Text>
      </View>
      
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        <View style={styles.notFoundCard}>
          <Text style={styles.notFoundIcon}>❌</Text>
          <View style={styles.notFoundInfo}>
            <Text style={styles.notFoundTitle}>Email not found</Text>
            <Text style={styles.notFoundSubtitle}>
              No account exists for: {patientEmail}
            </Text>
          </View>
        </View>
        
        <Text style={{ fontSize: 16, color: '#1e293b', marginTop: 20, marginBottom: 16, fontWeight: '600' }}>
          Is this appointment for Self or Dependent?
        </Text>
        
        <RadioButton.Group value={appointmentTarget || ''} onValueChange={value => setAppointmentTarget(value as 'SELF' | 'DEPENDENT')}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
            <RadioButton value="SELF" />
            <Text onPress={()=>setAppointmentTarget('SELF')} style={{ marginLeft: 8 }}>
              Self (Primary Account Holder)
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
            <RadioButton value="DEPENDENT" />
            <Text onPress={()=>setAppointmentTarget('DEPENDENT')} style={{ marginLeft: 8 }}>
              Dependent (Son, Daughter, etc.)
            </Text>
          </View>
        </RadioButton.Group>
        
        {appointmentTarget && (
          <TouchableOpacity
            style={[styles.createModalButton, { marginTop: 20 }]}
            onPress={() => {
              // Handle scenarios when email doesn't exist
              if (appointmentTarget === 'SELF') {
                // If Self → show Primary Form
                setCreateStep('forms');
              } else if (appointmentTarget === 'DEPENDENT') {
                // If Dependent → show Primary + Dependent Form
                setCreateStep('forms');
              }
            }}
          >
            <Text style={styles.createModalButtonText}>Continue</Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity onPress={() => setCreateModalVisible(false)} style={styles.cancelBtn}>
          <Text style={{ color: '#6B7280', textAlign: 'center', fontSize: 14 }}>Cancel</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );

  // Email confirmation step - shows when email exists
  const renderEmailConfirmation = () => (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, marginBottom: 8 }}>
        <TouchableOpacity 
          onPress={() => setCreateStep('email')} 
          style={{ marginRight: 12 }}
        >
          <Text style={{ fontSize: 18, color: '#2563eb' }}>←</Text>
        </TouchableOpacity>
        <Text style={styles.createModalTitle}>Confirm Patient</Text>
      </View>
      
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        <Text style={{ fontSize: 16, color: '#64748b', marginBottom: 16 }}>
          We found an existing account for this email:
        </Text>
        
        {/* Patient confirmation card */}
        <View style={styles.confirmationCard}>
          <View style={styles.confirmationHeader}>
            <Text style={styles.confirmationIcon}>👤</Text>
            <View style={styles.confirmationInfo}>
              <Text style={styles.confirmationName}>
                {[patientFirstName, patientLastName].filter(Boolean).join(' ')}
              </Text>
              <Text style={styles.confirmationEmail}>{patientEmail}</Text>
              {patientPhone && (
                <Text style={styles.confirmationPhone}>{patientPhone}</Text>
              )}
            </View>
          </View>
        </View>
        
        <Text style={{ fontSize: 16, color: '#1e293b', marginTop: 20, marginBottom: 16, fontWeight: '600' }}>
          Who is this appointment for?
        </Text>
        
        <RadioButton.Group value={appointmentTarget || ''} onValueChange={value => setAppointmentTarget(value as 'SELF' | 'DEPENDENT')}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
            <RadioButton value="SELF" />
            <Text onPress={()=>setAppointmentTarget('SELF')} style={{ marginLeft: 8 }}>
              {patientFirstName} {patientLastName} (Self)
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
            <RadioButton value="DEPENDENT" />
            <Text onPress={()=>setAppointmentTarget('DEPENDENT')} style={{ marginLeft: 8 }}>
              Dependent (Son, Daughter, etc.)
            </Text>
          </View>
        </RadioButton.Group>
        
        {appointmentTarget && (
          <TouchableOpacity
            style={[styles.createModalButton, { marginTop: 20 }]}
            onPress={() => {
              if (appointmentTarget === 'SELF') {
                setCreateStep('booking');
              } else if (appointmentTarget === 'DEPENDENT') {
                // Always go to dependent selection first, even if no dependents exist
                setCreateStep('dependentSelection');
              }
            }}
          >
            <Text style={styles.createModalButtonText}>Continue</Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity onPress={() => setCreateModalVisible(false)} style={styles.cancelBtn}>
          <Text style={{ color: '#6B7280', textAlign: 'center', fontSize: 14 }}>Cancel</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );

  // Helper functions for dependent selection
  const getPatientIcon = (relationship: string) => {
    switch (relationship) {
      case 'SELF': return '👤';
      case 'SON': return '👦';
      case 'DAUGHTER': return '👧';
      case 'SPOUSE': return '💑';
      case 'FATHER': return '👨';
      case 'MOTHER': return '👩';
      case 'BROTHER': return '👨‍💼';
      case 'SISTER': return '👩‍💼';
      case 'GRANDFATHER': return '👴';
      case 'GRANDMOTHER': return '👵';
      default: return '👤';
    }
  };

  const relationshipLabels: any = {
    'SELF': 'Self',
    'SON': 'Son',
    'DAUGHTER': 'Daughter',
    'SPOUSE': 'Spouse',
    'FATHER': 'Father',
    'MOTHER': 'Mother',
    'BROTHER': 'Brother',
    'SISTER': 'Sister',
    'GRANDFATHER': 'Grandfather',
    'GRANDMOTHER': 'Grandmother',
    'UNCLE': 'Uncle',
    'AUNT': 'Aunt',
    'COUSIN': 'Cousin',
    'OTHER': 'Other',
  };

  const calculateAge = (dateOfBirth: string): string => {
    if (!dateOfBirth) return 'Age not set';
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age.toString();
  };

  // Dependent selection step
  const renderDependentSelection = () => {
  return (
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, marginBottom: 8 }}>
                      <TouchableOpacity
            onPress={() => setCreateStep('emailConfirmation')} 
            style={{ marginRight: 12 }}
                      >
            <Text style={{ fontSize: 18, color: '#2563eb' }}>←</Text>
                      </TouchableOpacity>
          <Text style={styles.createModalTitle}>Select Dependent</Text>
        </View>
        
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
          <Text style={{ fontSize: 16, color: '#64748b', marginBottom: 16 }}>
            Choose an existing dependent or add a new one
          </Text>
        
        {/* Existing dependents list */}
        {existingDependents.map((dependent) => (
          <TouchableOpacity
            key={dependent.id}
            style={styles.dependentCard}
            onPress={() => {
              // Select existing dependent and go to stepper
              setDepFirstName(dependent.first_name || '');
              setDepLastName(dependent.last_name || '');
              setDepRelationship(dependent.relationship_to_user || '');
              setDepDOB(dependent.date_of_birth || '');
              setDepGender(dependent.gender || '');
              setDepPhone(dependent.phone || '');
              setDepAddress(dependent.address || '');
              setCreateStep('booking');
            }}
          >
            <View style={styles.dependentInfo}>
              <Text style={styles.dependentIcon}>
                {getPatientIcon(dependent.relationship_to_user)}
              </Text>
              <View style={styles.dependentDetails}>
                <Text style={styles.dependentName}>
                  {[dependent.first_name, dependent.middle_name, dependent.last_name]
                    .filter(Boolean)
                    .join(' ')}
                </Text>
                <Text style={styles.dependentRelationship}>
                  {relationshipLabels[dependent.relationship_to_user] || dependent.relationship_to_user}
                </Text>
                {dependent.date_of_birth && (
                  <Text style={styles.dependentAge}>
                    {calculateAge(dependent.date_of_birth)} years old
                  </Text>
                )}
              </View>
            </View>
            <View style={styles.selectIndicator}>
              <Text style={styles.selectArrow}>→</Text>
            </View>
          </TouchableOpacity>
        ))}
        
        {/* Add New Dependent button */}
                    <TouchableOpacity
          style={styles.addDependentButton}
          onPress={() => {
            // Auto-fill primary info since email exists
            const p = lastFetchedPatientRef.current || {};
            setPrimaryFirstName(p.first_name || '');
            setPrimaryMiddleName(p.middle_name || '');
            setPrimaryLastName(p.last_name || '');
            setPrimaryPhone(p.phone || '');
            setPrimaryGender(p.gender || '');
            setPrimaryDOB(p.date_of_birth || '');
            setPrimaryAddress(p.address || '');
            setCreateStep('forms');
          }}
        >
          <Text style={styles.addDependentButtonText}>+ Add New Dependent</Text>
                    </TouchableOpacity>
        
        <TouchableOpacity onPress={() => setCreateModalVisible(false)} style={styles.cancelBtn}>
          <Text style={{ color: '#6B7280', textAlign: 'center', fontSize: 14 }}>Cancel</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
    );
  };

  // Forms step - only show after Continue button
  const renderForms = () => (
    <View style={{ flex: 1 }}>
      {/* 🔥 FIX: Show back button on both web AND mobile native */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, marginBottom: 8 }}>
        <TouchableOpacity 
          onPress={() => {
            if (emailExists && appointmentTarget === 'DEPENDENT') {
              setCreateStep('dependentSelection');
            } else if (emailExists) {
              setCreateStep('emailConfirmation');
            } else {
              setCreateStep('patientType');
            }
          }} 
          style={{ padding: 8, marginRight: 12 }}
        >
          <Text style={{ fontSize: 18, color: '#3B82F6' }}>←</Text>
        </TouchableOpacity>
        <Text style={styles.createModalTitle}>
          {appointmentTarget === 'SELF' ? 'Primary Patient Information' : 'Dependent Patient Information'}
        </Text>
      </View>
      
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        {(appointmentTarget === 'SELF' || appointmentTarget === 'DEPENDENT') && (
        <>
          <View style={styles.profileCard}>
            {/* Name */}
            <TouchableOpacity style={styles.profileRow} onPress={() => setExpandedField(expandedField === 'primaryName' ? null : 'primaryName')}>
              <Text style={styles.profileLabel}>Name</Text>
              <Text style={styles.profileValue} numberOfLines={1}>
                {primaryFirstName && primaryLastName ? `${primaryFirstName} ${primaryMiddleName ? primaryMiddleName + ' ' : ''}${primaryLastName}` : 'Enter name'}
              </Text>
            </TouchableOpacity>
            {expandedField === 'primaryName' && (
              <View style={styles.profileExpandedContent}>
                    <TextInput
                  value={primaryFirstName} 
                  onChangeText={setPrimaryFirstName} 
                      placeholder="First Name"
                  style={styles.profileInput} 
                    />
                    <TextInput
                  value={primaryMiddleName} 
                  onChangeText={setPrimaryMiddleName} 
                  placeholder="Middle Name" 
                  style={styles.profileInput} 
                    />
                    <TextInput
                  value={primaryLastName} 
                  onChangeText={setPrimaryLastName} 
                      placeholder="Last Name"
                  style={styles.profileInput} 
                />
              </View>
            )}
            <View style={styles.profileSeparator} />

            <TouchableOpacity style={styles.profileRow} onPress={() => setExpandedField(expandedField === 'primaryContact' ? null : 'primaryContact')}>
              <Text style={styles.profileLabel}>Contact Number</Text>
              <Text style={styles.profileValue} numberOfLines={1}>
                {primaryPhone || 'Enter contact number'}
              </Text>
            </TouchableOpacity>
            {expandedField === 'primaryContact' && (
              <View style={styles.profileExpandedContent}>
                    <TextInput
                  value={primaryPhone} 
                  onChangeText={setPrimaryPhone} 
                  placeholder="Phone Number (09XXXXXXXXX)" 
                  style={styles.profileInput}
                      keyboardType="phone-pad"
                />
              </View>
            )}
            <View style={styles.profileSeparator} />

            <TouchableOpacity style={styles.profileRow} onPress={()=>setShowGenderModal('primary')}>
              <Text style={styles.profileLabel}>Gender</Text>
              <Text style={styles.profileValue} numberOfLines={1}>
                {genderOptions.find(opt => opt.value === primaryGender)?.label || 'Select gender'}
              </Text>
            </TouchableOpacity>
            {expandedField === 'primaryGender' && (
              <View style={styles.profileExpandedContent}>
                <View style={styles.profileGenderContainer}>
                  {['MALE', 'FEMALE', 'OTHER', 'NON_BINARY', 'PREFER_NOT_TO_SAY'].map((g) => (
                    <TouchableOpacity
                      key={g}
                      onPress={() => setPrimaryGender(g)}
                      style={[
                        styles.profileGenderBtn,
                        primaryGender === g && styles.profileGenderSelected
                      ]}
                    >
                      <Text style={[
                        styles.profileGenderText,
                        primaryGender === g && styles.profileGenderTextSelected
                      ]}>
                        {g === 'MALE' ? 'Male' : g === 'FEMALE' ? 'Female' : g === 'OTHER' ? 'Other' : g === 'NON_BINARY' ? 'Non-binary' : 'Prefer not to say'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                    </View>
              </View>
            )}
            <View style={styles.profileSeparator} />

             <TouchableOpacity style={styles.profileRow} onPress={() => setShowPrimaryDatePicker(true)}>
               <Text style={styles.profileLabel}>Date of Birth</Text>
               <Text style={styles.profileValue} numberOfLines={1}>
                 {primaryDOB ? formatDateForDisplay(primaryDOB) : 'Select Birthdate'}
               </Text>
             </TouchableOpacity>
            <View style={styles.profileSeparator} />

            <TouchableOpacity style={styles.profileRow} onPress={() => setShowPrimaryAddressModal(true)}>
              <Text style={styles.profileLabel}>Address</Text>
              <Text style={styles.profileValue} numberOfLines={1}>
                {primaryAddress ? primaryAddress : 'Set address'}
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}
      {appointmentTarget === 'DEPENDENT' && (
        <View style={styles.profileCard}>
          <TouchableOpacity style={styles.profileRow} onPress={() => setExpandedField(expandedField === 'depName' ? null : 'depName')}>
            <Text style={styles.profileLabel}>Name</Text>
            <Text style={styles.profileValue} numberOfLines={1}>
              {depFirstName && depLastName ? `${depFirstName} ${depMiddleName ? depMiddleName + ' ' : ''}${depLastName}` : 'Enter dependent name'}
            </Text>
          </TouchableOpacity>
          {expandedField === 'depName' && (
            <View style={styles.profileExpandedContent}>
              <TextInput 
                value={depFirstName} 
                onChangeText={setDepFirstName} 
                placeholder="First Name" 
                style={styles.profileInput} 
              />
              <TextInput 
                value={depMiddleName} 
                onChangeText={setDepMiddleName} 
                placeholder="Middle Name" 
                style={styles.profileInput} 
              />
              <TextInput 
                value={depLastName} 
                onChangeText={setDepLastName} 
                placeholder="Last Name" 
                style={styles.profileInput} 
              />
            </View>
          )}
          <View style={styles.profileSeparator} />

          <TouchableOpacity style={styles.profileRow} onPress={() => setShowRelationshipModal(true)}>
            <Text style={styles.profileLabel}>Relationship to Primary</Text>
            <Text style={styles.profileValue} numberOfLines={1}>
              {relationshipOptions.find(opt => opt.value === depRelationship)?.label || 'Select relationship'}
            </Text>
          </TouchableOpacity>
          <View style={styles.profileSeparator} />

          <TouchableOpacity style={styles.profileRow} onPress={()=>setShowGenderModal('dep')}>
            <Text style={styles.profileLabel}>Gender</Text>
            <Text style={styles.profileValue} numberOfLines={1}>
              {genderOptions.find(opt => opt.value === depGender)?.label || 'Select gender'}
            </Text>
          </TouchableOpacity>
          {expandedField === 'depGender' && (
            <View style={styles.profileExpandedContent}>
              <View style={styles.profileGenderContainer}>
                        {['MALE', 'FEMALE', 'OTHER', 'NON_BINARY', 'PREFER_NOT_TO_SAY'].map((g) => (
                          <TouchableOpacity
                            key={g}
                    onPress={() => setDepGender(g)}
                    style={[
                      styles.profileGenderBtn,
                      depGender === g && styles.profileGenderSelected
                    ]}
                  >
                    <Text style={[
                      styles.profileGenderText,
                      depGender === g && styles.profileGenderTextSelected
                    ]}>
                              {g === 'MALE' ? 'Male' : g === 'FEMALE' ? 'Female' : g === 'OTHER' ? 'Other' : g === 'NON_BINARY' ? 'Non-binary' : 'Prefer not to say'}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
          )}
          <View style={styles.profileSeparator} />

           <TouchableOpacity style={styles.profileRow} onPress={() => setShowDepDatePicker(true)}>
             <Text style={styles.profileLabel}>Date of Birth</Text>
             <Text style={styles.profileValue} numberOfLines={1}>
               {depDOB ? formatDateForDisplay(depDOB) : 'Select Birthdate'}
             </Text>
           </TouchableOpacity>
          <View style={styles.profileSeparator} />

          <TouchableOpacity style={styles.profileRow} onPress={() => setExpandedField(expandedField === 'depContact' ? null : 'depContact')}>
            <Text style={styles.profileLabel}>Contact Number</Text>
            <Text style={styles.profileValue} numberOfLines={1}>
              {depPhone || 'Enter contact number'}
            </Text>
          </TouchableOpacity>
          {expandedField === 'depContact' && (
            <View style={styles.profileExpandedContent}>
              <TextInput 
                value={depPhone} 
                onChangeText={setDepPhone} 
                placeholder="Phone Number (09XXXXXXXXX)" 
                style={styles.profileInput}
                keyboardType="phone-pad"
              />
            </View>
          )}
          <View style={styles.profileSeparator} />

          <TouchableOpacity style={styles.profileRow} onPress={() => setShowDepAddressModal(true)}>
            <Text style={styles.profileLabel}>Address</Text>
            <Text style={styles.profileValue} numberOfLines={1}>
              {depProvinceName && depCityName && depBarangayName ? `${depBarangayName}, ${depCityName}, ${depProvinceName}` : 'Set address'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
                      <TouchableOpacity
          style={styles.modernNextButton}
          onPress={() => setCreateStep('booking')}
        >
          <Text style={styles.modernNextButtonText}>Next - Select Doctor & Time</Text>
        </TouchableOpacity>
        
      </ScrollView>
    </View>
  );

  // Booking step - use the proper BookingFlow stepper
  const renderBookingFlow = () => {
    // For existing accounts, use the fetched patient data
    // For new accounts, use the form data
    const getPatientInfo = () => {
      if (appointmentTarget === 'SELF') {
        if (emailExists) {
          // Use existing patient data
          return {
            email: patientEmail,
            firstName: patientFirstName,
            lastName: patientLastName,
            phone: patientPhone,
            address: patientAddress,
            gender: '', // Not available from email check
            dateOfBirth: '', // Not available from email check
          };
                          } else {
          // Use form data
          return {
            email: patientEmail,
            firstName: primaryFirstName,
            middleName: primaryMiddleName,
            lastName: primaryLastName,
            phone: primaryPhone,
            address: primaryAddress,
            gender: primaryGender,
            dateOfBirth: primaryDOB,
          };
                            }
                          } else {
        // For dependents, use dependent form data
        return {
          email: patientEmail,
          firstName: depFirstName,
          middleName: depMiddleName,
          lastName: depLastName,
          phone: depPhone,
          address: depAddress,
          gender: depGender,
          dateOfBirth: depDOB,
          relationship: depRelationship,
        };
      }
    };


    return (
      <BookingFlow
        mode="staff"
        initialPatientInfo={getPatientInfo()}
        appointmentTarget={appointmentTarget || undefined}
        primaryPatientInfo={emailExists ? {
          firstName: primaryFirstName || patientFirstName,
          middleName: primaryMiddleName,
          lastName: primaryLastName || patientLastName,
          phone: primaryPhone || patientPhone,
          gender: primaryGender,
          dateOfBirth: primaryDOB,
          address: primaryAddress || patientAddress,
        } : {
          firstName: primaryFirstName,
          middleName: primaryMiddleName,
          lastName: primaryLastName,
          phone: primaryPhone,
          gender: primaryGender,
          dateOfBirth: primaryDOB,
          address: primaryAddress,
        }}
        onSuccess={() => {
          setCreateModalVisible(false);
          handleRefresh();
        }}
      />
    );
  };

  // Finalize handler
  const handleFinalizeAppointment = async () => {
    try {
      let appointmentPayload: any = {
        patientEmail,
        doctorId: selectedDoctorId || '',
        appointmentDate: appointmentDate || '',
        reasonForVisit: reasonForVisit || '',
      };
      
      if (appointmentTarget === 'SELF') {
        // For existing accounts, use fetched data; for new accounts, use form data
        const firstName = emailExists ? patientFirstName : primaryFirstName;
        const lastName = emailExists ? patientLastName : primaryLastName;
        const phone = emailExists ? patientPhone : primaryPhone;
        const address = emailExists ? patientAddress : primaryAddress;
        const gender = emailExists ? '' : primaryGender; // Not available from email check
        const dob = emailExists ? '' : primaryDOB; // Not available from email check
        
        appointmentPayload = {
          ...appointmentPayload,
          target: 'SELF',
          primary_first_name: firstName,
          primary_middle_name: primaryMiddleName,
          primary_last_name: lastName,
          primary_phone: phone,
          primary_gender: gender,
          primary_dob: dob,
          primary_address: address,
        };
      } else if (appointmentTarget === 'DEPENDENT') {
        // For dependents, always use form data (either auto-filled or manually entered)
        
        appointmentPayload = {
          ...appointmentPayload,
          target: 'DEPENDENT',
          primary_first_name: primaryFirstName,
          primary_middle_name: primaryMiddleName,
          primary_last_name: primaryLastName,
          primary_phone: primaryPhone,
          primary_gender: primaryGender,
          primary_dob: primaryDOB,
          primary_address: primaryAddress,
          dependent_first_name: depFirstName,
          dependent_middle_name: depMiddleName,
          dependent_last_name: depLastName,
          dependent_relationship: depRelationship,
          dependent_gender: depGender,
          dependent_dob: depDOB,
          dependent_phone: depPhone,
          dependent_address: depAddress,
        };
      }
      
      // Call backend
      const response = await fetch(getApiUrl('/staff/appointments'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appointmentPayload)
      });
      if (!response.ok) throw new Error(await response.text());
      Alert.alert('Success', 'Appointment created!');
      setCreateModalVisible(false);
      handleRefresh();
    } catch (error: any) {
      Alert.alert('Error', error.message ? String(error.message) : 'Unknown error');
    }
  };

  // DatePickerModal component
  const DatePickerModal = ({
    visible,
    initialDate,
    onClose,
    onConfirm
  }: {
    visible: boolean;
    initialDate: string;
    onClose: () => void;
    onConfirm: (date: string) => void;
  }) => {
    const currentDate = initialDate ? new Date(initialDate) : new Date();
    const [year, setYear] = useState(currentDate.getFullYear());
    const [month, setMonth] = useState(currentDate.getMonth() + 1);
    const [day, setDay] = useState(currentDate.getDate());

    React.useEffect(() => {
      if (initialDate) {
        const d = new Date(initialDate);
        setYear(d.getFullYear());
        setMonth(d.getMonth() + 1);
        setDay(d.getDate());
      }
    }, [initialDate, visible]);

    const years = Array.from({ length: 100 }, (_, i) => new Date().getFullYear() - i);
    const months = Array.from({ length: 12 }, (_, i) => i + 1);
    const days = Array.from({ length: 31 }, (_, i) => i + 1);
    
    const handleConfirm = () => {
      const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      onConfirm(date);
      onClose();
    };
    
    return (
                      <Modal
        visible={visible}
                        transparent
                        animationType="fade"
        onRequestClose={onClose}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 14, width: 320, padding: 20, maxHeight: 400 }}>
            <Text style={{ fontSize: 17, fontWeight: 'bold', marginBottom: 10 }}>Select Birthdate</Text>
            <View style={{ flexDirection: 'row', height: 150, marginBottom: 10 }}>
              {/* Year column */}
                                    <View style={{ flex: 1 }}>
                <Text style={{ textAlign: 'center', fontWeight: 'bold', marginBottom: 4 }}>Year</Text>
                <ScrollView>
                                        {years.map((y) => (
                    <TouchableOpacity key={y} onPress={() => setYear(y)} style={{ backgroundColor: year === y ? '#dbeafe' : undefined, padding: 8, borderRadius: 5 }}>
                      <Text style={{ textAlign: 'center', color: year === y ? '#2563eb' : '#22223b' }}>{y}</Text>
                                          </TouchableOpacity>
                                        ))}
                                      </ScrollView>
                                    </View>
              {/* Month column */}
              <View style={{ flex: 1, marginHorizontal: 4 }}>
                <Text style={{ textAlign: 'center', fontWeight: 'bold', marginBottom: 4 }}>Month</Text>
                <ScrollView>
                                        {months.map((m) => (
                    <TouchableOpacity key={m} onPress={() => setMonth(m)} style={{ backgroundColor: month === m ? '#dbeafe' : undefined, padding: 8, borderRadius: 5 }}>
                      <Text style={{ textAlign: 'center', color: month === m ? '#2563eb' : '#22223b' }}>{m}</Text>
                                          </TouchableOpacity>
                                        ))}
                                      </ScrollView>
                                    </View>
              {/* Day column */}
                                    <View style={{ flex: 1 }}>
                <Text style={{ textAlign: 'center', fontWeight: 'bold', marginBottom: 4 }}>Day</Text>
                <ScrollView>
                                        {days.map((d) => (
                    <TouchableOpacity key={d} onPress={() => setDay(d)} style={{ backgroundColor: day === d ? '#dbeafe' : undefined, padding: 8, borderRadius: 5 }}>
                      <Text style={{ textAlign: 'center', color: day === d ? '#2563eb' : '#22223b' }}>{d}</Text>
                                          </TouchableOpacity>
                                        ))}
                                      </ScrollView>
                                    </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <TouchableOpacity onPress={onClose} style={{ flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#e5e7eb', alignItems: 'center' }}>
                <Text style={{ color: '#64748b' }}>Cancel</Text>
                                      </TouchableOpacity>
              <TouchableOpacity onPress={handleConfirm} style={{ flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#2563eb', alignItems: 'center' }}>
                <Text style={{ color: '#fff' }}>Confirm</Text>
                                      </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      </Modal>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: Platform.OS !== 'web' ? Math.max(insets.top, 8) : 0 }] }>
      {/* Mobile Native: Show forms directly without modal wrapper */}
      {Platform.OS !== 'web' && (createStep === 'emailConfirmation' || createStep === 'forms' || createStep === 'booking' || createStep === 'dependentSelection') ? (
        <>
          {createStep === 'emailConfirmation' && (
            <ScrollView style={styles.nativeFormContainer}>
              <View style={styles.nativeFormHeader}>
                <TouchableOpacity 
                  onPress={() => setCreateStep('email')} 
                  style={styles.nativeBackButton}
                >
                  <Text style={styles.nativeBackButtonText}>← Back</Text>
                </TouchableOpacity>
                <Text style={styles.nativeFormTitle}>Confirm Patient</Text>
                    </View>
              {renderEmailConfirmation()}
            </ScrollView>
          )}
          {createStep === 'dependentSelection' && (
            <ScrollView style={styles.nativeFormContainer}>
              <View style={styles.nativeFormHeader}>
                <TouchableOpacity 
                  onPress={() => setCreateStep('emailConfirmation')} 
                  style={styles.nativeBackButton}
                >
                  <Text style={styles.nativeBackButtonText}>← Back</Text>
                </TouchableOpacity>
                <Text style={styles.nativeFormTitle}>Select Dependent</Text>
              </View>
              {renderDependentSelection()}
            </ScrollView>
          )}
          {createStep === 'forms' && (
            <ScrollView style={styles.nativeFormContainer}>
              <View style={styles.nativeFormHeader}>
                <TouchableOpacity 
                  onPress={() => setCreateModalVisible(false)} 
                  style={styles.nativeBackButton}
                >
                  <Text style={styles.nativeBackButtonText}>← Back</Text>
                </TouchableOpacity>
                <Text style={styles.nativeFormTitle}>
                  {appointmentTarget === 'SELF' ? 'Primary Patient Information' : 'Dependent Patient Information'}
                </Text>
              </View>
              {renderForms()}
            </ScrollView>
          )}
          {createStep === 'booking' && renderBookingFlow()}
        </>
      ) : (
        <>
      {/* Stats Overview */}
      <AppointmentStats 
        stats={overallStats || stats}
        loading={loading}
        userRole={UserRole.STAFF}
        variant="compact"
      />

      {/* Appointments List */}
      <AppointmentList
        appointments={appointments}
        loading={loading}
        onAppointmentPress={(appointment) => handleAppointmentPress(appointment as StaffAppointment)}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        userRole={UserRole.STAFF}
        variant="list"
        emptyMessage="No appointments found for today"
        showFilters={true}
        filters={filters}
        onFiltersChange={handleFiltersChange}
        onCreateAppointment={handleCreateAppointment}
      />

      {/* Appointment Details Modal */}
      <AppointmentDetailsModal
        appointment={selectedAppointment}
        visible={modalVisible}
        onClose={handleCloseModal}
        onStatusUpdate={handleStatusUpdate}
        isUpdatingStatus={isUpdatingStatus}
      />
          
          {/* Create Flow Modal (web only) */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={createModalVisible}
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <View style={styles.createModalOverlay}>
          <View style={styles.createModalContent}>
            {createStep === 'email' && (
              <ScrollView>
                <Text style={styles.createModalTitle}>Add Appointment - Patient Info</Text>
                {enterStep === 'email' && (
                  <>
                    <TextInput
                      placeholder="Patient Email"
                      value={patientEmail}
                      onChangeText={setPatientEmail}
                      style={styles.createModalInput}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="email-address"
                      textContentType="emailAddress"
                      editable={!isCheckingEmail}
                    />
                    <TouchableOpacity
                      style={styles.createModalButton}
                      disabled={!patientEmail || isCheckingEmail}
                      onPress={handleCheckEmailAndAdvance}
                    >
                      <Text style={styles.createModalButtonText}>Next</Text>
                    </TouchableOpacity>
                  </>
                )}
                {isCheckingEmail && (
                  <Text style={styles.suggestText}>Checking email…</Text>
                )}
                <TouchableOpacity onPress={() => setCreateModalVisible(false)} style={styles.cancelBtn}><Text style={{ color: '#6B7280', textAlign: 'center', fontSize: 14 }}>Cancel</Text></TouchableOpacity>
              </ScrollView>
            )}
                {createStep === 'emailConfirmation' && renderEmailConfirmation()}
                {createStep === 'patientType' && renderAfterEmail()}
                {createStep === 'dependentSelection' && renderDependentSelection()}
                {createStep === 'forms' && renderForms()}
                {Platform.OS === 'web' && createStep === 'booking' && renderBookingFlow()}
          </View>
        </View>
      </Modal>
        </>
      )}

      <ReasonPromptModal
        visible={showRejectModal}
        title="Reject Appointment"
        description="Are you sure you want to reject this appointment?"
        placeholder="Reason (optional)"
        confirmLabel="Reject"
        loading={rejectLoading}
        onCancel={() => {
          setShowRejectModal(false);
          setRejectReason('');
          setPendingRejectId(null);
        }}
        onSubmit={async (reason) => {
          if (!pendingRejectId) return;
          setRejectLoading(true);
          try {
            await rejectAppointment(pendingRejectId, reason || 'Rejected by staff');
            setShowRejectModal(false);
            setRejectReason('');
            setPendingRejectId(null);
            await Promise.all([
              refreshAppointments(),
              loadOverallStats()
            ]);
            handleCloseModal();
          } catch (err) {
            Alert.alert('Error', 'Failed to reject appointment.');
          } finally {
            setRejectLoading(false);
          }
        }}
      />


      {/* Address Modal */}
      <Modal visible={showPrimaryAddressModal} transparent onRequestClose={()=>setShowPrimaryAddressModal(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <PhilippineAddressSelector
              onAddressChange={(addr) => {
                setPrimaryProvince(addr.province);
                setPrimaryCity(addr.city);
                setPrimaryBarangay(addr.barangay);
                setPrimaryProvinceName(addr.provinceName || '');
                setPrimaryCityName(addr.cityName || '');
                setPrimaryBarangayName(addr.barangayName || '');
                const newAddr = `${addr.barangayName || ''}, ${addr.cityName || ''}, ${addr.provinceName || ''}`;
                setPrimaryAddress(newAddr);
              }}
              initialAddress={{ province: primaryProvince, city: primaryCity, barangay: primaryBarangay, region: '' }}
              initialAddressNames={{ provinceName: primaryProvinceName, cityName: primaryCityName, barangayName: primaryBarangayName }}
            />
            <TouchableOpacity style={styles.modalSaveButton} onPress={()=>setShowPrimaryAddressModal(false)}><Text style={styles.modalSaveButtonText}>Done</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal visible={showDepAddressModal} transparent onRequestClose={()=>setShowDepAddressModal(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <PhilippineAddressSelector
              onAddressChange={(addr) => {
                setDepProvince(addr.province);
                setDepCity(addr.city);
                setDepBarangay(addr.barangay);
                setDepProvinceName(addr.provinceName || '');
                setDepCityName(addr.cityName || '');
                setDepBarangayName(addr.barangayName || '');
                setDepAddress(`${addr.barangayName || ''}, ${addr.cityName || ''}, ${addr.provinceName || ''}`);
              }}
              initialAddress={{ province: depProvince, city: depCity, barangay: depBarangay, region: '' }}
              initialAddressNames={{ provinceName: depProvinceName, cityName: depCityName, barangayName: depBarangayName }}
            />
            <TouchableOpacity style={styles.modalSaveButton} onPress={()=>setShowDepAddressModal(false)}><Text style={styles.modalSaveButtonText}>Done</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Date Picker Modals */}
      <DatePickerModal
        visible={showPrimaryDatePicker}
        initialDate={primaryDOB}
        onClose={() => setShowPrimaryDatePicker(false)}
        onConfirm={(date) => setPrimaryDOB(date)}
      />
      
      <DatePickerModal
        visible={showDepDatePicker}
        initialDate={depDOB}
        onClose={() => setShowDepDatePicker(false)}
        onConfirm={(date) => setDepDOB(date)}
      />

      {/* Modal for gender dropdown (single for both): */}
      <Modal visible={!!showGenderModal} transparent animationType="slide" onRequestClose={()=>setShowGenderModal(null)}>
        <View style={styles.genderModalBg}>
          <View style={styles.genderModalCard}>
            <Text style={styles.genderModalTitle}>Select Gender</Text>
            {genderOptions.map(opt => (
              <TouchableOpacity
                key={opt.value}
                style={[styles.genderModalBtn, 
                  ((showGenderModal==='primary' && primaryGender===opt.value) || (showGenderModal==='dep' && depGender===opt.value)) && styles.genderModalBtnSelected]}
                onPress={()=>{
                  if(showGenderModal==='primary'){ setPrimaryGender(opt.value); }
                  else { setDepGender(opt.value); }
                  setShowGenderModal(null); 
                }}>
                <Text style={[styles.genderModalBtnText 
                   , ((showGenderModal==='primary' && primaryGender===opt.value) || (showGenderModal==='dep' && depGender===opt.value)) && styles.genderModalBtnTextSelected
                ]}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.genderModalCancel} onPress={()=>setShowGenderModal(null)}>
              <Text style={styles.genderModalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal for relationship dropdown: */}
      <Modal visible={showRelationshipModal} transparent animationType="slide" onRequestClose={()=>setShowRelationshipModal(false)}>
        <View style={styles.genderModalBg}>
          <View style={styles.genderModalCard}>
            <Text style={styles.genderModalTitle}>Select Relationship</Text>
            {relationshipOptions.map(opt => (
              <TouchableOpacity
                key={opt.value}
                style={[styles.genderModalBtn, 
                  depRelationship===opt.value && styles.genderModalBtnSelected]}
                onPress={()=>{
                  setDepRelationship(opt.value);
                  setShowRelationshipModal(false); 
                }}>
                <Text style={[styles.genderModalBtnText 
                   , depRelationship===opt.value && styles.genderModalBtnTextSelected
                ]}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.genderModalCancel} onPress={()=>setShowRelationshipModal(false)}>
              <Text style={styles.genderModalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: StaffTheme.colors.background,
  },
  
  listContent: {
    paddingBottom: StaffTheme.spacing.xl,
  },
  createModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  createModalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 28,
    width: 520,
    maxWidth: '98%',
    minWidth: 320,
    minHeight: 320,
    maxHeight: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 24,
  },
  createModalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 24,
  },
  createModalInput: {
    borderColor: '#E5E7EB',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 11,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 15,
    backgroundColor: '#FAFAFA',
  },
  suggestText: {
    color: '#2563EB',
    fontSize: 14,
    marginBottom: 10,
    marginLeft: 6,
  },
  createModalButton: {
    marginTop: 6,
    backgroundColor: '#3B82F6',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  createModalButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  cancelBtn: {
    marginTop: 10,
    padding: 8,
    alignItems: 'center',
  },
  textInput: {
    borderColor: '#E5E7EB',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 11,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 15,
    backgroundColor: '#FAFAFA',
  },
  submitButton: {
    marginTop: 20,
    backgroundColor: '#3B82F6',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  
  // Modern form styles
  sectionContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 16,
  },
  formRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  halfWidth: {
    flex: 1,
    marginRight: 8,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 6,
  },
  modernInput: {
    borderColor: '#D1D5DB',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
    color: '#111827',
  },
  genderContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  genderButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    marginRight: 8,
    marginBottom: 8,
  },
  genderButtonSelected: {
    borderColor: '#3B82F6',
    backgroundColor: '#EFF6FF',
  },
  genderButtonText: {
    color: '#6B7280',
    fontSize: 14,
    fontWeight: '500',
  },
  genderButtonTextSelected: {
    color: '#1D4ED8',
    fontWeight: '600',
  },
  relationshipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  relationshipButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    marginRight: 8,
    marginBottom: 8,
  },
  relationshipButtonSelected: {
    borderColor: '#3B82F6',
    backgroundColor: '#EFF6FF',
  },
  relationshipButtonText: {
    color: '#6B7280',
    fontSize: 14,
    fontWeight: '500',
  },
  relationshipButtonTextSelected: {
    color: '#1D4ED8',
    fontWeight: '600',
  },
  
  // Modern card-based styles matching PatientProfileSettingsScreen
  modernCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: 0,
    marginBottom: 20,
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  modernSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 20,
  },
  modernFormRow: {
    marginBottom: 20,
  },
  modernFieldLabel: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  modernGenderContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  modernGenderButton: {
    borderColor: '#d1d5db',
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    minWidth: 80,
    alignItems: 'center',
  },
  modernGenderButtonSelected: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  modernGenderButtonText: {
    color: '#6b7280',
    fontWeight: '600',
    fontSize: 14,
  },
  modernGenderButtonTextSelected: {
    color: '#ffffff',
  },
  modernRelationshipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  modernRelationshipButton: {
    borderColor: '#d1d5db',
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    minWidth: 80,
    alignItems: 'center',
  },
  modernRelationshipButtonSelected: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  modernRelationshipButtonText: {
    color: '#6b7280',
    fontWeight: '600',
    fontSize: 14,
  },
  modernRelationshipButtonTextSelected: {
    color: '#ffffff',
  },
  modernNextButton: {
    marginTop: 20,
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  modernNextButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  
  // Native form styles (no modal wrapper)
  nativeFormContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  nativeFormHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  nativeBackButton: {
    marginRight: 16,
  },
  nativeBackButtonText: {
    fontSize: 16,
    color: '#2563eb',
    fontWeight: '600',
  },
  nativeFormTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    flex: 1,
  },
  
  // Profile-style expandable form (matching PatientProfileSettingsScreen)
  profileCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  profileRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    minHeight: 56,
  },
  profileLabel: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  profileValue: {
    color: '#6b7280',
    fontSize: 15,
    flex: 1,
    textAlign: 'right',
  },
  profileExpandedContent: {
    paddingTop: 8,
    paddingBottom: 8,
  },
  profileInput: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    marginBottom: 12,
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    color: '#374151',
  },
  profileSeparator: {
    height: 1,
    backgroundColor: '#f3f4f6',
    marginVertical: 4,
  },
  profileGenderContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  profileGenderBtn: {
    borderColor: '#d1d5db',
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    minWidth: 80,
    alignItems: 'center',
  },
  profileGenderSelected: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  profileGenderText: {
    color: '#6b7280',
    fontWeight: '600',
    fontSize: 14,
  },
  profileGenderTextSelected: {
    color: '#ffffff',
  },
  
  // Modal styles for pickers
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  closeButton: {
    fontSize: 20,
    color: '#6b7280',
    fontWeight: 'bold',
  },
  modalButtons: {
    marginTop: 20,
    gap: 12,
  },
  modalSaveButton: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalSaveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalCancelButton: {
    backgroundColor: '#e5e7eb',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalCancelButtonText: {
    color: '#6b7280',
    fontSize: 16,
    fontWeight: '600',
  },
  genderModalBg: {
    flex:1, backgroundColor:'rgba(0,0,0,0.5)', justifyContent:'center', alignItems:'center', padding:16,
  },
  genderModalCard: {
    backgroundColor:'#fff', borderRadius:16, paddingVertical:24, paddingHorizontal:16,
    minWidth:280, width:'90%', maxWidth:340, alignItems:'stretch',
  },
  genderModalTitle: {
    fontWeight:'700', fontSize:18, textAlign:'center', marginBottom:16,
  },
  genderModalBtn: {
    paddingVertical:14, paddingHorizontal:10, borderRadius:10, marginBottom:6, backgroundColor:'#f3f4f6'
  },
  genderModalBtnSelected: {
    backgroundColor:'#2563eb',
  },
  genderModalBtnText: {
    fontSize:16, color:'#333', textAlign:'center',
  },
  genderModalBtnTextSelected: {
    color:'#fff', fontWeight:'bold',
  },
  genderModalCancel: {
    marginTop:8, alignItems:'center', borderTopWidth:1, borderTopColor:'#ddd', paddingTop:14,
  },
  genderModalCancelText: {
    color:'#374151', fontSize:16,
  },
  
  // Dependent selection styles
  dependentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  dependentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dependentIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  dependentDetails: {
    flex: 1,
  },
  dependentName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 2,
  },
  dependentRelationship: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 2,
  },
  dependentAge: {
    fontSize: 12,
    color: '#94a3b8',
  },
  selectIndicator: {
    marginLeft: 12,
  },
  selectArrow: {
    fontSize: 18,
    color: '#2563eb',
    fontWeight: 'bold',
  },
  addDependentButton: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  addDependentButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  
  // Email confirmation styles
  confirmationCard: {
    backgroundColor: '#f0f9ff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#0ea5e9',
    marginBottom: 16,
  },
  confirmationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  confirmationIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  confirmationInfo: {
    flex: 1,
  },
  confirmationName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0c4a6e',
    marginBottom: 4,
  },
  confirmationEmail: {
    fontSize: 14,
    color: '#0369a1',
    marginBottom: 2,
  },
  confirmationPhone: {
    fontSize: 14,
    color: '#0369a1',
  },
  
  // Email not found styles
  notFoundCard: {
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#fca5a5',
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  notFoundIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  notFoundInfo: {
    flex: 1,
  },
  notFoundTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#dc2626',
    marginBottom: 4,
  },
  notFoundSubtitle: {
    fontSize: 14,
    color: '#b91c1c',
  },
});