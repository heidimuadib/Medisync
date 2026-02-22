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

interface MedicalRecord {
  record_id: string;
  visit_date: string;
  chief_complaint?: string;
  diagnosis?: string;
  treatment_prescription?: string;
  doctor_name?: string;
  notes?: string;
}

export default function MedicalRecordsScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [selectedPatientName, setSelectedPatientName] = useState<string>('');

  const loadRecords = useCallback(async (patientId?: string) => {
    if (!user?.id) return;
    
    try {
      setLoading(true);
      const response = await patientService.getMyMedicalRecords(1, 50, patientId || undefined);
      setRecords(response.records || []);
    } catch (error) {
      console.error('Error loading medical records:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRecords(selectedPatientId || undefined);
    setRefreshing(false);
  };

  const handleSelectPatient = useCallback((patientId: string, patientName: string) => {
    setSelectedPatientId(patientId);
    setSelectedPatientName(patientName);
    loadRecords(patientId);
  }, [loadRecords]);

  useEffect(() => {
    loadRecords();
  }, [user?.id]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const renderRecord = ({ item }: { item: MedicalRecord }) => (
    <TouchableOpacity
      style={styles.recordCard}
      onPress={() => setSelectedRecord(item)}
      activeOpacity={0.7}
    >
      <View style={styles.recordHeader}>
        <View style={styles.recordIconWrap}>
          <Ionicons name="document-text" size={20} color="#8b5cf6" />
        </View>
        <View style={styles.recordHeaderText}>
          <Text style={styles.recordDate}>{formatDate(item.visit_date)}</Text>
          {item.doctor_name && (
            <Text style={styles.doctorName}>Dr. {item.doctor_name}</Text>
          )}
        </View>
        <Ionicons name="chevron-forward" size={20} color="#cbd5e1" />
      </View>
      
      {item.chief_complaint && (
        <View style={styles.recordDetail}>
          <Text style={styles.recordLabel}>Chief Complaint:</Text>
          <Text style={styles.recordValue} numberOfLines={2}>
            {item.chief_complaint}
          </Text>
        </View>
      )}
      
      {item.diagnosis && (
        <View style={styles.recordDetail}>
          <Text style={styles.recordLabel}>Diagnosis:</Text>
          <Text style={styles.recordValue} numberOfLines={2}>
            {item.diagnosis}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderDetailModal = () => {
    if (!selectedRecord) return null;

    return (
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Medical Record Details</Text>
            <TouchableOpacity onPress={() => setSelectedRecord(null)}>
              <Ionicons name="close" size={24} color="#64748b" />
            </TouchableOpacity>
          </View>

          <View style={styles.modalBody}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Visit Date:</Text>
              <Text style={styles.detailValue}>{formatDate(selectedRecord.visit_date)}</Text>
            </View>

            {selectedRecord.doctor_name && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Doctor:</Text>
                <Text style={styles.detailValue}>Dr. {selectedRecord.doctor_name}</Text>
              </View>
            )}

            {selectedRecord.chief_complaint && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Chief Complaint:</Text>
                <Text style={styles.detailValue}>{selectedRecord.chief_complaint}</Text>
              </View>
            )}

            {selectedRecord.diagnosis && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Diagnosis:</Text>
                <Text style={styles.detailValue}>{selectedRecord.diagnosis}</Text>
              </View>
            )}

            {selectedRecord.treatment_prescription && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Treatment & Prescription:</Text>
                <Text style={styles.detailValue}>{selectedRecord.treatment_prescription}</Text>
              </View>
            )}

            {selectedRecord.notes && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Notes:</Text>
                <Text style={styles.detailValue}>{selectedRecord.notes}</Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setSelectedRecord(null)}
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
        <Text style={styles.headerTitle}>Medical Records</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ProfileSwitcher
        selectedPatientId={selectedPatientId}
        onSelectPatient={handleSelectPatient}
      />

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#8b5cf6" />
          <Text style={styles.loadingText}>Loading records...</Text>
        </View>
      ) : records.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="document-text-outline" size={64} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>No Medical Records</Text>
          <Text style={styles.emptyText}>
            Your medical records from doctor visits will appear here
          </Text>
        </View>
      ) : (
        <FlatList
          data={records}
          renderItem={renderRecord}
          keyExtractor={(item) => item.record_id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      )}

      {selectedRecord && renderDetailModal()}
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
  recordCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  recordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  recordIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#f3e8ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  recordHeaderText: {
    flex: 1,
  },
  recordDate: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 2,
  },
  doctorName: {
    fontSize: 13,
    color: '#64748b',
  },
  recordDetail: {
    marginBottom: 8,
  },
  recordLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 4,
  },
  recordValue: {
    fontSize: 14,
    color: '#1e293b',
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
  closeButton: {
    margin: 20,
    backgroundColor: '#8b5cf6',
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
