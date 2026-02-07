import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface WelcomeMessageProps {
  message?: string;
}

export default function WelcomeMessage({ 
  message = 'Welcome! Please select your doctor or department.' 
}: WelcomeMessageProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  text: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e40af',
    textAlign: 'center',
  },
});

