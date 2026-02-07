import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface Props {
  isMuted: boolean;
  isVideoEnabled: boolean;
  isSpeakerOn: boolean;
  onMute: () => void;
  onVideo: () => void;
  onSpeaker: () => void;
  onEnd: () => void;
}

export default function CallControls({ 
  isMuted, 
  isVideoEnabled, 
  isSpeakerOn, 
  onMute, 
  onVideo, 
  onSpeaker, 
  onEnd 
}: Props) {
  return (
    <View style={styles.controls}>
      <TouchableOpacity 
        onPress={onSpeaker} 
        style={[styles.controlBtn, isSpeakerOn && styles.activeBtn]}
        activeOpacity={0.7}
      >
        <Ionicons 
          name={isSpeakerOn ? "volume-high" : "volume-mute"} 
          size={24} 
          color="#FFFFFF" 
        />
      </TouchableOpacity>

      <TouchableOpacity 
        onPress={onMute} 
        style={[styles.controlBtn, isMuted && styles.activeBtn]}
        activeOpacity={0.7}
      >
        <Ionicons 
          name={isMuted ? "mic-off" : "mic"} 
          size={24} 
          color="#FFFFFF" 
        />
      </TouchableOpacity>
      
      <TouchableOpacity 
        onPress={onVideo} 
        style={[styles.controlBtn, !isVideoEnabled && styles.activeBtn]}
        activeOpacity={0.7}
      >
        <Ionicons 
          name={isVideoEnabled ? "videocam" : "videocam-off"} 
          size={24} 
          color="#FFFFFF" 
        />
      </TouchableOpacity>
      
      <TouchableOpacity 
        onPress={onEnd} 
        style={styles.endBtn}
        activeOpacity={0.7}
      >
        <Ionicons name="call" size={28} color="#FFFFFF" style={styles.endIcon} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    gap: 20,
  },
  controlBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  endBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  endIcon: {
    transform: [{ rotate: '135deg' }],
  },
});
