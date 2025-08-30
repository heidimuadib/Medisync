import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Props = { name: string; specialty?: string };

export default function DesktopGreetingBlock({ name, specialty }: Props) {
  const hour = new Date().getHours();
  const part = hour < 12 ? 'Morning' : hour < 18 ? 'Afternoon' : 'Evening';
  return (
    <View style={styles.wrap}>
      <Text style={styles.greet}>{`Good ${part}, ${name} 👋`}</Text>
      {specialty ? <Text style={styles.sub}>{specialty}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 24, paddingBottom: 0 },
  greet: { fontSize: 24, fontWeight: '700', color: '#0f172a' },
  sub: { marginTop: 4, color: '#64748b' },
});


