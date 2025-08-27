import React from 'react';
import { View, Text, StyleSheet, Switch } from 'react-native';

interface Props {
  darkModeEnabled: boolean;
  setDarkModeEnabled: (value: boolean) => void;
}

export default function ThemeToggle({ darkModeEnabled, setDarkModeEnabled }: Props) {
  return (
    <View style={styles.rowBetween}>
      <View>
        <Text style={styles.itemTitle}>Dark Mode</Text>
        <Text style={styles.itemSubtitle}>Reduce glare and save battery</Text>
      </View>
      <Switch
        value={darkModeEnabled}
        onValueChange={setDarkModeEnabled}
        trackColor={{ false: '#e9ecef', true: '#27ae60' }}
        thumbColor={darkModeEnabled ? '#ffffff' : '#ffffff'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  itemSubtitle: {
    fontSize: 13,
    color: '#7f8c8d',
    marginTop: 4,
  },
});


