import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { StreamComponentProps } from './types';

// Attempt to load RTCView dynamically
let RTCView: any;
try {
  const WebRTC = require('react-native-webrtc');
  RTCView = WebRTC.RTCView;
} catch (e) {
  // Library not found
}

export default function RemoteStream({ stream, muted, videoEnabled = true }: StreamComponentProps) {
  const streamId = stream?.id || stream?._id;
  const videoTracks = stream ? stream.getVideoTracks() : [];
  const hasActiveVideoTrack = videoTracks.length > 0 && videoTracks[0].enabled && videoTracks[0].readyState === 'live';
  
  console.log('[RemoteStream] Rendering. StreamId:', streamId, 'VideoEnabled:', videoEnabled, 'HasActiveVideoTrack:', hasActiveVideoTrack, 'Muted:', muted);
  
  if (!stream || !RTCView || !videoEnabled || !hasActiveVideoTrack) {
    console.log('[RemoteStream] Showing placeholder. Reason:', 
      !stream ? 'No stream' : 
      !RTCView ? 'No RTCView' : 
      !videoEnabled ? 'Video disabled' : 
      'No active video tracks');
      
    return (
      <View style={styles.preview} collapsable={false}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>👤</Text>
        </View>
        <Text style={styles.text}>
          {!stream ? 'Connecting...' : 'Video is off'}
        </Text>
        <Text style={styles.subText}>
          {!RTCView ? 'Camera required' : (videoEnabled && hasActiveVideoTrack ? 'Waiting for media...' : 'Partner disabled video')}
        </Text>
        {muted && (
          <View style={styles.remoteMuteIndicator}>
            <Text style={styles.remoteMuteText}>🔇 Partner Muted</Text>
          </View>
        )}
      </View>
    );
  }

  const streamURL = typeof stream.toURL === 'function' ? stream.toURL() : null;
  console.log('[RemoteStream] RTCView URL valid:', !!streamURL);

  if (!streamURL) {
    return (
      <View style={styles.preview} collapsable={false}>
        <Text style={styles.text}>Media Stream Error</Text>
      </View>
    );
  }

  return (
    <View style={styles.container} collapsable={false}>
      <RTCView
        key={`remote-video-${streamId}-${videoTracks.length}-${videoEnabled}-${hasActiveVideoTrack}`}
        streamURL={streamURL}
        style={styles.rtcView}
        objectFit="cover"
        zOrder={1}
      />
      <View style={styles.liveBadge}>
        <Text style={styles.liveBadgeText}>LIVE</Text>
      </View>
      {muted && (
        <View style={styles.muteOverlay}>
          <Text style={styles.muteText}>Partner Muted</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    borderRadius: 0,
    overflow: 'hidden',
    backgroundColor: 'transparent', // Remove background to prevent occlusion
  },
  rtcView: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
  },
  preview: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  text: {
    color: '#E2E8F0',
    fontWeight: '600',
    fontSize: 18,
    textAlign: 'center',
  },
  subText: {
    color: '#94A3B8',
    fontWeight: '400',
    fontSize: 13,
    marginTop: 6,
    textAlign: 'center',
  },
  avatarCircle: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: '#1D4ED8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 10,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 42,
  },
  remoteMuteIndicator: {
    backgroundColor: 'rgba(248, 113, 113, 0.15)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    marginTop: 12,
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.45)',
  },
  remoteMuteText: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  liveBadge: {
    position: 'absolute',
    top: 14,
    left: 14,
    backgroundColor: 'rgba(15, 23, 42, 0.62)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.35)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  liveBadgeText: {
    color: '#F8FAFC',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  muteOverlay: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(190, 24, 93, 0.84)',
    borderWidth: 1,
    borderColor: 'rgba(249, 168, 212, 0.75)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  muteText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  }
});
