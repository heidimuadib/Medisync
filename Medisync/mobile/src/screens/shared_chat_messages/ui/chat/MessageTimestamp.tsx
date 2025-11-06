import React from 'react';
import { Text, StyleSheet } from 'react-native';

interface Props {
  timestamp: string;
  formatTime?: (t: string) => string;
}

export default function MessageTimestamp({ timestamp, formatTime }: Props) {
  if (!timestamp) return null;

  let displayTime = '';
  
  if (formatTime) {
    displayTime = formatTime(timestamp);
  } else {
    // Fallback formatting - just show the actual time
    const msgTime = new Date(timestamp);
    const hours = msgTime.getHours();
    const minutes = msgTime.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    const displayMinutes = minutes.toString().padStart(2, '0');
    displayTime = `${displayHours}:${displayMinutes} ${ampm}`;
  }

  if (!displayTime) return null;

  return <Text style={styles.text}>{displayTime}</Text>;
}

const styles = StyleSheet.create({
  text: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 4,
    textAlign: 'right',
    fontWeight: '500',
  },
});
