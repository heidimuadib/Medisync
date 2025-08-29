import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';

type Props = {
  value: string;
  onChange: (text: string) => void;
  placeholder?: string;
};

export default function SearchBar({ value, onChange, placeholder = 'Search doctors...' }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.bar}>
        <Text style={styles.icon}>🔍</Text>
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          value={value}
          onChangeText={onChange}
          placeholderTextColor="#9ca3af"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingVertical: 16, backgroundColor: '#ffffff' },
  bar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f1f5f9', borderRadius: 25, paddingHorizontal: 16, paddingVertical: 12 },
  icon: { fontSize: 18, marginRight: 12, color: '#64748b' },
  input: { flex: 1, fontSize: 16, color: '#1e293b' },
});
