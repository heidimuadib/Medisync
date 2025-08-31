import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';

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

  const cardStyle = Platform.OS === 'web' ? styles.cardWeb : styles.card;

  return (
    <View style={cardStyle}>
      <Text style={styles.cardTitle}>Now Serving</Text>
      <Text style={styles.nowServing}>{nowServing || '-'}</Text>
      <Text style={styles.aheadText}>{ahead != null ? `${ahead} ${ahead === 1 ? 'person' : 'people'} ahead of you` : '-'}</Text>
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
      </View>
      <Text style={styles.progressHint}>Estimated wait adjusts as the queue advances</Text>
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
    backgroundColor: '#ffffff', 
    marginTop: 12, 
    borderRadius: 12, 
    padding: 20, 
    shadowColor: '#000', 
    shadowOpacity: 0.1, 
    shadowRadius: 12, 
    elevation: 2,
    maxWidth: 600,
    marginLeft: 'auto',
    marginRight: 'auto'
  },
  
  // Shared styles
  cardTitle: { 
    fontSize: 16, 
    fontWeight: '700', 
    color: '#0f172a', 
    marginBottom: 8 
  },
  nowServing: { 
    fontSize: 28, 
    fontWeight: '800', 
    color: '#111827', 
    marginTop: 4 
  },
  aheadText: { 
    fontSize: 14, 
    color: '#334155', 
    marginTop: 4 
  },
  progressBar: { 
    height: 10, 
    backgroundColor: '#e2e8f0', 
    borderRadius: 999, 
    overflow: 'hidden', 
    marginTop: 10 
  },
  progressFill: { 
    height: '100%', 
    backgroundColor: '#22c55e' 
  },
  progressHint: { 
    fontSize: 12, 
    color: '#94a3b8', 
    marginTop: 6 
  },
});


