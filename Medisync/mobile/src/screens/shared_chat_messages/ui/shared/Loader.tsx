import React from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';

interface Props {
  text?: string;
}

export default function Loader({ text }: Props) {
  return (
    <View style={styles.wrap}>
      <ActivityIndicator size="large" color="#3b82f6" />
      {text && <Text style={styles.text}>{text}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.5)',
    borderRadius: 12,
  },
  text: {
    color: '#64748b',
    marginTop: 8,
    fontSize: 15,
  },
});
