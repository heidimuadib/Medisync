import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface Props {
  name: string;
  src?: string;
  size?: number;
}

export default function MessageAvatar({ name, src, size = 32 }: Props) {
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
  
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: '#3b82f6',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8,
      }}
    >
      <Text style={{ color: 'white', fontWeight: 'bold', fontSize: size * 0.4 }}>{initials}</Text>
    </View>
  );
}