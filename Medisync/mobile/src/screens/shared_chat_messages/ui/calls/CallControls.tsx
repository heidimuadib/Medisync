import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';

interface Props {
  isMuted: boolean;
  isVideoEnabled: boolean;
  isSpeakerOn: boolean;
  onMute: () => void;
  onVideo: () => void;
  onSpeaker: () => void;
  onEnd: () => void;
}

export default function CallControls({ isMuted, isVideoEnabled, isSpeakerOn, onMute, onVideo, onSpeaker, onEnd }: Props) {
  return (
    <View style={styles.controls}>
      <TouchableOpacity onPress={onMute} style={[styles.btn, isMuted && styles.activeBtn]}>
        <Text style={styles.btnText}>{isMuted ? 'Unmute' : 'Mute'}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onVideo} style={[styles.btn, !isVideoEnabled && styles.activeBtn]}>
        <Text style={styles.btnText}>{isVideoEnabled ? 'Video On' : 'Video Off'}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onSpeaker} style={[styles.btn, isSpeakerOn && styles.activeBtn]}>
        <Text style={styles.btnText}>{isSpeakerOn ? 'Speaker On' : 'Speaker Off'}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onEnd} style={[styles.btn, styles.endBtn]}>
        <Text style={styles.endBtnText}>End</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  btn: {
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
    marginHorizontal: 6,
    borderWidth: 1,
    borderColor: '#e0e7ef',
  },
  activeBtn: {
    backgroundColor: '#3b82f6',
  },
  btnText: {
    color: '#0f172a',
    fontWeight: '700',
    fontSize: 15,
  },
  endBtn: {
    backgroundColor: '#ef4444',
    borderColor: '#ef4444',
  },
  endBtnText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 15,
  },
});
