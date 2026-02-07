import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity, Platform, PanResponder } from 'react-native';
import { QueueToast as QueueToastType } from '../../types/queue.types';
import { CheckCircle, AlertCircle, AlertTriangle, Info, X } from 'lucide-react-native';
import { MediSyncColors } from '../../theme';

type Props = {
  toast: QueueToastType;
  hideToast: () => void;
};

const SWIPE_THRESHOLD = 50; // Minimum distance to trigger dismiss

export default function QueueToast({ toast, hideToast }: Props) {
  // Use lazy initialization for Animated values to avoid creating them on every render
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(-20)).current;
  const swipeX = useRef(new Animated.Value(0)).current;
  const swipeY = useRef(new Animated.Value(0)).current;

  // Track if we're currently dismissing to prevent double-dismiss
  const isDismissing = useRef(false);

  // Swipe dismiss animation
  const dismissWithSwipe = (direction: 'left' | 'right' | 'up') => {
    if (isDismissing.current) return;
    isDismissing.current = true;

    const animations: Animated.CompositeAnimation[] = [];

    if (direction === 'left') {
      animations.push(
        Animated.timing(swipeX, {
          toValue: -300,
          duration: 200,
          useNativeDriver: true,
        })
      );
    } else if (direction === 'right') {
      animations.push(
        Animated.timing(swipeX, {
          toValue: 300,
          duration: 200,
          useNativeDriver: true,
        })
      );
    } else {
      animations.push(
        Animated.timing(swipeY, {
          toValue: -100,
          duration: 200,
          useNativeDriver: true,
        })
      );
    }

    animations.push(
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      })
    );

    Animated.parallel(animations).start(() => {
      hideToast();
      // Reset values for next toast
      swipeX.setValue(0);
      swipeY.setValue(0);
      isDismissing.current = false;
    });
  };

  // PanResponder for swipe gestures
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Only respond if there's significant movement
        return Math.abs(gestureState.dx) > 5 || Math.abs(gestureState.dy) > 5;
      },
      onPanResponderMove: (_, gestureState) => {
        // Update position based on gesture
        swipeX.setValue(gestureState.dx);
        // Only allow upward swipe (negative dy)
        if (gestureState.dy < 0) {
          swipeY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        const { dx, dy } = gestureState;

        // Check if swipe threshold is met
        if (dx < -SWIPE_THRESHOLD) {
          dismissWithSwipe('left');
        } else if (dx > SWIPE_THRESHOLD) {
          dismissWithSwipe('right');
        } else if (dy < -SWIPE_THRESHOLD) {
          dismissWithSwipe('up');
        } else {
          // Spring back to original position
          Animated.parallel([
            Animated.spring(swipeX, {
              toValue: 0,
              useNativeDriver: true,
              tension: 100,
              friction: 10,
            }),
            Animated.spring(swipeY, {
              toValue: 0,
              useNativeDriver: true,
              tension: 100,
              friction: 10,
            }),
          ]).start();
        }
      },
    })
  ).current;

  useEffect(() => {
    if (toast?.visible) {
      // Reset swipe values when showing new toast
      swipeX.setValue(0);
      swipeY.setValue(0);
      isDismissing.current = false;

      // Show animation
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
        }),
      ]).start();

      // Auto hide after duration
      const duration = toast.duration || 4000;
      const timer = setTimeout(() => {
        if (!isDismissing.current) {
          hideToast();
        }
      }, duration);

      return () => clearTimeout(timer);
    } else {
      // Hide animation
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: -20,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [toast?.visible, toast?.duration, hideToast, fadeAnim, slideAnim, swipeX, swipeY]);

  if (!toast?.visible) {
    return null;
  }

  const getToastConfig = () => {
    switch (toast.type) {
      case 'success':
        return {
          icon: CheckCircle,
          color: '#FFFFFF',
          iconBg: '#10B981', // Strong Green 500
          borderColor: 'rgba(16, 185, 129, 0.2)', // Subtle green border
        };
      case 'error':
        return {
          icon: AlertCircle,
          color: '#FFFFFF',
          iconBg: '#EF4444', // Strong Red 500
          borderColor: 'rgba(239, 68, 68, 0.2)',
        };
      case 'warning':
        return {
          icon: AlertTriangle,
          color: '#FFFFFF',
          iconBg: '#F59E0B', // Strong Amber 500
          borderColor: 'rgba(245, 158, 11, 0.2)',
        };
      case 'info':
      default:
        return {
          icon: Info,
          color: '#FFFFFF',
          iconBg: '#3B82F6', // Strong Blue 500
          borderColor: 'rgba(59, 130, 246, 0.2)',
        };
    }
  };

  const config = getToastConfig();
  const Icon = config.icon;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [
            { translateY: Animated.add(slideAnim, swipeY) },
            { translateX: swipeX },
          ],
        },
      ]}
      {...panResponder.panHandlers}
    >
      <View style={[
        styles.toastContent, 
        { 
          borderColor: '#E5E7EB', // Clean gray border for structure
        }
      ]}>
        <View style={[styles.iconContainer, { backgroundColor: config.iconBg }]}>
          <Icon size={20} strokeWidth={2.5} {...({ color: config.color } as any)} />
        </View>
        <Text style={[styles.message, { color: '#1F2937' }]}>{toast.message}</Text>
        <TouchableOpacity onPress={hideToast} style={styles.closeButton} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <X size={18} {...({ color: "#9CA3AF" } as any)} />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    left: 16,
    right: 16,
    zIndex: 9999,
    alignItems: 'center',
  },
  toastContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16, // More rounded for modern look
    backgroundColor: '#FFFFFF', // Pure white background
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12, // Deeper, softer shadow
    shadowRadius: 24,
    elevation: 8,
    minWidth: 320,
    maxWidth: 600,
    borderWidth: 1,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10, // Squircle shape
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  message: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  closeButton: {
    padding: 4,
    marginLeft: 12,
  },
});

