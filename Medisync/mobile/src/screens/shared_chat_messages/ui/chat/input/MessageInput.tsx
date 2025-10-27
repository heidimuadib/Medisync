import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Animated, Keyboard, Platform } from 'react-native';
import AttachmentButton from './AttachmentButton';
import EmojiButton from './EmojiButton';
import TextComposer from './TextComposer';
import SendButton from './SendButton';
import VoiceButton from './VoiceButton';
import CameraButton from './CameraButton';

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  onAttach: () => void;
  onEmoji: () => void;
  onVoice: () => void;
  onCamera: () => void;
}

export default function MessageInput({ value, onChange, onSend, onAttach, onEmoji, onVoice, onCamera }: Props) {
  const [isFocused, setIsFocused] = useState(false);
  const [leftButtonsWidth] = useState(new Animated.Value(102)); // Initial width for 3 buttons (32+2+32+2+32+2)
  
  // Listen for keyboard events
  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', () => {
      setIsFocused(true);
      Animated.timing(leftButtonsWidth, {
        toValue: 0,
        duration: 200,
        useNativeDriver: false,
      }).start();
    });

    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setIsFocused(false);
      if (!value.trim()) {
        Animated.timing(leftButtonsWidth, {
          toValue: 102,
          duration: 200,
          useNativeDriver: false,
        }).start();
      } else {
        // Keep buttons hidden if there's text
        leftButtonsWidth.setValue(0);
      }
    });

    return () => {
      keyboardDidShowListener?.remove();
      keyboardDidHideListener?.remove();
    };
  }, [value, leftButtonsWidth]);
  
  const handleFocus = () => {
    if (!isFocused) {
      setIsFocused(true);
      Animated.timing(leftButtonsWidth, {
        toValue: 0,
        duration: 200,
        useNativeDriver: false,
      }).start();
    }
  };

  const handleBlur = () => {
    // Only update if keyboard is actually dismissed
    // This prevents unnecessary state changes
  };

  const handleTextChange = (text: string) => {
    onChange(text);
  };

  return (
    <View style={styles.inputWrap}>
      {/* Left side buttons - animated width */}
      <Animated.View style={[styles.leftButtons, { width: leftButtonsWidth, overflow: 'hidden' }]}>
        <CameraButton onCamera={onCamera} />
        <AttachmentButton onAttach={onAttach} />
        <VoiceButton onVoice={onVoice} />
      </Animated.View>
      
      {/* Text input in the middle */}
      <View style={styles.textInputContainer}>
        <TextComposer 
          value={value} 
          onChange={handleTextChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
        />
        <EmojiButton onEmoji={onEmoji} />
      </View>
      
      {/* Send button on the right */}
      <SendButton onSend={onSend} />
    </View>
  );
}

const styles = StyleSheet.create({
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e4e6ea',
    paddingHorizontal: 12,
    paddingVertical: 8,
    paddingBottom: Platform.OS === 'ios' ? 8 : 12,
    minHeight: 60,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  leftButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 6,
    height: 36,
  },
  textInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f2f5',
    borderRadius: 25,
    borderWidth: 0,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    minHeight: 40,
  },
});
