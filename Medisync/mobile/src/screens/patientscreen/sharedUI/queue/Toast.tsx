import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';

export type ToastType = 'success' | 'info' | 'warning' | 'error';

interface ToastState {
  message: string;
  type: ToastType;
  visible: boolean;
}

interface ToastProps {
  toast: ToastState;
  hideToast: () => void;
  duration?: number;
}

const Toast: React.FC<ToastProps> = ({ 
  toast, 
  hideToast, 
  duration = 4000 
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(-100)).current;

  useEffect(() => {
    if (toast.visible) {
      // Animate in
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        })
      ]).start();

      // Auto-hide after duration
      const timer = setTimeout(() => {
        // Animate out
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(slideAnim, {
            toValue: -100,
            duration: 300,
            useNativeDriver: true,
          })
        ]).start(() => hideToast());
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [toast.visible, fadeAnim, slideAnim, hideToast, duration]);

  if (!toast.visible) return null;

  const getToastStyle = () => {
    switch (toast.type) {
      case 'success':
        return { backgroundColor: '#10b981', borderColor: '#059669' };
      case 'warning':
        return { backgroundColor: '#f59e0b', borderColor: '#d97706' };
      case 'error':
        return { backgroundColor: '#ef4444', borderColor: '#dc2626' };
      case 'info':
      default:
        return { backgroundColor: '#3b82f6', borderColor: '#2563eb' };
    }
  };

  const getIcon = () => {
    switch (toast.type) {
      case 'success':
        return '✅';
      case 'warning':
        return '⚠️';
      case 'error':
        return '❌';
      case 'info':
      default:
        return 'ℹ️';
    }
  };

  return (
    <Animated.View 
      style={[
        styles.toast, 
        getToastStyle(), 
        { 
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}
    >
      <Text style={styles.icon}>{getIcon()}</Text>
      <Text style={styles.toastText}>{toast.message}</Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    top: 60,
    left: 20,
    right: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 1000,
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    fontSize: 20,
    marginRight: 12,
  },
  toastText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    lineHeight: 22,
  },
});

export default Toast;
