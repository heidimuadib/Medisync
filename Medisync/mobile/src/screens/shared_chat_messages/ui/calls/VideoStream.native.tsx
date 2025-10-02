import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface Props {
  stream?: any;
}

export default function VideoStream({ stream }: Props) {
  // Replace with real video stream rendering (e.g., react-native-webrtc)
  return (
    <View style={styles.preview}>
      <Text style={styles.text}>Video Stream (Native)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: {
    width: 320,
    height: 180,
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
