import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';

type Props = {
  title: string;
  statusText?: string;
  isOnline?: boolean;
  messagesCount?: number;
  onBack: () => void;
  onRefresh?: () => void;
};

export default function ChatHeader({ title, statusText, isOnline, messagesCount, onBack, onRefresh }: Props) {
  return (
    <View style={styles.header}>
      <TouchableOpacity 
        style={[styles.iconButton, Platform.OS === 'web' && { cursor: 'pointer' } as any]} 
        onPress={onBack}
        {...(Platform.OS === 'web' && { 
          role: 'button',
          tabIndex: 0,
          onKeyDown: (e: any) => e.key === 'Enter' && onBack()
        })}
      >
        <Text style={styles.backIcon}>←</Text>
      </TouchableOpacity>

      <View style={styles.headerInfo}>
        <Text style={styles.title}>{title}</Text>
        <View style={{ alignItems: 'center' }}>
          {statusText ? (
            <Text style={[styles.status, { color: isOnline ? '#27ae60' : '#e74c3c' }]}>
              {statusText}
            </Text>
          ) : null}
          {typeof messagesCount === 'number' ? (
            <Text style={styles.countText}>{messagesCount} messages</Text>
          ) : null}
        </View>
      </View>

      {onRefresh ? (
        <TouchableOpacity 
          style={[styles.iconButton, Platform.OS === 'web' && { cursor: 'pointer' } as any]} 
          onPress={onRefresh}
          {...(Platform.OS === 'web' && { 
            role: 'button',
            tabIndex: 0,
            onKeyDown: (e: any) => e.key === 'Enter' && onRefresh?.()
          })}
        >
          <Text style={styles.refreshIcon}>🔄</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.iconButton} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
  },
  iconButton: {
    padding: 8,
    marginHorizontal: 4,
    minWidth: 28,
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 24,
    color: '#3498db',
    fontWeight: '600',
  },
  refreshIcon: {
    fontSize: 18,
    color: '#7f8c8d',
    fontWeight: '600',
  },
  headerInfo: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
  },
  status: {
    fontSize: 12,
    fontWeight: '500',
  },
  countText: {
    fontSize: 10,
    color: '#7f8c8d',
  },
});
