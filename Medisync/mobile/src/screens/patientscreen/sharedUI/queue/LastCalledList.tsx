import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';

type Item = { id: string; code: string; calledAt: string };

export default function LastCalledList({ items }: { items: Item[] }) {
  if (!items || items.length === 0) return null;
  
  const cardStyle = Platform.OS === 'web' ? styles.cardWeb : styles.card;
  
  return (
    <View style={cardStyle}>
      <Text style={styles.cardTitle}>Last Called</Text>
      {items.slice(0, 5).map(item => (
        <View key={item.id} style={styles.row}>
          <Text style={styles.rowCode}>{item.code}</Text>
          <Text style={styles.rowTime}>{new Date(item.calledAt).toLocaleTimeString()}</Text>
        </View>
      ))}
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
  row: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingVertical: 8, 
    borderBottomWidth: StyleSheet.hairlineWidth, 
    borderBottomColor: '#e2e8f0' 
  },
  rowCode: { 
    fontSize: 14, 
    fontWeight: '700', 
    color: '#0f172a' 
  },
  rowTime: { 
    fontSize: 12, 
    color: '#64748b' 
  },
});


