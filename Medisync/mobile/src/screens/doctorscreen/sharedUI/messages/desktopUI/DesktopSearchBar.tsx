import React from 'react';
import { View, TextInput, StyleSheet } from 'react-native';

type Props = { value: string; onChange: (text: string) => void };

export default function DesktopSearchBar({ value, onChange }: Props) {
  return (
    <View style={styles.searchContainer}>
      <TextInput
        style={styles.searchInput}
        placeholder="Search patients..."
        value={value}
        onChangeText={onChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  searchContainer: { marginBottom: 20 },
  searchInput: { backgroundColor: 'white', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, padding: 16, fontSize: 16, color: '#1e293b' },
});


