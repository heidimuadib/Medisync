import React, { useState, useRef, useEffect } from 'react';
import { View, TextInput, Text, StyleSheet, Animated, TextInputProps, Platform, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

interface FloatingLabelInputProps extends TextInputProps {
  label: string;
  icon?: keyof typeof MaterialIcons.glyphMap;
  error?: string;
}

const FloatingLabelInput = React.forwardRef<TextInput, FloatingLabelInputProps>(({
  label,
  icon,
  error,
  value,
  style,
  secureTextEntry,
  onFocus,
  onBlur,
  ...props
}, ref) => {
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const animatedLabel = useRef(new Animated.Value(value ? 1 : 0)).current;
  const animatedBorder = useRef(new Animated.Value(0)).current;

  const isPasswordField = secureTextEntry === true;

  useEffect(() => {
    Animated.timing(animatedLabel, {
      toValue: isFocused || value ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [isFocused, value]);

  useEffect(() => {
    Animated.timing(animatedBorder, {
      toValue: isFocused ? 1 : 0,
      duration: 250,
      useNativeDriver: false,
    }).start();
  }, [isFocused]);

  const labelStyle = {
    position: 'absolute' as const,
    left: icon ? 48 : 18,
    top: animatedLabel.interpolate({
      inputRange: [0, 1],
      outputRange: [18, -8],
    }),
    fontSize: animatedLabel.interpolate({
      inputRange: [0, 1],
      outputRange: [15, 11],
    }),
    color: animatedLabel.interpolate({
      inputRange: [0, 1],
      outputRange: [
        error ? '#EF4444' : '#9CA3AF',
        error ? '#EF4444' : isFocused ? '#2563EB' : '#6B7280',
      ],
    }),
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 5,
    fontWeight: '600' as const,
    letterSpacing: 0.3,
  };

  const borderColor = animatedBorder.interpolate({
    inputRange: [0, 1],
    outputRange: [
      error ? '#FCA5A5' : '#E5E7EB',
      error ? '#EF4444' : '#2563EB',
    ],
  });

  return (
    <View style={styles.container}>
      <Animated.View style={[
        styles.inputContainer,
        { borderColor },
        error && styles.inputContainerError,
      ]}>
        {icon && (
          <View style={styles.iconContainer}>
            <MaterialIcons
              name={icon}
              size={20}
              color={error ? '#EF4444' : isFocused ? '#2563EB' : '#9CA3AF'}
            />
          </View>
        )}
        <Animated.Text style={labelStyle}>
          {label}
        </Animated.Text>
        <TextInput
          {...props}
          ref={ref}
          value={value}
          secureTextEntry={isPasswordField && !isPasswordVisible}
          placeholderTextColor="#C0C7D0"
          onFocus={(e) => {
            setIsFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            icon && styles.inputWithIcon,
            isPasswordField && styles.inputWithToggle,
            style,
          ]}
        />
        {isPasswordField && (
          <TouchableOpacity
            style={styles.toggleButton}
            onPress={() => setIsPasswordVisible(!isPasswordVisible)}
            activeOpacity={0.7}
          >
            <MaterialIcons
              name={isPasswordVisible ? 'visibility' : 'visibility-off'}
              size={20}
              color={isFocused ? '#2563EB' : '#9CA3AF'}
            />
          </TouchableOpacity>
        )}
      </Animated.View>
      {error && (
        <Text style={styles.errorText}>{error}</Text>
      )}
    </View>
  );
});

export default FloatingLabelInput;

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: 18,
  },
  inputContainer: {
    position: 'relative',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  inputContainerError: {
    borderColor: '#FCA5A5',
  },
  iconContainer: {
    position: 'absolute',
    left: 16,
    top: 18,
    zIndex: 1,
  },
  input: {
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 12,
    fontSize: 16,
    color: '#1F2937',
    minHeight: 56,
    letterSpacing: 0.2,
  },
  inputWithIcon: {
    paddingLeft: 48,
  },
  inputWithToggle: {
    paddingRight: 48,
  },
  toggleButton: {
    position: 'absolute',
    right: 16,
    top: 18,
    zIndex: 1,
    padding: 4,
  },
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: 5,
    marginLeft: 4,
    fontWeight: '500',
  },
});
