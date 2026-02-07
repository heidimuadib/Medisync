import React from 'react';
import { View, Text, StyleSheet, Switch } from 'react-native';

interface Props {
  pushEnabled: boolean;
  setPushEnabled: (value: boolean) => void;
  smsEnabled: boolean;
  setSmsEnabled: (value: boolean) => void;
}

export default function NotificationPreferences({ pushEnabled, setPushEnabled, smsEnabled, setSmsEnabled }: Props) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Notifications</Text>

      <View style={styles.rowBetween}>
        <View>
          <Text style={styles.itemTitle}>Push Notifications</Text>
          <Text style={styles.itemSubtitle}>Get notified about updates and messages</Text>
        </View>
        <Switch
          value={pushEnabled}
          onValueChange={setPushEnabled}
          trackColor={{ false: '#e9ecef', true: '#27ae60' }}
          thumbColor={pushEnabled ? '#ffffff' : '#ffffff'}
        />
      </View>

      <View style={styles.rowBetween}>
        <View>
          <Text style={styles.itemTitle}>SMS Alerts</Text>
          <Text style={styles.itemSubtitle}>Especially useful when mobile data is off</Text>
        </View>
        <Switch
          value={smsEnabled}
          onValueChange={setSmsEnabled}
          trackColor={{ false: '#e9ecef', true: '#27ae60' }}
          thumbColor={smsEnabled ? '#ffffff' : '#ffffff'}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 12,
  },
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


