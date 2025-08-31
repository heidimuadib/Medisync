import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Item = { id: string; code: string; calledAt: string };

export default function LastCalledList({ items }: { items: Item[] }) {
  if (!items || items.length === 0) {
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Last Called</Text>
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No recent calls</Text>
          <Text style={styles.emptyHint}>Calls will appear here as they happen</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Last Called</Text>
      <View style={styles.list}>
        {items.slice(0, 8).map((item, index) => (
          <View key={item.id} style={[styles.row, index === items.length - 1 && styles.lastRow]}>
            <View style={styles.rowLeft}>
              <Text style={styles.rowCode}>{item.code}</Text>
              <Text style={styles.rowTime}>
                {new Date(item.calledAt).toLocaleTimeString([], { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </Text>
            </View>
            <View style={styles.rowRight}>
              <Text style={styles.rowStatus}>Called</Text>
            </View>
          </View>
        ))}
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

  },
  cardTitle: { 
    fontSize: 20, 
    fontWeight: '700', 
    color: '#0f172a', 
    marginBottom: 20 
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40
  },
  emptyText: {
    fontSize: 16,
    color: '#64748b',
    marginBottom: 8
  },
  emptyHint: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center'
  },
  list: {
    gap: 0
  },
  row: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e5e7eb'
  },
  lastRow: {
    borderBottomWidth: 0
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16
  },
  rowCode: { 
    fontSize: 18, 
    fontWeight: '800', 
    color: '#0f172a',
    minWidth: 60
  },
  rowTime: { 
    fontSize: 16, 
    color: '#6b7280',
    fontWeight: '500'
  },
  rowRight: {
    alignItems: 'flex-end'
  },
  rowStatus: { 
    fontSize: 14, 
    color: '#059669',
    fontWeight: '600',
    backgroundColor: '#d1fae5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
});
