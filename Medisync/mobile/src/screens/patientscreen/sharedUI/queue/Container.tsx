import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform, Modal, TouchableOpacity } from 'react-native';
import { usePatientQueue } from '../../sharedlogic/queue/usePatientQueue';
import YourQueueCard from './YourQueueCard';
import NowServingCard from './NowServingCard';
import LastCalledList from './LastCalledList';
import FloatingActionButton from './FloatingActionButton';
import JoinQueueModal from './JoinQueueModal';

export default function Container() {
  const {
    status,
    loading,
    joining,
    leaving,
    error,
    showHistory,
    setShowHistory,
    history,
    historyLoading,
    loadHistory,
    onJoin,
    onLeave,
    isNext,
  } = usePatientQueue();

  const [showJoinModal, setShowJoinModal] = useState(false);

  const handleJoinPress = () => {
    setShowJoinModal(true);
  };

  const containerStyle = Platform.OS === 'web' ? styles.containerWeb : styles.container;
  const scrollContentStyle = Platform.OS === 'web' ? styles.scrollContentWeb : styles.scrollContent;

  return (
    <View style={containerStyle}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 16, marginTop: 12 }}>
        <Text style={styles.title}>Queue</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={styles.realTimeIndicator}>
            <View style={styles.realTimeDot} />
            <Text style={styles.realTimeText}>Live Updates</Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              setShowHistory(true);
              loadHistory();
            }}
            style={{ padding: 8, marginLeft: 16 }}
          >
            <Text style={{ color: '#2563eb', fontWeight: 'bold', fontSize: 16 }}>See History</Text>
          </TouchableOpacity>
        </View>
      </View>
      <ScrollView contentContainerStyle={scrollContentStyle}>
        {isNext && (
          <View style={styles.nextNotification}>
            <Text style={styles.nextNotificationText}>🎉 You're Next!</Text>
            <Text style={styles.nextNotificationSubtext}>Please be ready for your consultation</Text>
          </View>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size={Platform.OS === 'web' ? 'large' : 'small'} />
          </View>
        ) : (
          status ? (
            <>
              <YourQueueCard
                joined={status.joined}
                doctorName={status.doctorName}
                department={status.department}
                queueNumber={status.queueNumber}
                etaMinutes={status.etaMinutes}
                peopleAhead={status.peopleAhead}
                queueType={status.queueType}
                reasonForVisit={status.reasonForVisit}
                onLeave={onLeave}
              />
              <NowServingCard 
                nowServing={status.nowServing} 
                ahead={status.peopleAhead} 
                isUpdating={true}
              />
              <LastCalledList items={status.lastCalled || []} />
            </>
          ) : (
            <Text style={styles.emptyText}>You are not currently in a queue.</Text>
          )
        )}
      </ScrollView>

      {!status?.joined && (
        <FloatingActionButton 
          label={joining ? 'Joining…' : 'Join Queue'} 
          onPress={handleJoinPress} 
          disabled={joining} 
        />
      )}
      {status?.joined && (
        <FloatingActionButton 
          label={leaving ? 'Leaving…' : 'Leave Queue'} 
          onPress={onLeave} 
          disabled={leaving} 
          variant="secondary" 
        />
      )}

      <JoinQueueModal
        visible={showJoinModal}
        onClose={() => setShowJoinModal(false)}
        onJoin={onJoin}
        loading={joining}
      />

      <Modal
        visible={showHistory}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowHistory(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Walk-in History</Text>
              <TouchableOpacity onPress={() => setShowHistory(false)}>
                <Text style={styles.closeButton}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.historyList}>
              {historyLoading ? (
                <View style={styles.loadingWrap}>
                  <ActivityIndicator size="small" />
                  <Text style={styles.loadingText}>Loading history...</Text>
                </View>
              ) : history.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>No walk-in history found</Text>
                </View>
              ) : (
                history.map((item, index) => (
                  <View key={index} style={styles.historyItem}>
                    <Text style={styles.historyDate}>
                      {new Date(item.queue_date).toLocaleDateString()}
                    </Text>
                    <Text style={styles.historyDoctor}>
                      Dr. {item.doctor_first_name} {item.doctor_last_name} - {item.specialization}
                    </Text>
                    <Text style={styles.historyQueue}>Queue #MS-{item.queue_number}</Text>
                    <Text style={styles.historyStatus}>Status: {item.status}</Text>
                    {item.reason_for_visit && (
                      <Text style={styles.historyReason}>Reason: {item.reason_for_visit}</Text>
                    )}
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  // Mobile styles
  container: { 
    flex: 1, 
    backgroundColor: '#f8fafc' 
  },
  scrollContent: { 
    paddingBottom: 120 
  },
  
  // Web styles
  containerWeb: { 
    flex: 1, 
    backgroundColor: '#f8fafc',
    maxWidth: 1200,
    marginHorizontal: 'auto',
    paddingHorizontal: 20
  },
  scrollContentWeb: { 
    paddingBottom: 120
  },
  
  // Shared styles
  title: { 
    fontSize: 22, 
    fontWeight: '800', 
    color: '#0f172a', 
    marginTop: 12, 
    marginHorizontal: 16 
  },
  nextNotification: {
    backgroundColor: '#dcfce7',
    borderColor: '#22c55e',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 12,
    alignItems: 'center',
  },
  nextNotificationText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#166534',
    marginBottom: 4,
  },
  nextNotificationSubtext: {
    fontSize: 14,
    color: '#15803d',
    textAlign: 'center',
  },
  loadingWrap: { 
    marginTop: 40, 
    alignItems: 'center' 
  },
  error: { 
    color: '#ef4444', 
    marginHorizontal: 16, 
    marginTop: 8 
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    width: '90%',
    maxWidth: 500,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    fontSize: 24,
    color: '#666',
  },
  historyList: {
    maxHeight: '70%', // Adjust as needed
  },
  historyItem: {
    backgroundColor: '#f0f9eb',
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2f1df',
  },
  historyDate: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  historyDoctor: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1a5637',
    marginBottom: 3,
  },
  historyQueue: {
    fontSize: 14,
    color: '#4a90e2',
    marginBottom: 3,
  },
  historyStatus: {
    fontSize: 14,
    color: '#27ae60',
    fontWeight: 'bold',
    marginBottom: 3,
  },
  historyReason: {
    fontSize: 14,
    color: '#e74c3c',
    fontStyle: 'italic',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  emptyText: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  realTimeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e0f2fe',
    borderRadius: 15,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#a0c4fe',
  },
  realTimeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#3b82f6',
    marginRight: 5,
  },
  realTimeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#3b82f6',
  },
});


