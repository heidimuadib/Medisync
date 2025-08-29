import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Props = {
  title: string;
  subtitle?: string;
};

export default function MobileHeader({ title, subtitle }: Props) {
  return (
    <View style={[styles.header, styles.headerMobile]}>
      <Text style={[styles.headerTitle, styles.headerTitleMobile]}>{title}</Text>
      {subtitle ? <Text style={[styles.headerSubtitle, styles.headerSubtitleMobile]}>{subtitle}</Text> : null}
    </View>
  );
}


const styles = StyleSheet.create({
  header: {
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingVertical: 32,
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
    textAlign: 'center',
  },
  headerMobile: {
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  headerTitleMobile: {
    fontSize: 24,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  headerSubtitleMobile: {
    fontSize: 14,
  },
});
