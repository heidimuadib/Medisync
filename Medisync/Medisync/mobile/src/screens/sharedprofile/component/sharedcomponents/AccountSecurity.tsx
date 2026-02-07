import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch } from 'react-native';

interface Props {
  twoFactorEnabled: boolean;
  setTwoFactorEnabled: (value: boolean) => void;
  onChangePassword: () => void;
  onViewLoginHistory: () => void;
}

export default function AccountSecurity({ twoFactorEnabled, setTwoFactorEnabled, onChangePassword, onViewLoginHistory }: Props) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Account Security</Text>

      <View style={styles.rowBetween}>
        <View>
          <Text style={styles.itemTitle}>Two-Factor Authentication</Text>
          <Text style={styles.itemSubtitle}>Add extra protection to your account</Text>
        </View>
        <Switch
          value={twoFactorEnabled}
          onValueChange={setTwoFactorEnabled}
          trackColor={{ false: '#e9ecef', true: '#27ae60' }}
          thumbColor={twoFactorEnabled ? '#ffffff' : '#ffffff'}
        />
      </View>

      <TouchableOpacity style={styles.button} onPress={onChangePassword}>
        <Text style={styles.buttonText}>Change Password</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={onViewLoginHistory}>
        <Text style={styles.buttonText}>View Login History</Text>
      </TouchableOpacity>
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
  button: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 8,
  },
  buttonText: {
    color: '#2c3e50',
    fontWeight: '600',
    fontSize: 15,
  },
});


