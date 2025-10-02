import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useCall } from '../../shared_chat_messages/hooks/useCall';
import CallLayout from '../../shared_chat_messages/ui/calls/CallLayout';
import LocalPreview from '../../shared_chat_messages/ui/calls/LocalPreview.native';
import RemoteStream from '../../shared_chat_messages/ui/calls/RemoteStream.native';

export default function PatientCallScreen() {
  const { isMuted, isVideoEnabled, isSpeakerOn, toggleMute, toggleVideo, toggleSpeaker, endCall } = useCall();
  return (
    <View style={styles.container}>
      <CallLayout
        participantName={'Doctor'}
        callStatus={'In Call'}
        isMuted={isMuted}
        isVideoEnabled={isVideoEnabled}
        isSpeakerOn={isSpeakerOn}
        onMute={toggleMute}
        onVideo={toggleVideo}
        onSpeaker={toggleSpeaker}
        onEnd={endCall}
      >
        <RemoteStream />
        <LocalPreview />
      </CallLayout>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
