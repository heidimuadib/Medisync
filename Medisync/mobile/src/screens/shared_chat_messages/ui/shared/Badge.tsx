import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface Props {
  value: string | number;
  color?: string;
  size?: number;
}

export default function Badge({ value, color = '#3b82f6', size = 20 }: Props) {
  return (
    <View style={[styles.badge, { backgroundColor: color, minWidth: size, height: size, borderRadius: size / 2 }] }>
      <Text style={styles.text}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    marginLeft: 4,
  },
  text: {
    color: 'white',
    fontWeight: '700',
    fontSize: 12,
  },
});
