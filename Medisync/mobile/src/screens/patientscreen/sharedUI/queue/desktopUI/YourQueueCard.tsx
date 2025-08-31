import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

type Props = {
  joined: boolean;
  doctorName?: string;
  department?: string;
  queueNumber?: string;
  etaMinutes?: number;
  onLeave: () => void;
  leaving: boolean;
};

export default function YourQueueCard({ joined, doctorName, department, queueNumber, etaMinutes, onLeave, leaving }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Your Queue Status</Text>
      {joined ? (
        <View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Doctor/Department:</Text>
            <Text style={styles.value}>{doctorName || department || '-'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Your Number:</Text>
            <Text style={styles.value}>{queueNumber || '-'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Estimated Wait:</Text>
            <Text style={styles.value}>{etaMinutes ? `${etaMinutes} minutes` : '-'}</Text>
          </View>
          <TouchableOpacity 
            style={[styles.button, styles.secondary]} 
            onPress={onLeave}
            disabled={leaving}
          >
            <Text style={styles.buttonText}>
              {leaving ? 'Leaving...' : 'Leave Queue'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.notJoined}>
          <Text style={styles.muted}>You have not joined any queue yet.</Text>
          <Text style={styles.hint}>Click "Join Queue" above to get started.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { 
    backgroundColor: '#ffffff', 
    borderRadius: 16, 
    padding: 24, 
    shadowColor: '#000', 
    shadowOpacity: 0.08, 
    shadowRadius: 12, 
    elevation: 4,
    marginBottom: 24
  },
  cardTitle: { 
    fontSize: 20, 
    fontWeight: '700', 
    color: '#0f172a', 
    marginBottom: 20 
  },
  infoRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0'
  },
  label: { 
    fontSize: 16, 
    color: '#64748b',
    fontWeight: '500'
  },
  value: { 
    fontSize: 16, 
    fontWeight: '700',
    color: '#0f172a'
  },
  button: { 
    marginTop: 20, 
    paddingVertical: 16, 
    borderRadius: 12, 
    backgroundColor: '#f1f5f9', 
    alignItems: 'center' 
  },
  buttonText: { 
    fontSize: 16, 
    fontWeight: '700', 
    color: '#475569' 
  },
  secondary: { 
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca'
  },
  notJoined: {
    alignItems: 'center',
    paddingVertical: 20
  },
  muted: { 
    fontSize: 16, 
    color: '#64748b',
    marginBottom: 8
  },
  hint: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center'
  }
});
