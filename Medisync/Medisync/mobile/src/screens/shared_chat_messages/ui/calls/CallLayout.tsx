import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Text,
  StatusBar,
  useWindowDimensions,
  PanResponder,
  Animated,
  TouchableWithoutFeedback,
  Platform,
} from 'react-native';
import CallControls from './CallControls';
import LocalPreview from './LocalPreview';
import RemoteStream from './RemoteStream';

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
  remoteVideoEnabled?: boolean;
  remoteMuted?: boolean;
  trackUpdateTrigger?: number;
  callType?: 'audio' | 'video';
  formattedDuration?: string;
  isEnding?: boolean;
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

// ── Draggable self-view dimensions ──
const PIP_W = 126;
const PIP_H = 170;
const PIP_MARGIN = 14;

// ── Auto-hide delay for controls (ms) ──
const CONTROLS_HIDE_DELAY = 4000;

export default function CallLayout(props: Props) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && screenW >= 1024;
  const isWebMobile = Platform.OS === 'web' && screenW < 768;
  const isTablet = screenW >= 768;
  const isCompact = screenW < 390;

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
    localStream,
    remoteStream,
    remoteVideoEnabled = true,
    remoteMuted = false,
    trackUpdateTrigger = 0,
    callType = 'video',
    formattedDuration,
    isEnding = false,
    children,
  } = props;

  // ────── Controls visibility (tap-to-toggle) ──────
  const [controlsVisible, setControlsVisible] = useState(true);
  const controlsOpacity = useRef(new Animated.Value(1)).current;
  const hideTimer = useRef<any>(null);

  const showControls = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    setControlsVisible(true);
    Animated.timing(controlsOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
    // Auto-hide after delay
    hideTimer.current = setTimeout(() => {
      Animated.timing(controlsOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => setControlsVisible(false));
    }, CONTROLS_HIDE_DELAY);
  }, [controlsOpacity]);

  const toggleControls = useCallback(() => {
    if (controlsVisible) {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      Animated.timing(controlsOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => setControlsVisible(false));
    } else {
      showControls();
    }
  }, [controlsVisible, controlsOpacity, showControls]);

  // Show controls on mount + start auto-hide timer
  useEffect(() => {
    showControls();
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  // ────── Draggable PiP (self-view) ──────
  // Corner snap positions
  const pipW = isCompact ? 108 : isTablet ? 160 : PIP_W;
  const pipH = isCompact ? 150 : isTablet ? 210 : PIP_H;

  const getCorners = useCallback(() => {
    const m = PIP_MARGIN;
    return {
      topRight: { x: screenW - pipW - m, y: 50 },
      topLeft: { x: m, y: 50 },
      bottomRight: { x: screenW - pipW - m, y: screenH - pipH - 140 },
      bottomLeft: { x: m, y: screenH - pipH - 140 },
    };
  }, [screenW, screenH, pipW, pipH]);

  // Start top-right
  const corners = getCorners();
  const pipPos = useRef(new Animated.ValueXY(corners.topRight)).current;
  const lastPos = useRef({ x: corners.topRight.x, y: corners.topRight.y });
  const isDragging = useRef(false);

  const snapToNearestCorner = useCallback(
    (currentX: number, currentY: number) => {
      const c = getCorners();
      const allCorners = [c.topRight, c.topLeft, c.bottomRight, c.bottomLeft];
      let nearest = allCorners[0];
      let minDist = Infinity;
      for (const corner of allCorners) {
        const dist = Math.sqrt(
          Math.pow(currentX - corner.x, 2) + Math.pow(currentY - corner.y, 2)
        );
        if (dist < minDist) {
          minDist = dist;
          nearest = corner;
        }
      }
      lastPos.current = { x: nearest.x, y: nearest.y };
      Animated.spring(pipPos, {
        toValue: nearest,
        useNativeDriver: false,
        friction: 7,
        tension: 80,
      }).start();
    },
    [pipPos, getCorners]
  );

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 5 || Math.abs(gesture.dy) > 5,
      onPanResponderGrant: () => {
        isDragging.current = false;
        pipPos.setOffset({
          x: lastPos.current.x,
          y: lastPos.current.y,
        });
        pipPos.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: (_, gesture) => {
        if (Math.abs(gesture.dx) > 5 || Math.abs(gesture.dy) > 5) {
          isDragging.current = true;
        }
        Animated.event(
          [null, { dx: pipPos.x, dy: pipPos.y }],
          { useNativeDriver: false }
        )(_, gesture);
      },
      onPanResponderRelease: (_, gesture) => {
        pipPos.flattenOffset();
        const finalX = lastPos.current.x + gesture.dx;
        const finalY = lastPos.current.y + gesture.dy;
        snapToNearestCorner(finalX, finalY);

        // If it was a tap (not a drag), toggle controls
        if (!isDragging.current) {
          toggleControls();
        }
      },
    })
  ).current;

  const containerStyle = [styles.container, isDesktop && styles.messengerContainer];

  // Check if WebRTC is supported in the current environment
  const isWebRTCSupported =
    Platform.OS === 'web'
      ? typeof window !== 'undefined' && !!window.RTCPeerConnection
      : isNativeWebRTCAvailable;

  return (
    <View style={containerStyle}>
      <StatusBar barStyle="light-content" backgroundColor="#070B14" />
      <View pointerEvents="none" style={[styles.backgroundOrb, styles.orbOne]} />
      <View pointerEvents="none" style={[styles.backgroundOrb, styles.orbTwo]} />

      {/* Desktop companion pane */}
      {isDesktop && (
        <View style={styles.sidebar}>
          <View style={styles.sidebarHeader}>
            <Text style={styles.sidebarTitle}>Live Call</Text>
          </View>
          <View style={styles.sidebarContent}>
            <View style={styles.participantInfo}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>{participantName.charAt(0)}</Text>
              </View>
              <Text style={styles.sidebarParticipantName}>{participantName}</Text>
              <View style={styles.sidebarStatusPill}>
                <View style={styles.statusDot} />
                <Text style={styles.sidebarCallStatus}>{callStatus}</Text>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* Main video stage — tap to toggle controls */}
      <TouchableWithoutFeedback onPress={toggleControls}>
        <View
          style={[
            styles.videoContainer,
            isDesktop && styles.videoContainerDesktop,
            isWebMobile && styles.videoContainerWebMobile,
          ]}
        >
          <View style={styles.videoSurface}>
            <View style={{ flex: 1 }}>
              {remoteStream && !isEnding && (
                <RemoteStream
                  stream={remoteStream}
                  muted={remoteMuted}
                  videoEnabled={remoteVideoEnabled}
                  key={`remote-view-${trackUpdateTrigger}`}
                />
              )}

              {(!remoteStream || !remoteVideoEnabled || isEnding) && (
                <View
                  style={[
                    styles.noVideoPlaceholder,
                    remoteStream && {
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      zIndex: 5,
                    },
                  ]}
                >
                  <View style={styles.placeholderRing}>
                    <View style={styles.avatarCircle}>
                      <Text style={styles.avatarText}>{participantName.charAt(0)}</Text>
                    </View>
                  </View>
                  <Text style={styles.noVideoText}>
                    {isEnding ? 'Call Ended' : (!remoteStream ? (callType === 'video' ? 'Connecting secure video...' : 'Connecting secure audio...') : `Voice Call with ${participantName}`)}
                  </Text>
                  <Text style={styles.noVideoSubText}>
                    {isEnding ? 'Closing session...' : (!remoteStream ? 'Searching for stable connection' : 'Camera is disabled for this session')}
                  </Text>
                  {remoteMuted && (
                    <View style={styles.remoteMuteIndicator}>
                      <Text style={styles.remoteMuteText}>Partner muted</Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          </View>

          {/* ── Call info overlay (fades with controls) ── */}
          <Animated.View style={[styles.callInfoOverlay, { opacity: controlsOpacity }]}>
            <Text style={styles.participantName}>{participantName}</Text>
            <View style={styles.callStatusRow}>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor:
                      callStatus === 'Connecting...' ? '#FBBF24' : '#2DD4BF',
                  },
                ]}
              />
              <Text style={styles.callStatus}>{formattedDuration || callStatus}</Text>
            </View>
          </Animated.View>

          {children}
        </View>
      </TouchableWithoutFeedback>

      {/* ── Draggable self-view (PiP) ── */}
      {localStream && (
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.localPreviewContainer,
            {
              width: pipW,
              height: pipH,
              left: pipPos.x,
              top: pipPos.y,
              // Remove right/position styling — we use absolute x/y from Animated
            },
          ]}
        >
          <LocalPreview
            stream={localStream}
            muted={isMuted}
            videoEnabled={isVideoEnabled}
            key={`local-view-${trackUpdateTrigger}`}
          />
        </Animated.View>
      )}

      {/* Warning banner */}
      {!isWebRTCSupported && Platform.OS !== 'web' && (
        <View style={styles.warningBanner}>
          <Text style={styles.warningText}>
            ⚠️ WebRTC Native library not detected. Install react-native-webrtc and
            rebuild.
          </Text>
        </View>
      )}

      {/* ── Controls (fade in/out) ── */}
      <Animated.View
        pointerEvents={controlsVisible ? 'auto' : 'none'}
        style={[
          styles.controlsContainer,
          isDesktop && styles.controlsContainerDesktop,
          isWebMobile && styles.controlsContainerWebMobile,
          { opacity: controlsOpacity },
        ]}
      >
        <CallControls
          isMuted={isMuted}
          isVideoEnabled={isVideoEnabled}
          isSpeakerOn={isSpeakerOn}
          onMute={() => { onMute(); showControls(); }}
          onVideo={() => { onVideo(); showControls(); }}
          onSpeaker={() => { onSpeaker(); showControls(); }}
          onEnd={onEnd}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070B14',
  },
  messengerContainer: {
    flexDirection: 'row',
  },
  backgroundOrb: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.45,
    zIndex: 0,
  },
  orbOne: {
    width: 300,
    height: 300,
    backgroundColor: '#123B7A',
    top: -120,
    right: -120,
  },
  orbTwo: {
    width: 260,
    height: 260,
    backgroundColor: '#0F766E',
    bottom: -120,
    left: -120,
  },
  sidebar: {
    width: 292,
    backgroundColor: 'rgba(8, 14, 27, 0.88)',
    borderRightWidth: 1,
    borderRightColor: 'rgba(148, 163, 184, 0.18)',
    zIndex: 2,
  },
  sidebarHeader: {
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.14)',
    backgroundColor: 'rgba(8, 14, 27, 0.85)',
  },
  sidebarTitle: {
    color: '#E2E8F0',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  sidebarContent: {
    flex: 1,
    padding: 24,
    paddingTop: 32,
  },
  participantInfo: {
    alignItems: 'center',
    gap: 16,
  },
  sidebarParticipantName: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  sidebarStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(15, 118, 110, 0.2)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(45, 212, 191, 0.45)',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  sidebarCallStatus: {
    color: '#5EEAD4',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  videoContainer: {
    flex: 1,
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 1,
  },
  videoContainerDesktop: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 110,
  },
  videoContainerWebMobile: {
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 110,
  },
  videoSurface: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: '#020617',
  },
  // ── Draggable PiP container ──
  localPreviewContainer: {
    position: 'absolute',
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#020617',
    borderWidth: 1.5,
    borderColor: 'rgba(226, 232, 240, 0.5)',
    zIndex: 20,
    elevation: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.55,
    shadowRadius: 20,
  },
  callInfoOverlay: {
    position: 'absolute',
    top: 60,
    left: 20,
    backgroundColor: 'rgba(7, 11, 20, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.24)',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    maxWidth: '66%',
  },
  participantName: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  callStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
    backgroundColor: '#2DD4BF',
  },
  callStatus: {
    color: '#99F6E4',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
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
    bottom: 40,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 16,
    zIndex: 30,
    elevation: 30,
  },
  controlsContainerDesktop: {
    bottom: 18,
    left: 18,
    right: 18,
  },
  controlsContainerWebMobile: {
    bottom: 10,
    paddingHorizontal: 10,
  },
  noVideoPlaceholder: {
    flex: 1,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 28,
  },
  placeholderRing: {
    borderWidth: 1,
    borderColor: 'rgba(94, 234, 212, 0.45)',
    borderRadius: 999,
    padding: 10,
  },
  avatarCircle: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: '#1D4ED8',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 10,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 42,
    fontWeight: '700',
  },
  noVideoText: {
    color: '#E2E8F0',
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  noVideoSubText: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
  },
  remoteMuteIndicator: {
    backgroundColor: 'rgba(248, 113, 113, 0.15)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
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
});
