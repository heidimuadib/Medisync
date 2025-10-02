import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Avatar from '../shared/Avatar';

interface Props {
  name: string;
  email: string;
  avatarUrl?: string;
}

export default function ProfileView({ name, email, avatarUrl }: Props) {
  return (
    <View style={styles.wrap}>
      <Avatar name={name} src={avatarUrl} size={64} />
      <Text style={styles.name}>{name}</Text>
      <Text style={styles.email}>{email}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    margin: 8,
  },
  name: {
    color: '#0f172a',
    fontWeight: '800',
    fontSize: 18,
    marginTop: 12,
  },
  email: {
    color: '#64748b',
    fontSize: 15,
    marginTop: 4,
  },
});
