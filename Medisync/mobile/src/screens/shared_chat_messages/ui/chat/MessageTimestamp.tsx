import React from 'react';
import { Text, StyleSheet } from 'react-native';

interface Props {
  timestamp: string;
}

export default function MessageTimestamp({ timestamp }: Props) {
  return <Text style={styles.text}>{timestamp}</Text>;
}

const styles = StyleSheet.create({
  text: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
    textAlign: 'right',
  },
});
