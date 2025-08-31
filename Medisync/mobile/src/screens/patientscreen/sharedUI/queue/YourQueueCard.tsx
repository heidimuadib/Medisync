import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';

type Props = {
  joined: boolean;
  doctorName?: string;
  department?: string;
  queueNumber?: string;
  etaMinutes?: number;
  onLeave: () => void;
};

export default function YourQueueCard({ joined, doctorName, department, queueNumber, etaMinutes, onLeave }: Props) {
  const cardStyle = Platform.OS === 'web' ? styles.cardWeb : styles.card;
  
  return (
    <View style={cardStyle}>
      <Text style={styles.cardTitle}>Your Queue Status</Text>
      {joined ? (
        <View>
          <Text style={styles.line}>Doctor/Dept: <Text style={styles.value}>{doctorName || department || '-'}</Text></Text>
          <Text style={styles.line}>Your Number: <Text style={styles.value}>{queueNumber || '-'}</Text></Text>
          <Text style={styles.line}>ETA: <Text style={styles.value}>{etaMinutes ? `${etaMinutes} min` : '-'}</Text></Text>
          <TouchableOpacity style={[styles.button, styles.secondary]} onPress={onLeave}>
            <Text style={[styles.buttonText]}>Leave Queue</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <Text style={styles.muted}>You have not joined any queue yet.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Mobile styles
  card: { 
    backgroundColor: '#ffffff', 
    marginHorizontal: 16, 
    marginTop: 12, 
    borderRadius: 12, 
    padding: 16, 
    shadowColor: '#000', 
    shadowOpacity: 0.06, 
    shadowRadius: 8, 
    elevation: 2 
  },
  
  // Web styles
  cardWeb: { 
    backgroundColor: '#ffffff', marginLeft: 'auto',
    marginRight: 'auto',
    marginTop: 12, 
    borderRadius: 12, 
    padding: 20, 
    shadowColor: '#000', 
    shadowOpacity: 0.1, 
    shadowRadius: 12, 
    elevation: 2,
    maxWidth: 600,
  },
  
  // Shared styles
  cardTitle: { 
    fontSize: 16, 
    fontWeight: '700', 
    color: '#0f172a', 
    marginBottom: 8 
  },
  line: { 
    fontSize: 14, 
    color: '#334155', 
    marginVertical: 2 
  },
  value: { 
    fontWeight: '700' 
  },
  muted: { 
    fontSize: 14, 
    color: '#64748b' 
  },
  button: { 
    marginTop: 10, 
    paddingVertical: 12, 
    borderRadius: 10, 
    backgroundColor: '#e2e8f0', 
    alignItems: 'center' 
  },
  buttonText: { 
    fontSize: 14, 
    fontWeight: '700', 
    color: '#0f172a' 
  },
  secondary: { 
    backgroundColor: '#e2e8f0' 
  },
});


