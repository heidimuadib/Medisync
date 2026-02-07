import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';

interface Props {
  icon: React.ReactNode;
  onPress: () => void;
  size?: number;
  color?: string;
}

export default function IconButton({ icon, onPress, size = 32, color = '#3b82f6' }: Props) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.btn, { width: size, height: size, borderRadius: size / 2, backgroundColor: color + '22' }]}>
      {icon}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    alignItems: 'center',
    justifyContent: 'center',
    margin: 4,
  },
});
