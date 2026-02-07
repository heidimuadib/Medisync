import React from 'react';
import { View, StyleSheet, Text, StatusBar, useWindowDimensions } from 'react-native';
import CallHeader from './CallHeader';
import CallControls from './CallControls';
import LocalPreview from './LocalPreview';
import RemoteStream from './RemoteStream';
import { Platform } from 'react-native';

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
  localStream?: any;
  remoteStream?: any;
  children?: React.ReactNode;
}

// Attempt to detect if native WebRTC is available
let isNativeWebRTCAvailable = false;
if (Platform.OS !== 'web') {
  try {
    require('react-native-webrtc');
    isNativeWebRTCAvailable = true;
  } catch (e) {
    isNativeWebRTCAvailable = false;
  }
}

export default function CallLayout(props: Props) {
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= 768;
  
  const { 
    participantName, 
    callStatus, 
    isMuted, 
    isVideoEnabled, 
    isSpeakerOn, 
    onMute, 
    onVideo, 
    onSpeaker, 
    onEnd, 
    onBack, 
    localStream,
    remoteStream,
    children 
  } = props;

  const containerStyle = [
    styles.container,
    isDesktop && styles.desktopContainer
  ];

  // Check if WebRTC is supported in the current environment
  const isWebRTCSupported = Platform.OS === 'web' 
    ? (typeof window !== 'undefined' && !!window.RTCPeerConnection) 
    : isNativeWebRTCAvailable;

  return (
    <View style={containerStyle}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />
      
      {/* Main video area */}
      <View style={styles.videoContainer}>
        {remoteStream ? (
          <RemoteStream stream={remoteStream} muted={false} />
        ) : (
          // Show placeholder when no remote stream
          <View style={styles.noVideoPlaceholder}>
            <Text style={styles.noVideoText}>Connecting...</Text>
          </View>
        )}
        
        {/* Floating local preview - always show when local stream exists */}
        {localStream && (
          <View style={styles.localPreviewContainer}>
            <LocalPreview stream={localStream} muted={isMuted} />
          </View>
        )}
        
        {/* Call info overlay */}
        <View style={styles.callInfoOverlay}>
          <Text style={styles.participantName}>{participantName}</Text>
          <Text style={styles.callStatus}>{callStatus}</Text>
        </View>
      </View>

      {/* Warning banner */}
      {!isWebRTCSupported && Platform.OS !== 'web' && (
        <View style={styles.warningBanner}>
          <Text style={styles.warningText}>
            ⚠️ WebRTC Native library not detected. Install react-native-webrtc and rebuild.
          </Text>
        </View>
      )}

      {/* Controls */}
      <View style={styles.controlsContainer}>
        <CallControls 
          isMuted={isMuted} 
          isVideoEnabled={isVideoEnabled} 
          isSpeakerOn={isSpeakerOn} 
          onMute={onMute} 
          onVideo={onVideo} 
          onSpeaker={onSpeaker} 
          onEnd={onEnd} 
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  desktopContainer: {
    maxWidth: 1200,
    maxHeight: 800,
    margin: 'auto',
    borderRadius: 12,
    overflow: 'hidden',
  },
  videoContainer: {
    flex: 1,
    position: 'relative',
  },
  localPreviewContainer: {
    position: 'absolute',
    top: 80,
    right: 16,
    width: 120,
    height: 160,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000000',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    zIndex: 9999,
    elevation: 20,
  },
  callInfoOverlay: {
    position: 'absolute',
    top: 60,
    left: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  participantName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  callStatus: {
    color: '#94A3B8',
    fontSize: 14,
    marginTop: 2,
  },
  warningBanner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    padding: 12,
    zIndex: 100,
  },
  warningText: {
    color: '#FFFFFF',
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '600',
  },
  controlsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingBottom: 20,
    paddingTop: 16,
  },
  noVideoPlaceholder: {
    flex: 1,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noVideoText: {
    color: '#94A3B8',
    fontSize: 18,
    fontWeight: '500',
  },
});
