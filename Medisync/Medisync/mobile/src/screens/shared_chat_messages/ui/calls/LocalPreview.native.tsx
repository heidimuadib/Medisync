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

export default function LocalPreview({ stream, muted, videoEnabled = true, trackUpdateTrigger }: StreamComponentProps) {
  const streamId = stream?.id || stream?._id;
  const videoTracks = stream ? stream.getVideoTracks() : [];
  const hasVideoTrack = videoTracks.length > 0 && videoTracks[0].enabled && videoTracks[0].readyState === 'live';

  console.log('[LocalPreview] Rendering. StreamId:', streamId, 'VideoEnabled:', videoEnabled, 'HasVideoTrack:', hasVideoTrack, 'Muted:', muted);
  
  if (!stream || !RTCView || !videoEnabled || !hasVideoTrack) {
    console.log('[LocalPreview] Showing placeholder. Reason:', 
      !stream ? 'No stream' : 
      !RTCView ? 'No RTCView' : 
      !videoEnabled ? 'Video disabled' : 
      'No active video tracks');

    return (
      <View style={[styles.container, styles.placeholder]} collapsable={false}>
        <View style={styles.placeholderIconContainer}>
          <Text style={styles.placeholderIcon}>👤</Text>
        </View>
        <Text style={styles.text}>
          {!stream ? 'Camera Off' : (videoEnabled && hasVideoTrack ? 'No Camera' : 'Camera Off')}
        </Text>
      </View>
    );
  }

  const streamURL = typeof stream.toURL === 'function' ? stream.toURL() : null;
  console.log('[LocalPreview] RTCView URL:', streamURL);

  if (!streamURL) {
    return (
      <View style={[styles.container, styles.placeholder]} collapsable={false}>
        <Text style={styles.text}>Invalid Stream</Text>
      </View>
    );
  }

  return (
    <View style={styles.container} collapsable={false}>
      <RTCView
        key={`local-video-${streamId}-${videoTracks.length}-${videoEnabled}-${hasVideoTrack}`}
        streamURL={streamURL}
        style={styles.rtcView}
        objectFit="cover"
        mirror={true}
        zOrder={2}
      />
      <View style={styles.frameOverlay} />
      {muted && (
        <View style={styles.muteOverlay}>
          <Text style={styles.muteIcon}>MUTED</Text>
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
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  rtcView: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
  },
  placeholder: {
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.32)',
    padding: 8,
  },
  placeholderIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(37, 99, 235, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  placeholderIcon: {
    fontSize: 20,
  },
  text: {
    color: '#E2E8F0',
    fontWeight: '700',
    fontSize: 10,
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  frameOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.35)',
    borderRadius: 14,
  },
  muteOverlay: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(190, 24, 93, 0.86)',
    borderWidth: 1,
    borderColor: 'rgba(249, 168, 212, 0.7)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  muteIcon: {
    fontSize: 9,
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.4,
  }
});
