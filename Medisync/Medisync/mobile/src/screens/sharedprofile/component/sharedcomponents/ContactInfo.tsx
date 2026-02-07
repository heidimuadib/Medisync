import React from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';

interface Props {
  email?: string;
  phoneNumber: string;
  setPhoneNumber: (value: string) => void;
  messengerHandle: string;
  setMessengerHandle: (value: string) => void;
}

export default function ContactInfo({ email, phoneNumber, setPhoneNumber, messengerHandle, setMessengerHandle }: Props) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Contact Information</Text>
      {email ? (
        <View style={styles.row}> 
          <Text style={styles.label}>Email</Text>
          <Text style={styles.value}>{email}</Text>
        </View>
      ) : null}
      <View style={styles.row}> 
        <Text style={styles.label}>Phone (SMS)</Text>
        <TextInput
          style={styles.input}
          placeholder="09XXXXXXXXX"
          keyboardType="phone-pad"
          value={phoneNumber}
          onChangeText={setPhoneNumber}
        />
      </View>
      <View style={styles.row}> 
        <Text style={styles.label}>Messenger</Text>
        <TextInput
          style={styles.input}
          placeholder="facebook.com/yourname or @username"
          value={messengerHandle}
          onChangeText={setMessengerHandle}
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
  row: {
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 6,
  },
  value: {
    fontSize: 16,
    color: '#2c3e50',
  },
  input: {
    backgroundColor: '#ffffff',
    borderColor: '#e1e6ea',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});


