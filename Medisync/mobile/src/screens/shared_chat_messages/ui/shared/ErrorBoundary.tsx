import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface State { hasError: boolean; error?: Error; }

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };
  static getDerivedStateFromError(error: Error) { return { hasError: true, error }; }
  componentDidCatch(error: Error, info: any) { console.error('ErrorBoundary caught:', error, info); }
  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.wrap}>
          <Text style={styles.title}>Something went wrong.</Text>
          <Text style={styles.msg}>{this.state.error?.message}</Text>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    margin: 16,
  },
  title: {
    color: '#ef4444',
    fontWeight: '800',
    fontSize: 18,
    marginBottom: 8,
  },
  msg: {
    color: '#0f172a',
    fontSize: 14,
  },
});
