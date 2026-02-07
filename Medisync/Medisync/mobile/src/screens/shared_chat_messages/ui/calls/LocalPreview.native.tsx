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

export default function LocalPreview({ stream, muted }: Props) {
  const streamId = stream?.id || stream?._id;
  console.log('[LocalPreview] Rendering. Stream:', streamId, 'RTCView available:', !!RTCView);
  
  if (!stream || !RTCView) {
    return (
      <View style={[styles.container, styles.placeholder]}>
        <Text style={styles.text}>
          {!stream ? 'No Camera' : 'Camera Off'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container} collapsable={false}>
      <RTCView
        key={`local-video-${streamId}`}
        streamURL={stream.toURL()}
        style={styles.rtcView}
        objectFit="cover"
        mirror={true}
        zOrder={2}
      />
      {muted && (
        <View style={styles.muteOverlay}>
          <Text style={styles.muteIcon}>🔇</Text>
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
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000000',
  },
  rtcView: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  placeholder: {
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  text: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 12,
    textAlign: 'center',
  },
  muteOverlay: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(239, 68, 68, 0.8)',
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  muteIcon: {
    fontSize: 12,
  }
});
