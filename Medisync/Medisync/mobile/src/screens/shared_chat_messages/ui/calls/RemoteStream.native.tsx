import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

// Attempt to load RTCView dynamically
let RTCView: any;
try {
  const WebRTC = require('react-native-webrtc');
  RTCView = WebRTC.RTCView;
} catch (e) {
  // Library not found
}

interface Props {
  stream?: any;
  muted?: boolean;
}

export default function RemoteStream({ stream, muted }: Props) {
  console.log('[RemoteStream] Stream status:', !!stream, 'Muted:', muted, 'RTCView available:', !!RTCView);
  
  if (!stream || !RTCView) {
    return (
      <View style={styles.preview}>
        <Text style={styles.text}>Waiting for partner...</Text>
        <Text style={styles.subText}>
          {!RTCView ? 'Camera required' : 'Connecting...'}
        </Text>
      </View>
    );
  }

  // Check if stream has toURL method (native stream)
  // If not, it might be a web MediaStream, which won't work with RTCView
  if (!stream.toURL) {
    console.warn('[RemoteStream] Stream does not have toURL() method. This might be a web MediaStream, which is incompatible with native RTCView.');
    return (
      <View style={styles.preview}>
        <Text style={styles.text}>Stream format incompatible</Text>
        <Text style={styles.subText}>
          Web-to-Mobile calls require native stream format
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <RTCView
        streamURL={stream.toURL()}
        style={styles.rtcView}
        objectFit="cover"
        zOrder={1}
      />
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
    backgroundColor: '#000',
  },
  rtcView: {
    flex: 1,
  },
  preview: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: '#94A3B8',
    fontWeight: '600',
    fontSize: 18,
    textAlign: 'center',
  },
  subText: {
    color: '#64748B',
    fontWeight: '400',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  muteOverlay: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  muteText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  }
});
