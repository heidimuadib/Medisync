import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface Props {
  theme: 'light' | 'dark' | 'system';
  onThemeChange: (theme: 'light' | 'dark' | 'system') => void;
}

export default function AppearanceSettings({ theme, onThemeChange }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Appearance</Text>
      <View style={styles.options}>
        {['light', 'dark', 'system'].map(opt => (
          <TouchableOpacity
            key={opt}
            onPress={() => onThemeChange(opt as any)}
            style={[styles.btn, theme === opt && styles.activeBtn]}
          >
            <Text style={styles.btnText}>{opt.charAt(0).toUpperCase() + opt.slice(1)}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: 12,
    padding: 18,
    margin: 8,
  },
  title: {
    color: '#0f172a',
    fontWeight: '800',
    fontSize: 18,
    marginBottom: 12,
  },
  options: {
    flexDirection: 'row',
    gap: 12,
  },
  btn: {
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#e0e7ef',
    marginRight: 8,
  },
  activeBtn: {
    backgroundColor: '#3b82f6',
  },
  btnText: {
    color: '#0f172a',
    fontWeight: '700',
    fontSize: 15,
  },
});
