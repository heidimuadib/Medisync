import React, { useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import { useChatSocket } from '../../shared_chat_messages/hooks/useChatSocket';
import { useCall } from '../../shared_chat_messages/hooks/useCall';
import CallLayout from '../../shared_chat_messages/ui/calls/CallLayout';
import { sendMessageViaAPI } from '../../shared_chat_messages/services/chat.service';
import { secureStorage } from '../../../utils/secureStorage';

export default function PatientCallScreen({ route, navigation }: any) {
  const { user } = useAuth();
  const [token, setToken] = React.useState<string | null>(null);

  // Need to get token for socket
  useEffect(() => {
    secureStorage.getItem('access_token').then(t => {
      setToken(t || null);
    });
  }, []);

  const { socket } = useChatSocket(token);
  const targetId = route?.params?.targetId || null;
  const targetName = route?.params?.targetName || 'Doctor';
  const initialOffer = route?.params?.offer || null;
  const initialType = (route?.params?.type as 'audio' | 'video') || 'video';
  const sentViaStaffId = route?.params?.sentViaStaffId;

  const hasHandledEndRef = useRef(false);

  const {
    isMuted,
    isVideoEnabled,
    isSpeakerOn,
    localStream,
    remoteStream,
    remoteVideoEnabled,
    remoteMuted,
    trackUpdateTrigger,
    isInitiator,
    formattedDuration,
    toggleMute,
    toggleVideo,
    toggleSpeaker,
    endCall,
    isEnding
  } = useCall({
    socket,
    userId: user?.id || '',
    targetId,
    initialOffer,
    initialType,
    sentViaStaffId,
    callerName: user ? `${user.first_name} ${user.last_name}`.trim() || user.email : 'Patient',
    callerAvatar: user?.profile_picture_url,
    onCallEnded: async (duration, wasInitiator) => {
      if (hasHandledEndRef.current) return;
      hasHandledEndRef.current = true;

      // Only the initiator sends the call summary to avoid duplicates.
      // We check !initialOffer to reliably identify outgoing calls (auto-dialed).
      if (!initialOffer && targetId) {
        const callTypeLabel = initialType === 'video' ? 'Video' : 'Audio';
        let messageText = '';

        if (duration && duration > 0) {
          const mins = Math.floor(duration / 60);
          const secs = duration % 60;
          const durationStr = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
          messageText = `📞 ${callTypeLabel} call ended • ${durationStr}`;
        } else {
          messageText = `📞 Missed ${callTypeLabel.toLowerCase()} call`;
        }

        try {
          await sendMessageViaAPI({
            receiverId: targetId,
            messageText: messageText,
            sentViaStaffId: sentViaStaffId
          });
        } catch (error) {
          console.error('[PatientCallScreen] Failed to send call summary:', error);
        }
      }

      if (navigation?.goBack) {
        navigation.goBack();
      }
    }
  });

  return (
    <View style={styles.container}>
      <CallLayout
        participantName={targetName}
        callStatus={isEnding ? 'Ending...' : (remoteStream ? 'In Call' : 'Connecting...')}
        isMuted={isMuted}
        isVideoEnabled={isVideoEnabled}
        isSpeakerOn={isSpeakerOn}
        onMute={toggleMute}
        onVideo={toggleVideo}
        onSpeaker={toggleSpeaker}
        onEnd={endCall}
        localStream={localStream}
        remoteStream={remoteStream}
        remoteVideoEnabled={remoteVideoEnabled}
        remoteMuted={remoteMuted}
        callType={initialType}
        formattedDuration={formattedDuration}
        trackUpdateTrigger={trackUpdateTrigger}
        isEnding={isEnding}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
