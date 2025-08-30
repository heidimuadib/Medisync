import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, RefreshControl, Platform } from 'react-native';
import { useAuth } from '../../../context/AuthContext.web';
import { fetchDoctorQueue, advanceDoctorQueue } from '../../../services/doctorService.web';

type QueueItem = { id: string; patient_id: string; patient_name: string; position: number };

export default function QueueScreen() {
  const { user } = useAuth();
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(false);

  const loadQueue = useCallback(async () => {
    if (!user?.id) return;
    try {
      setLoading(true);
      const data = await fetchDoctorQueue(String(user.id));
      setQueue(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  const handleNext = useCallback(async () => {
    if (!user?.id) return;
    await advanceDoctorQueue(String(user.id));
    loadQueue();
  }, [user?.id, loadQueue]);

  useEffect(() => { loadQueue(); }, [loadQueue]);

  return (
    <View style={styles.container}>
      <View style={styles.header}> 
        <Text style={styles.title}>Current Queue</Text>
        <TouchableOpacity style={[styles.nextBtn, Platform.OS === 'web' && { cursor: 'pointer' } as any]} onPress={handleNext}>
          <Text style={styles.nextText}>Next Patient</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={queue}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadQueue} />}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{item.patient_name?.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase()}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.patient_name}</Text>
              <Text style={styles.sub}>{`Position #${item.position}`}</Text>
            </View>
          </View>
        )}
        ListEmptyComponent={!loading ? (
          <View style={styles.empty}> 
            <Text style={styles.emptyText}>No patients in queue</Text>
          </View>
        ) : null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  title: { fontSize: 18, fontWeight: '700', color: '#1e293b' },
  nextBtn: { backgroundColor: '#3b82f6', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 },
  nextText: { color: '#ffffff', fontWeight: '600' },
  item: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#3b82f6', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  avatarText: { color: '#ffffff', fontWeight: '700' },
  name: { fontSize: 16, fontWeight: '600', color: '#0f172a' },
  sub: { fontSize: 12, color: '#64748b' },
  empty: { padding: 24, alignItems: 'center' },
  emptyText: { color: '#94a3b8' },
});


