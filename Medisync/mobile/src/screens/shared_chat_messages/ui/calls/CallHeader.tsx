import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface Props {
  participantName: string;
  callStatus: string;
  onBack?: () => void;
}

export default function CallHeader({ participantName, callStatus, onBack }: Props) {
  return (
    <View style={styles.header}>
      {onBack && (
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backBtnText}>&larr;</Text>
        </TouchableOpacity>
      )}
      <View style={styles.infoWrap}>
        <Text style={styles.name}>{participantName}</Text>
        <Text style={styles.status}>{callStatus}</Text>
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
  infoWrap: {
    flex: 1,
  },
  name: {
    color: '#0f172a',
    fontWeight: '700',
    fontSize: 16,
  },
  status: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 2,
  },
});
