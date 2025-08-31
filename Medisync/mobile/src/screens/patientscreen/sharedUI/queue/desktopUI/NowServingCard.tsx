import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Props = {
  nowServing?: string;
  ahead?: number;
};

export default function NowServingCard({ nowServing, ahead }: Props) {
  const progress = useMemo(() => {
    if (ahead == null) return 0;
    const clamped = Math.max(0, Math.min(10, 10 - ahead));
    return clamped / 10;
  }, [ahead]);

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Now Serving</Text>
      <Text style={styles.nowServing}>{nowServing || '-'}</Text>
      <Text style={styles.aheadText}>
        {ahead != null ? `${ahead} ${ahead === 1 ? 'person' : 'people'} ahead of you` : '-'}
      </Text>
      
      <View style={styles.progressSection}>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
        </View>
        <Text style={styles.progressHint}>
          Estimated wait adjusts as the queue advances
        </Text>
      </View>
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
    marginBottom: 16 
  },
  nowServing: { 
    fontSize: 32, 
    fontWeight: '800', 
    color: '#111827', 
    marginBottom: 8 
  },
  aheadText: { 
    fontSize: 18, 
    color: '#374151', 
    marginBottom: 24,
    fontWeight: '500'
  },
  progressSection: {
    marginTop: 8
  },
  progressBar: { 
    height: 12, 
    backgroundColor: '#e5e7eb', 
    borderRadius: 999, 
    overflow: 'hidden', 
    marginBottom: 12 
  },
  progressFill: { 
    height: '100%', 
    backgroundColor: '#10b981',
    borderRadius: 999
  },
  progressHint: { 
    fontSize: 14, 
    color: '#6b7280', 
    textAlign: 'center',
    fontStyle: 'italic'
  },
});
