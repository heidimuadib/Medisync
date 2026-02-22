import React from 'react';
import { View, TouchableOpacity, StyleSheet, Platform, useWindowDimensions } from 'react-native';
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
  const { width } = useWindowDimensions();
  const isWebMobile = Platform.OS === 'web' && width < 768;
  const isCompact = width < 390;

  const controlSize = isWebMobile ? 48 : isCompact ? 52 : 56;
  const endSize = isWebMobile ? 54 : isCompact ? 58 : 62;
  const iconSize = isWebMobile ? 21 : 24;

  const speakerIcon = isSpeakerOn ? 'volume-high' : 'volume-mute';
  const muteIcon = isMuted ? 'mic-off' : 'mic';
  const videoIcon = isVideoEnabled ? 'videocam' : 'videocam-off';

  return (
    <View style={styles.controlsShell}>
      <View style={[styles.controls, isWebMobile && styles.controlsWebMobile, isCompact && styles.controlsCompact]}>
      <TouchableOpacity 
        onPress={onSpeaker} 
        style={[
          styles.controlBtn,
          { width: controlSize, height: controlSize, borderRadius: controlSize / 2 },
          isSpeakerOn && styles.activeBtn,
        ]}
        activeOpacity={0.7}
      >
        <Ionicons 
          name={speakerIcon}
          size={iconSize} 
          color="#FFFFFF" 
        />
      </TouchableOpacity>

      <TouchableOpacity 
        onPress={onMute} 
        style={[
          styles.controlBtn,
          { width: controlSize, height: controlSize, borderRadius: controlSize / 2 },
          isMuted && styles.warningBtn,
        ]}
        activeOpacity={0.7}
      >
        <Ionicons 
          name={muteIcon}
          size={iconSize} 
          color="#FFFFFF" 
        />
      </TouchableOpacity>
      
      <TouchableOpacity 
        onPress={onVideo} 
        style={[
          styles.controlBtn,
          { width: controlSize, height: controlSize, borderRadius: controlSize / 2 },
          !isVideoEnabled && styles.warningBtn,
        ]}
        activeOpacity={0.7}
      >
        <Ionicons 
          name={videoIcon}
          size={iconSize} 
          color="#FFFFFF" 
        />
      </TouchableOpacity>
      
      <TouchableOpacity 
        onPress={onEnd} 
        style={[
          styles.endBtn,
          { width: endSize, height: endSize, borderRadius: endSize / 2 },
        ]}
        activeOpacity={0.7}
      >
        <Ionicons name="call" size={isWebMobile ? 24 : 28} color="#FFFFFF" style={styles.endIcon} />
      </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  controlsShell: {
    width: '100%',
    alignItems: 'center',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(7, 11, 20, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.26)',
    gap: 14,
    maxWidth: 360,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 10,
  },
  controlsWebMobile: {
    maxWidth: 320,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  controlsCompact: {
    maxWidth: 300,
    paddingHorizontal: 10,
  },
  controlBtn: {
    backgroundColor: 'rgba(51, 65, 85, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 6,
  },
  activeBtn: {
    backgroundColor: 'rgba(29, 78, 216, 0.92)',
    borderColor: 'rgba(147, 197, 253, 0.7)',
  },
  warningBtn: {
    backgroundColor: 'rgba(190, 24, 93, 0.82)',
    borderColor: 'rgba(244, 114, 182, 0.8)',
  },
  endBtn: {
    backgroundColor: '#DC2626',
    borderWidth: 1,
    borderColor: 'rgba(254, 202, 202, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 12,
  },
  endIcon: {
    transform: [{ rotate: '135deg' }],
  },
});
