import React, { useMemo, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Platform, Animated } from 'react-native';

type Props = {
  nowServing?: string;
  ahead?: number;
  isUpdating?: boolean;
};

export default function NowServingCard({ nowServing, ahead, isUpdating = false }: Props) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  
  useEffect(() => {
    if (isUpdating) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 0.7,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    }
  }, [isUpdating, pulseAnim]);

  const progress = useMemo(() => {
    if (ahead == null) return 0;
    const clamped = Math.max(0, Math.min(10, 10 - ahead));
    return clamped / 10;
  }, [ahead]);

  const cardStyle = Platform.OS === 'web' ? styles.cardWeb : styles.card;
  const hasPatientBeingServed = !!nowServing && nowServing !== '-';

  return (
    <View style={cardStyle}>
      <View style={styles.headerRow}>
        <Text style={styles.cardTitle}>Now Serving</Text>
        {isUpdating && (
          <Animated.View style={[styles.updatingIndicator, { opacity: pulseAnim }]}>
            <View style={styles.updatingDot} />
            <Text style={styles.updatingText}>LIVE</Text>
          </Animated.View>
        )}
      </View>
      
      {hasPatientBeingServed ? (
        <>
          <Text style={styles.nowServing}>{nowServing}</Text>
          <Text style={styles.statusText}>Currently in consultation</Text>
          <View style={styles.patientInfo}>
            <Text style={styles.patientInfoText}>
              This patient is currently being seen by the doctor
            </Text>
          </View>
        </>
      ) : (
        <>
          <Text style={styles.nowServing}>-</Text>
          <Text style={styles.statusText}>No patient currently being served</Text>
        </>
      )}
      
      <Text style={styles.aheadText}>
        {ahead != null ? `${ahead} ${ahead === 1 ? 'person' : 'people'} ahead of you` : '-'}
      </Text>
      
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardTitle: { 
    fontSize: 16, 
    fontWeight: '700', 
    color: '#0f172a'
  },
  updatingIndicator: {
    backgroundColor: '#22c55e',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  updatingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ffffff',
    marginRight: 4,
  },
  updatingText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
  },
  nowServing: { 
    fontSize: 28, 
    fontWeight: '800', 
    color: '#111827', 
    marginTop: 4 
  },
  statusText: {
    fontSize: 14,
    color: '#334155',
    marginTop: 4,
  },
  patientInfo: {
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  patientInfoText: {
    fontSize: 13,
    color: '#4b5563',
    lineHeight: 18,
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


