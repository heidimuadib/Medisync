import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Image } from 'react-native';
import type { DoctorSummary } from '../../messages/mobileUI/types';

type Props = {
  title: string;
  statusText?: string;
  isOnline?: boolean;
  messagesCount?: number;
  onBack: () => void;
  onRefresh?: () => void;
  doctor?: DoctorSummary | null;
};

export default function ChatHeader({ title, statusText, isOnline, messagesCount, onBack, onRefresh, doctor }: Props) {
  const initials = doctor ? `${doctor.first_name?.charAt(0) || ''}${doctor.last_name?.charAt(0) || ''}`.toUpperCase() : '';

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
        <View style={styles.infoRow}>
          {doctor ? (
            <View style={styles.avatarWrap}>
              {doctor.profile_picture_url ? (
                <Image source={{ uri: doctor.profile_picture_url }} style={styles.avatarImage} />
              ) : (
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{initials}</Text>
                </View>
              )}
              {doctor.isOnline ? <View style={styles.onlineDot} /> : null}
            </View>
          ) : null}
          <View style={styles.titleWrap}>
            <Text style={styles.title}>{title}</Text>
            {doctor?.specialization ? (
              <Text style={styles.subtitle}>{doctor.specialization}</Text>
            ) : statusText ? (
              <Text style={[styles.status, { color: isOnline ? '#27ae60' : '#e74c3c' }]}>
                {statusText}
              </Text>
            ) : null}
            {typeof messagesCount === 'number' ? (
              <Text style={styles.countText}>{messagesCount} messages</Text>
            ) : null}
          </View>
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
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrap: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: { width: 36, height: 36, borderRadius: 18 },
  avatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1f2937',
  },
  onlineDot: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#27ae60',
    right: -1,
    bottom: -1,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  titleWrap: {
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
  },
  subtitle: {
    fontSize: 12,
    color: '#64748b',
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
