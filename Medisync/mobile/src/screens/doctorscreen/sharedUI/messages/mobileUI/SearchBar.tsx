import React from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';

type Props = {
  value: string;
  onChange: (text: string) => void;
};

export default function SearchBar({ value, onChange }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.wrapper}>
        <Text style={styles.icon}>🔍</Text>
        <TextInput
          style={styles.input}
          placeholder="Search patients..."
          value={value}
          onChangeText={onChange}
          placeholderTextColor="#64748b"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingVertical: 16, backgroundColor: '#ffffff' },
  wrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f1f5f9', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12 },
  icon: { fontSize: 18, marginRight: 12, color: '#64748b' },
  input: { flex: 1, fontSize: 16, color: '#1e293b' },
});


