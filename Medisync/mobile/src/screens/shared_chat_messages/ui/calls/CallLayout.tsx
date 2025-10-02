import React from 'react';
import { View, StyleSheet } from 'react-native';
import CallHeader from './CallHeader';
import CallControls from './CallControls';

interface Props {
  participantName: string;
  callStatus: string;
  isMuted: boolean;
  isVideoEnabled: boolean;
  isSpeakerOn: boolean;
  onMute: () => void;
  onVideo: () => void;
  onSpeaker: () => void;
  onEnd: () => void;
  onBack?: () => void;
  children?: React.ReactNode;
}

export default function CallLayout(props: Props) {
  const { participantName, callStatus, isMuted, isVideoEnabled, isSpeakerOn, onMute, onVideo, onSpeaker, onEnd, onBack, children } = props;
  return (
    <View style={styles.container}>
      <CallHeader participantName={participantName} callStatus={callStatus} onBack={onBack} />
      <View style={styles.body}>{children}</View>
      <CallControls isMuted={isMuted} isVideoEnabled={isVideoEnabled} isSpeakerOn={isSpeakerOn} onMute={onMute} onVideo={onVideo} onSpeaker={onSpeaker} onEnd={onEnd} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    margin: 8,
    shadowColor: '#3b82f6',
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
});
