import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface Props {
  stream?: any;
  muted?: boolean;
}

export default function LocalPreview({ stream, muted }: Props) {
  // Replace with real video stream rendering (e.g., react-native-webrtc)
  return (
    <View style={styles.preview}>
      <Text style={styles.text}>{muted ? 'Mic Off' : 'Mic On'} (Native Preview)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: {
    width: 120,
    height: 160,
    backgroundColor: 'rgba(59,130,246,0.12)',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    margin: 8,
  },
  text: {
    color: '#0f172a',
    fontWeight: '700',
    fontSize: 14,
  },
});
