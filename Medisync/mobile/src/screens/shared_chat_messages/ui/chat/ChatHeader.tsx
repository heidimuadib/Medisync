import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface Props {
  contactName: string;
  contactEmail?: string;
  initials?: string;
  onBack?: () => void;
}

export default function ChatHeader({ contactName, contactEmail, initials, onBack }: Props) {
  return (
    <View style={styles.header}>
      {onBack && (
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backBtnText}>&larr;</Text>
        </TouchableOpacity>
      )}
      <View style={styles.avatarWrap}>
        <Text style={styles.avatarText}>{initials || (contactName?.[0] || '').toUpperCase()}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.contactName}>{contactName}</Text>
        {contactEmail ? <Text style={styles.contactEmail}>{contactEmail}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e7ef',
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    gap: 12,
  },
  backBtn: {
    paddingRight: 12,
    paddingVertical: 4,
  },
  backBtnText: {
    color: '#3b82f6',
    fontSize: 22,
    fontWeight: '700',
  },
  avatarWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    shadowColor: '#3b82f6',
    shadowOpacity: 0.18,
    shadowRadius: 8,
  },
  avatarText: {
    color: 'white',
    fontWeight: '800',
    fontSize: 18,
    letterSpacing: 1.2,
  },
  contactName: {
    color: '#0f172a',
    fontWeight: '700',
    fontSize: 16,
  },
  contactEmail: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 2,
  },
});
