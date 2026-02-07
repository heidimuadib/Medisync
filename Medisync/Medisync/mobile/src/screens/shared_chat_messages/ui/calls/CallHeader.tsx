import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, StatusBar } from 'react-native';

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
          <Text style={styles.backBtnText}>&lt;</Text>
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
    position: 'absolute',
    top: Platform.OS === 'ios' ? 44 : StatusBar.currentHeight || 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    zIndex: 10,
    // Transparent background
  },
  backBtn: {
    paddingRight: 16,
    paddingVertical: 4,
  },
  backBtnText: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '400',
  },
  infoWrap: {
    flex: 1,
  },
  name: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 20,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  status: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    marginTop: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
