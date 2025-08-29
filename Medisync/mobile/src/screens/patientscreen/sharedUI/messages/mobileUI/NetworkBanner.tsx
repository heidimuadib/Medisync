import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Props = {
  visible: boolean;
  text?: string;
};

export default function NetworkBanner({ visible, text }: Props) {
  if (!visible) return null;
  return (
    <View style={styles.banner}>
      <Text style={styles.icon}>⚠️</Text>
      <Text style={styles.text}>{text || 'Network connection failed. Showing sample data.'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#fef3c7',
    borderColor: '#f59e0b',
    borderWidth: 1,
    borderLeftWidth: 4,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
  },
  icon: { fontSize: 20, marginRight: 10 },
  text: { flex: 1, fontSize: 14, color: '#92400e', fontWeight: '500', marginBottom: 8 },
});
