import React from 'react';
import { View, StyleSheet, Image } from 'react-native';

interface GsPharmaLogoProps {
  size?: number;
}

/**
 * Image-based GS Pharma logo replacing the old SVG code.
 */
export default function GsPharmaLogo({ size = 60 }: GsPharmaLogoProps) {
  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Image
        // IMPORTANT: Make sure you put your picture inside this exact path!
        source={require('../../../../assets/images/logo.png')}
        style={{ width: '80%', height: '80%' }}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
});
