import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';

export default function ProfileHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={[styles.header, Platform.OS === 'web' ? styles.headerWeb : null]}>
      <Text style={styles.headerTitle}>{title}</Text>
      {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#3498db',
    paddingHorizontal: 20,
    paddingTop: Platform.select({ web: 32, default: 60 }),
    paddingBottom: Platform.select({ web: 12, default: 20 }),
  },
  headerWeb: {
    position: 'sticky' as any,
    top: 0,
    zIndex: 10,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#e8f4fd',
  },
});


