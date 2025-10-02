import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Animated, Keyboard } from 'react-native';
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
      // When keyboard appears, hide buttons
      if (!isFocused) {
        setIsFocused(true);
        Animated.timing(leftButtonsWidth, {
          toValue: 0,
          duration: 200,
          useNativeDriver: false,
        }).start();
      }
    });

    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
      // When keyboard is dismissed, show buttons if no text
      if (!value.trim()) {
        setIsFocused(false);
        Animated.timing(leftButtonsWidth, {
          toValue: 102,
          duration: 200,
          useNativeDriver: false,
        }).start();
      }
    });

    return () => {
      keyboardDidShowListener?.remove();
      keyboardDidHideListener?.remove();
    };
  }, [value, leftButtonsWidth, isFocused]);
  
  const handleFocus = () => {
    setIsFocused(true);
    // Animate left buttons to collapse
    Animated.timing(leftButtonsWidth, {
      toValue: 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  };

  const handleBlur = () => {
    // Don't immediately show buttons on blur - let keyboard listener handle it
    // This prevents flickering when keyboard is still visible
  };

  const handleTextChange = (text: string) => {
    onChange(text);
    // If user starts typing and buttons are visible, hide them
    if (text.trim() && !isFocused) {
      handleFocus();
    }
    // If user clears all text, we'll let the keyboard listener handle showing buttons
    // This ensures buttons only appear when keyboard is actually dismissed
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
    borderTopColor: '#e0e7ef',
    paddingHorizontal: 8,
    paddingVertical: 6, // restore to comfortable value
    minHeight: 40, // restore to comfortable value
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
    backgroundColor: '#f8fafc',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 3, // restore to comfortable value
    marginRight: 6,
    minHeight: 30, // restore to comfortable value
  },
});
