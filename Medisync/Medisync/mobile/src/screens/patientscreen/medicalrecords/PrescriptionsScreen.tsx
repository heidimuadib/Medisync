import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { patientService } from '../../../services/patientService';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import ProfileSwitcher from '../../../components/ProfileSwitcher';

interface Prescription {
  record_id: string;
  visit_date: string;
  treatment_prescription: string;
  diagnosis?: string;
  doctor_name?: string;
}

export default function PrescriptionsScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPrescription, setSelectedPrescription] = useState<Prescription | null>(null);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [selectedPatientName, setSelectedPatientName] = useState<string>('');

  const loadPrescriptions = useCallback(async (patientId?: string) => {
    if (!user?.id) return;
    
    try {
      setLoading(true);
      const response = await patientService.getMyMedicalRecords(1, 50, patientId || undefined);
      
      // Filter records that have prescriptions
      const recordsWithPrescriptions = (response.records || []).filter(
        (record: any) => record.treatment_prescription && record.treatment_prescription.trim() !== ''
      );
      
      setPrescriptions(recordsWithPrescriptions);
    } catch (error) {
      console.error('Error loading prescriptions:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPrescriptions(selectedPatientId || undefined);
    setRefreshing(false);
  };

  const handleSelectPatient = useCallback((patientId: string, patientName: string) => {
    setSelectedPatientId(patientId);
    setSelectedPatientName(patientName);
    loadPrescriptions(patientId);
  }, [loadPrescriptions]);

  useEffect(() => {
    loadPrescriptions();
  }, [user?.id]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const renderPrescription = ({ item }: { item: Prescription }) => (
    <TouchableOpacity
      style={styles.prescriptionCard}
      onPress={() => setSelectedPrescription(item)}
      activeOpacity={0.7}
    >
      <View style={styles.prescriptionHeader}>
        <View style={styles.prescriptionIconWrap}>
          <Ionicons name="medical" size={20} color="#10b981" />
        </View>
        <View style={styles.prescriptionHeaderText}>
          <Text style={styles.prescriptionDate}>{formatDate(item.visit_date)}</Text>
          {item.doctor_name && (
            <Text style={styles.doctorName}>Dr. {item.doctor_name}</Text>
          )}
        </View>
        <Ionicons name="chevron-forward" size={20} color="#cbd5e1" />
      </View>
      
      {item.diagnosis && (
        <View style={styles.diagnosisChip}>
          <Text style={styles.diagnosisText} numberOfLines={1}>
            {item.diagnosis}
          </Text>
        </View>
      )}
      
      <View style={styles.prescriptionPreview}>
        <Text style={styles.prescriptionLabel}>Prescription:</Text>
        <Text style={styles.prescriptionValue} numberOfLines={3}>
          {item.treatment_prescription}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderDetailModal = () => {
    if (!selectedPrescription) return null;

    return (
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Prescription Details</Text>
            <TouchableOpacity onPress={() => setSelectedPrescription(null)}>
              <Ionicons name="close" size={24} color="#64748b" />
            </TouchableOpacity>
          </View>

          <View style={styles.modalBody}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Date Prescribed:</Text>
              <Text style={styles.detailValue}>{formatDate(selectedPrescription.visit_date)}</Text>
            </View>

            {selectedPrescription.doctor_name && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Prescribed By:</Text>
                <Text style={styles.detailValue}>Dr. {selectedPrescription.doctor_name}</Text>
              </View>
            )}

            {selectedPrescription.diagnosis && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Diagnosis:</Text>
                <Text style={styles.detailValue}>{selectedPrescription.diagnosis}</Text>
              </View>
            )}

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Treatment & Prescription:</Text>
              <View style={styles.prescriptionBox}>
                <Text style={styles.prescriptionBoxText}>
                  {selectedPrescription.treatment_prescription}
                </Text>
              </View>
            </View>

            <View style={styles.warningBox}>
              <Ionicons name="information-circle" size={20} color="#f59e0b" />
              <Text style={styles.warningText}>
                Follow your doctor's instructions carefully. Contact your doctor if you have any questions.
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setSelectedPrescription(null)}
          >
            <Text style={styles.closeButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Prescriptions</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ProfileSwitcher
        selectedPatientId={selectedPatientId}
        onSelectPatient={handleSelectPatient}
      />

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#10b981" />
          <Text style={styles.loadingText}>Loading prescriptions...</Text>
        </View>
      ) : prescriptions.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="medical-outline" size={64} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>No Prescriptions</Text>
          <Text style={styles.emptyText}>
            Your prescriptions from doctor visits will appear here
          </Text>
        </View>
      ) : (
        <FlatList
          data={prescriptions}
          renderItem={renderPrescription}
          keyExtractor={(item) => item.record_id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      )}

      {selectedPrescription && renderDetailModal()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
  },
  headerSpacer: {
    width: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#64748b',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
  listContent: {
    padding: 16,
  },
  prescriptionCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderLeftWidth: 4,
    borderLeftColor: '#10b981',
  },
  prescriptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  prescriptionIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#d1fae5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  prescriptionHeaderText: {
    flex: 1,
  },
  prescriptionDate: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 2,
  },
  doctorName: {
    fontSize: 13,
    color: '#64748b',
  },
  diagnosisChip: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  diagnosisText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  prescriptionPreview: {
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 12,
  },
  prescriptionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10b981',
    marginBottom: 6,
  },
  prescriptionValue: {
    fontSize: 14,
    color: '#1e293b',
    lineHeight: 20,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    width: '100%',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
  },
  modalBody: {
    padding: 20,
  },
  detailRow: {
    marginBottom: 16,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailValue: {
    fontSize: 15,
    color: '#1e293b',
    lineHeight: 22,
  },
  prescriptionBox: {
    backgroundColor: '#f0fdf4',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  prescriptionBoxText: {
    fontSize: 15,
    color: '#166534',
    lineHeight: 22,
  },
  warningBox: {
    flexDirection: 'row',
    backgroundColor: '#fffbeb',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fef3c7',
    marginTop: 8,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    color: '#92400e',
    marginLeft: 8,
    lineHeight: 18,
  },
  closeButton: {
    margin: 20,
    backgroundColor: '#10b981',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});
