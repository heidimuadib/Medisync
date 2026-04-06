import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  TextInput,
  Animated,
  Image,
  Keyboard,
  Platform,
  FlatList,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Modal,
  Linking,
  useWindowDimensions,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { User } from 'lucide-react-native';
import type { Message } from '../../types/chat.types';
import MessageAvatar from './MessageAvatar';
import { useAuth } from '../../../../context/AuthContext';
import { getBackendUrl } from '../../../../utils/networkConfig';
import EmojiPicker from './EmojiPicker';
import { useVoiceRecorder } from '../../hooks/useVoiceRecorder';
import VoiceMessage from './VoiceMessage';
import { Video, ResizeMode } from 'expo-av';
import ConversationDetails from './ConversationDetails';

interface Props {
  contactName: string;
  contactAvatar?: string;
  contactEmail?: string;
  initials?: string;
  userId?: string | number;
  messages: Message[];
  newMessage: string;
  loading?: boolean;
  isTyping?: boolean;
  onBack?: () => void;
  onVideoCall?: () => void;
  onAudioCall?: () => void;
  onChangeMessage: (v: string) => void;
  onSend: () => void;
  onAttach?: () => void;
  onEmoji?: () => void;
  onVoice?: () => void;
  onCamera?: () => void;
  onSendAudio?: (url: string, duration: number) => void;
  formatTime: (iso: string) => string;
  formatDate?: (t: string) => string;
  contactId?: string | number;
  contactRole?: string;
  // Optional pagination (non-breaking)
  loadingMore?: boolean;
  hasMoreMessages?: boolean;
  onLoadMore?: () => void;
  hasLoadedOnce?: boolean;
  messagesEndRef?: any;
  selectedStaffId?: string; // For doctor: ID of selected staff member
  // Options
  onEdit?: (messageId: string, content: string) => void;
  onDeleteForMe?: (messageId: string) => void;
  onDeleteForEveryone?: (messageId: string) => void;
  // Editing state
  isEditing?: boolean;
  onCancelEdit?: () => void;
  onSaveEdit?: () => void;
}

const VideoMessage = React.memo(({ videoUrl, resolveMediaUrl }: { videoUrl: string, resolveMediaUrl: (url?: string) => string | undefined }) => {
  const videoRef = useRef<Video>(null);

  // Use useMemo for the source object to prevent rapid re-mounting
  const source = React.useMemo(() => ({ uri: resolveMediaUrl(videoUrl) || '' }), [videoUrl, resolveMediaUrl]);

  return (
    <View style={{ width: 240, height: 240, backgroundColor: '#000', borderRadius: 12, overflow: 'hidden' }}>
      <Video
        ref={videoRef}
        source={source}
        rate={1.0}
        volume={1.0}
        isMuted={false}
        resizeMode={ResizeMode.COVER}
        shouldPlay={false}
        usePoster={true}
        useNativeControls
        progressUpdateIntervalMillis={2000} // Reduce bridge traffic
        onPlaybackStatusUpdate={(status) => {
          if (status.isLoaded && status.didJustFinish) {
            videoRef.current?.setPositionAsync(0);
          }
        }}
        style={{ width: 240, height: 240 }}
      />
    </View>
  );
});

const MessageItem = React.memo((props: any) => {
  const { m, mine, senderName, senderAvatar, timeDisplay, resolveMediaUrl, setPreviewImage, onLongPress, onVideoCall, onAudioCall, isSequence, isLastInSequence, showAvatar } = props;
  const isImageOnly = !!(m.imageUrl && !m.content && !m.audioUrl && !m.fileUrl && !m.videoUrl);
  const isVideoOnly = !!(m.videoUrl && !m.content && !m.audioUrl && !m.fileUrl && !m.imageUrl);
  const isAudioOnly = !!(m.audioUrl && !m.content && !m.fileUrl && !m.imageUrl && !m.videoUrl);
  const isFileOnly = !!(m.fileUrl && !m.content && !m.audioUrl && !m.imageUrl && !m.videoUrl);
  const isCallLog = !!(m.content && (m.content.toLowerCase().includes('call ended') || m.content.toLowerCase().includes('missed')));
  const isMediaOnly = isImageOnly || isVideoOnly;
  const isSpecial = isMediaOnly || isFileOnly || isAudioOnly || isCallLog;
  const isEdited = !!m.isEdited;

  // Messenger-style bubble grouping radiuses
  const bubbleRadius = {
    borderTopRightRadius: mine ? (isSequence ? 4 : 18) : 18,
    borderTopLeftRadius: !mine ? (isSequence ? 4 : 18) : 18,
    borderBottomRightRadius: mine ? (isLastInSequence ? 18 : 4) : 18,
    borderBottomLeftRadius: !mine ? (isLastInSequence ? 18 : 4) : 18,
  };

  return (
    <View style={{
      flexDirection: 'row',
      alignItems: 'flex-end',
      marginTop: isSequence ? 1 : 10,
      marginBottom: isLastInSequence ? 1 : 0,
    }}>
      {!mine && (
        <View style={{ width: 36, marginRight: 2 }}>
          {showAvatar && (
            <MessageAvatar name={senderName} src={senderAvatar} size={30} />
          )}
        </View>
      )}
      <TouchableOpacity
        activeOpacity={0.8}
        onLongPress={() => onLongPress(m)}
        style={{ flex: 1, alignItems: mine ? 'flex-end' : 'flex-start' }}
      >
        <View style={[
          styles.bubble,
          {
            backgroundColor: isMediaOnly ? 'transparent' : (mine ? '#0084ff' : '#f8fafc'),
            // Remove bubble background for special types that define their own background
            paddingHorizontal: isSpecial ? 0 : 3,
            paddingVertical: isSpecial ? 0 : 3,
            borderRadius: isCallLog ? 20 : 18,
            // Files and Media should not have the blue/gray bubble container background
            ...(isFileOnly || isMediaOnly || isCallLog ? { backgroundColor: 'transparent', elevation: 0, shadowOpacity: 0, borderWidth: 0 } : {}),
            overflow: 'hidden',
          },
          !isCallLog && bubbleRadius,
          isMediaOnly && { elevation: 0, shadowOpacity: 0 }
        ]}>
          {m.imageUrl && (
            <TouchableOpacity onPress={() => setPreviewImage(resolveMediaUrl(m.imageUrl) || null)}>
              <Image
                source={{ uri: resolveMediaUrl(m.imageUrl) || '' }}
                style={{ width: 220, height: 220, backgroundColor: '#e5e7eb', borderRadius: 16 }}
                resizeMode="cover"
              />
            </TouchableOpacity>
          )}

          {m.videoUrl && (
            <VideoMessage videoUrl={m.videoUrl} resolveMediaUrl={resolveMediaUrl} />
          )}

          <View style={{
            paddingHorizontal: isSpecial ? 0 : 10,
            paddingVertical: isSpecial ? 0 : 6,
            minWidth: m.fileUrl ? 180 : (m.audioUrl ? 160 : 0),
          }}>
            {m.audioUrl ? (
              <View style={{
                backgroundColor: mine ? '#0084ff' : '#f8fafc',
                borderWidth: mine ? 0 : 1,
                borderColor: '#e5e7eb',
                overflow: 'hidden',
                paddingHorizontal: 12,
                borderRadius: 18,
                paddingVertical: 2,
              }}>
                <VoiceMessage uri={resolveMediaUrl(m.audioUrl) || ''} duration={m.duration} mine={mine} />
              </View>
            ) : null}

            {m.fileUrl && !m.videoUrl ? (
              <TouchableOpacity
                style={[
                  styles.fileContainer,
                  {
                    backgroundColor: mine ? '#0084ff' : '#fff',
                    borderColor: mine ? 'transparent' : '#e5e7eb',
                    borderWidth: 1,
                    padding: 10,
                    borderRadius: 16,
                    marginBottom: m.content ? 8 : 0,
                  }
                ]}
                onPress={() => {
                  const url = resolveMediaUrl(m.fileUrl);
                  if (url) {
                    if (Platform.OS === 'web') {
                      window.open(url, '_blank');
                    } else {
                      Alert.alert(
                        'Download Document',
                        `Do you want to download and open "${m.fileName || 'this document'}" outside the app?`,
                        [
                          { text: 'Cancel', style: 'cancel' },
                          { text: 'Download / Open', onPress: () => Linking.openURL(url) }
                        ]
                      );
                    }
                  }
                }}
              >
                <View style={{
                  width: 38,
                  height: 38,
                  borderRadius: 8,
                  backgroundColor: mine ? 'rgba(255,255,255,0.2)' : '#e0f2fe',
                  justifyContent: 'center',
                  alignItems: 'center'
                }}>
                  <Ionicons
                    name={
                      String(m.fileName || '').toLowerCase().endsWith('.pdf') ? "document-text" :
                        String(m.fileName || '').toLowerCase().match(/\.(doc|docx)$/) ? "document" :
                          String(m.fileName || '').toLowerCase().match(/\.(xls|xlsx)$/) ? "grid" :
                            "document-attach"
                    }
                    size={22}
                    color={mine ? 'white' : '#0084ff'}
                  />
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '700',
                      color: mine ? 'white' : '#1f2937',
                    }}
                    numberOfLines={1}
                  >
                    {(m.fileName && m.fileName.trim() !== '') ? m.fileName : 'Document'}
                  </Text>
                  <Text style={{
                    fontSize: 10,
                    color: mine ? 'rgba(255,255,255,0.7)' : '#6b7280',
                    marginTop: 1
                  }}>
                    {String(m.fileName || '').split('.').pop()?.toUpperCase() || 'FILE'} • Tap to view
                  </Text>
                </View>
              </TouchableOpacity>
            ) : null}

            {isCallLog ? (
              <View style={{
                backgroundColor: '#f3f4f6',
                padding: 8,
                borderRadius: 16,
                width: 160,
                alignItems: 'center',
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%', marginBottom: 6 }}>
                  <View style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    backgroundColor: '#9ca3af',
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginRight: 8
                  }}>
                    <Ionicons
                      name={m.content.toLowerCase().includes('video') ? "videocam" : "call"}
                      size={18}
                      color="white"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '700', fontSize: 12, color: '#1f2937' }}>
                      {m.content.toLowerCase().includes('video') ? 'Video call' : 'Audio call'}
                    </Text>
                    <Text style={{ fontSize: 10, color: '#6b7280' }}>
                      {m.duration ? `${Math.floor(m.duration / 60)}m ${m.duration % 60}s` : (m.content || 'Ended')}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => m.content.toLowerCase().includes('video') ? onVideoCall?.() : onAudioCall?.()}
                  style={{
                    backgroundColor: 'white',
                    width: '100%',
                    paddingVertical: 5,
                    borderRadius: 8,
                    alignItems: 'center',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.05,
                    shadowRadius: 1,
                    elevation: 1,
                  }}
                >
                  <Text style={{ fontWeight: '600', fontSize: 11, color: '#1f2937' }}>Call again</Text>
                </TouchableOpacity>
              </View>
            ) : m.content ? (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flexShrink: 1 }}>
                  <Text style={{
                    fontSize: 15,
                    color: mine ? 'white' : '#1f2937',
                    lineHeight: 20,
                  }}>
                    {m.content}
                  </Text>
                  {isEdited && (
                    <Text style={{
                      color: mine ? 'rgba(255,255,255,0.7)' : '#9ca3af',
                      fontSize: 10,
                      fontStyle: 'italic',
                      marginTop: 2,
                      alignSelf: 'flex-start'
                    }}>
                      edited
                    </Text>
                  )}
                </View>
              </View>
            ) : null}

            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'flex-end',
              marginTop: isMediaOnly ? 0 : 6,
              marginBottom: 0
            }}>
              {timeDisplay ? (
                <Text style={{
                  color: isMediaOnly ? '#fff' : (mine ? 'rgba(255,255,255,0.85)' : '#64748b'),
                  fontSize: 10,
                  fontWeight: '500',
                  marginRight: 4
                }}>{timeDisplay}</Text>
              ) : null}
              {mine && m.status && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons
                    name={m.status === 'read' ? "checkmark-done" : (m.status === 'delivered' ? "checkmark-done-outline" : m.status === 'sent' ? "checkmark-outline" : "time-outline")}
                    size={12}
                    color={isMediaOnly ? "#fff" : (mine ? "rgba(255,255,255,0.6)" : "#64748b")}
                  />
                </View>
              )}
            </View>
          </View>
        </View>
      </TouchableOpacity >
    </View >
  );
}, (prev, next) => {
  return prev.m.id === next.m.id &&
    prev.m.status === next.m.status &&
    prev.m.isRead === next.m.isRead &&
    prev.m.content === next.m.content &&
    prev.mine === next.mine &&
    prev.senderAvatar === next.senderAvatar &&
    prev.m.isEdited === next.m.isEdited;
});

export default function ChatLayout({
  contactName,
  contactAvatar,
  contactEmail,
  initials,
  userId,
  messages,
  newMessage,
  isTyping,
  onBack,
  onVideoCall,
  onAudioCall,
  onChangeMessage,
  onSend,
  onAttach,
  onEmoji,
  onVoice,
  onCamera,
  onSendAudio,
  formatTime,
  formatDate,
  loadingMore,
  hasMoreMessages,
  onLoadMore,
  hasLoadedOnce,
  messagesEndRef,
  selectedStaffId,
  onEdit,
  onDeleteForMe,
  onDeleteForEveryone,
  isEditing,
  onCancelEdit,
  onSaveEdit,
  contactRole,
  contactId,
}: Props) {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<Message>>(null);
  const inputRef = useRef<TextInput | null>(null);

  const [inputHeight, setInputHeight] = useState(50);
  const keyboardHeightAnim = useRef(new Animated.Value(0)).current;
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [timeKey, setTimeKey] = useState(0);
  const [messagesKey, setMessagesKey] = useState(0);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [showContextMenu, setShowContextMenu] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const pickerHeightAnim = useRef(new Animated.Value(0)).current;

  // State for token
  const [token, setToken] = useState<string | undefined>(undefined);
  useEffect(() => {
    import('../../../../utils/secureStorage').then(({ secureStorage }) => {
      secureStorage.getItem('access_token').then(t => setToken(t || undefined));
    });
  }, []);

  const reversedMessages = React.useMemo(() => [...messages].reverse(), [messages]);

  // Use token for voice uploads
  const { isRecording, recordingDuration, isUploading, startRecording, stopRecording, cancelRecording } = useVoiceRecorder(
    token,
    (audioUrl, duration) => {
      if (onSendAudio) {
        onSendAudio(audioUrl, duration);
      }
    }
  );

  // We need to override stopRecording to actually call onSendAudio from parent
  const handleStopRecording = async () => {
    // This is tricky because useVoiceRecorder handles the upload internally.
    // I should probably modify useVoiceRecorder to return the URL or accept a callback.
  };

  const reliableScrollToBottom = (animated = false) => {
    requestAnimationFrame(() => {
      listRef.current?.scrollToOffset({ offset: 0, animated: false });
    });
  };

  const handleListScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    setIsAtBottom(y < 80);
  };

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, e => {
      setShowEmojiPicker(false); // Close emoji picker when keyboard shows
      Animated.timing(pickerHeightAnim, {
        toValue: 0,
        duration: 100,
        useNativeDriver: false,
      }).start();
      const height = e?.endCoordinates?.height ?? 300;
      const duration = e?.duration ?? 200;
      Animated.timing(keyboardHeightAnim, {
        toValue: height,
        duration,
        useNativeDriver: false,
      }).start(() => { if (isAtBottom) reliableScrollToBottom(false); });
    });
    const hideSub = Keyboard.addListener(hideEvent, e => {
      const duration = e?.duration ?? 180;
      Animated.timing(keyboardHeightAnim, {
        toValue: 0,
        duration,
        useNativeDriver: false,
      }).start();
    });
    return () => { showSub.remove(); hideSub.remove(); };
  }, [isAtBottom, keyboardHeightAnim]);

  useEffect(() => { if (messages.length > 0 && isAtBottom) reliableScrollToBottom(); }, [messages, isAtBottom, showEmojiPicker]);

  // Update messagesKey when messages count changes to force FlatList re-render for real-time updates
  const prevMessagesLengthRef = useRef(messages.length);
  useEffect(() => {
    if (messages.length !== prevMessagesLengthRef.current) {
      setMessagesKey(prev => prev + 1);
      prevMessagesLengthRef.current = messages.length;
    }
  }, [messages]);

  useEffect(() => {
    if (hasLoadedOnce) reliableScrollToBottom(false);
  }, [hasLoadedOnce]);

  // Auto-focus input on mount for native mobile to ensure keyboard shows
  useEffect(() => {
    if (Platform.OS !== 'web') {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 300); // Small delay to ensure component is fully mounted
      return () => clearTimeout(timer);
    }
  }, []);

  const toggleEmojiPicker = () => {
    if (showEmojiPicker) {
      setShowEmojiPicker(false);
      Animated.timing(pickerHeightAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: false,
      }).start();
      inputRef.current?.focus();
    } else {
      Keyboard.dismiss();
      setShowEmojiPicker(true);
      Animated.timing(pickerHeightAnim, {
        toValue: 300,
        duration: 250,
        useNativeDriver: false,
      }).start();
    }
    if (onEmoji) onEmoji();
  };

  const handleEmojiSelect = (emoji: string) => {
    onChangeMessage(newMessage + emoji);
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeKey(prev => prev + 1);
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  const handleListContentSizeChange = (w: number, h: number) => {
    if (messages.length > 0 && isAtBottom) reliableScrollToBottom(false);
  };

  const handleInputContentSizeChange = (e: any) => {
    const h = Math.min(100, Math.max(40, e?.nativeEvent?.contentSize?.height ?? 40));
    setInputHeight(h);
    if (isAtBottom) reliableScrollToBottom(false);
  };

  const handleSend = () => { if (newMessage.trim()) onSend(); };

  const resolveMediaUrl = (url?: string) => {
    if (!url) return url;
    const base = getBackendUrl().replace(/\/$/, '');
    // If already absolute, but points to a different host and includes /uploads/, rewrite to current base
    if (url.startsWith('http')) {
      try {
        const parsed = new URL(url);
        const baseHost = new URL(base).host;
        if (parsed.host !== baseHost && url.includes('/uploads/')) {
          const idx = url.indexOf('/uploads/');
          return `${base}${url.substring(idx)}`;
        }
      } catch {
        // fall through
      }
      return url;
    }
    return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  const handleLongPress = (m: Message) => {
    setSelectedMessage(m);
    setShowContextMenu(true);
  };

  const handleOptionSelect = (type: 'edit' | 'deleteMe' | 'deleteEveryone') => {
    if (!selectedMessage) return;
    setShowContextMenu(false);
    if (type === 'edit') {
      if (onEdit) onEdit(selectedMessage.id, selectedMessage.content);
    } else if (type === 'deleteMe') {
      if (onDeleteForMe) onDeleteForMe(selectedMessage.id);
    } else if (type === 'deleteEveryone') {
      if (onDeleteForEveryone) onDeleteForEveryone(selectedMessage.id);
    }
  };

  const RootView = Platform.OS === 'web' ? View : SafeAreaView;
  const { width } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === 'web' && width >= 768;

  return (
    <RootView style={styles.container} {...(Platform.OS !== 'web' ? { edges: ['top', 'bottom'] } : {})}>
      {/* HEADER */}
      <View style={styles.header}>
        {(!isDesktopWeb && onBack) && (
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#0084ff" />
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
          onPress={() => setShowDetails(true)}
          activeOpacity={0.7}
        >
          <View style={styles.avatarWrap}>
            {contactAvatar ? (
              <Image source={{ uri: contactAvatar }} style={styles.avatarImage} />
            ) : (
              <View style={{ marginTop: 40 * 0.15 }}>
                <User
                  size={40 * 0.85}
                  {...({ color: '#FFFFFF', fill: '#FFFFFF', strokeWidth: 0 } as any)}
                />
              </View>
            )}
          </View>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.contactName} numberOfLines={1}>{contactName}</Text>
            {isTyping ? <Text style={styles.typingText}>typing...</Text> : null}
          </View>
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {onAudioCall && (
            <TouchableOpacity onPress={onAudioCall} style={[styles.callBtn, { marginRight: 8 }]}>
              <Ionicons name="call" size={24} color="#0084ff" />
            </TouchableOpacity>
          )}
          {onVideoCall && (
            <TouchableOpacity onPress={onVideoCall} style={styles.callBtn}>
              <Ionicons name="videocam" size={26} color="#0084ff" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* MESSAGES (inverted FlatList) */}
      <Animated.View style={{
        flex: 1,
        paddingBottom: Animated.add(
          keyboardHeightAnim,
          Animated.add(pickerHeightAnim, new Animated.Value(70))
        )
      }}>
        <FlatList
          ref={listRef}
          data={reversedMessages}
          inverted
          keyExtractor={(m) => `${m.id}`}
          renderItem={({ item: m, index }: { item: Message, index: number }) => {
            const isDoctor = String(user?.role || '').toUpperCase() === 'DOCTOR';
            const isStaff = String(user?.role || '').toUpperCase() === 'STAFF';
            const isPatient = String(user?.role || '').toUpperCase() === 'PATIENT';

            // Neighbor messages in time:
            // Inverted list: index 0 is latest.
            // data[index + 1] is OLDER (before in time)
            // data[index - 1] is NEWER (after in time)
            const prevM = reversedMessages[index + 1]; // Older
            const nextM = reversedMessages[index - 1]; // Newer

            const getMine = (msg: Message) => {
              // 1. If currently being sent, it's definitely ours (right side)
              if (msg.status === 'sending') return true;

              // 2. Direct ID match (case-insensitive for UUIDs)
              const msgSenderId = String(msg.senderId || '').toLowerCase();
              const currentUserId = String(userId || '').toLowerCase();
              if (msgSenderId && currentUserId && msgSenderId === currentUserId) return true;

              // 3. Team Consistency Logic (matches Desktop implementation):
              // Any message NOT from the patient contact belongs on "my" side
              if (isDoctor || isStaff) {
                // If the contact we are talking to is a Patient, then anything NOT from them is team-outgoing
                if (contactRole === 'PATIENT') {
                  const patientId = String(contactId || '').toLowerCase();
                  return msgSenderId !== patientId;
                }
                
                // If it's a team-to-team chat, stick to sender id/role
                const sRole = (msg.senderRole || '').toUpperCase();
                return sRole === 'DOCTOR' || sRole === 'STAFF';
              }

              // 4. Patient-specific logic
              if (isPatient) {
                const sRole = (msg.senderRole || '').toUpperCase();
                return sRole === 'PATIENT';
              }

              return false;
            };

            const mine = getMine(m);
            const prevMine = prevM ? getMine(prevM) : null;
            const nextMine = nextM ? getMine(nextM) : null;

            // Gap logic: same sender AND within 5 mins
            const getGap = (m1: Message, m2: Message) => {
              if (!m1 || !m2) return 999999;
              return Math.abs(new Date(m1.timestamp || '').getTime() - new Date(m2.timestamp || '').getTime()) / 1000 / 60;
            };

            const isSequence = prevM && prevMine === mine && getGap(m, prevM) < 5;
            const isLastInSequence = !nextM || nextMine !== mine || getGap(m, nextM) > 5;

            // Only show avatar for the LATEST message in a sequence of "others"
            const showAvatar = !mine && isLastInSequence;

            const timeDisplay = formatTime(m.timestamp || '');

            // For patients: hide doctor identity, show staff name even if sent by doctor
            // For staff/doctors: show actual sender information
            let senderName = contactName;
            let senderAvatar = contactAvatar;

            if (!mine && isPatient && m.sentViaStaffId) {
              senderName = m.senderName || contactName;
              senderAvatar = m.senderAvatar || contactAvatar;
            } else if (!mine) {
              // Staff/doctor sees actual sender
              senderName = (m.senderName && m.senderName.trim().length > 1) ? m.senderName : contactName;
              senderAvatar = m.senderAvatar || contactAvatar;
            }

            const bubbleContainerStyle = {
              backgroundColor: mine ? '#0084ff' : '#f8fafc',
              color: mine ? '#ffffff' : '#000000',
              borderWidth: mine ? 0 : 1,
              borderColor: mine ? '#0084ff' : '#e5e7eb',
              overflow: 'hidden' as any,
              paddingHorizontal: 12,
              borderRadius: 18,
              paddingVertical: 8,
              maxWidth: '85%',
            };

            return (
              <MessageItem
                m={m}
                mine={mine}
                senderName={senderName}
                senderAvatar={senderAvatar}
                timeDisplay={timeDisplay}
                resolveMediaUrl={resolveMediaUrl}
                setPreviewImage={setPreviewImage}
                onLongPress={handleLongPress}
                onVideoCall={onVideoCall}
                onAudioCall={onAudioCall}
                isSequence={isSequence}
                isLastInSequence={isLastInSequence}
                showAvatar={showAvatar}
              />
            );
          }}
          extraData={[messagesKey, messages]}
          onScroll={handleListScroll}
          scrollEventThrottle={16}
          onContentSizeChange={handleListContentSizeChange}
          ListFooterComponent={null}
          onEndReachedThreshold={0.5}
          onEndReached={() => {
            if (hasMoreMessages && onLoadMore && !loadingMore) {
              onLoadMore();
            }
          }}
          maintainVisibleContentPosition={{ minIndexForVisible: 1, autoscrollToTopThreshold: 10 }}
          contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 8 }}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={true}
          maxToRenderPerBatch={5}
          windowSize={3}
          initialNumToRender={8}
          updateCellsBatchingPeriod={50}
          legacyImplementation={false}
          getItemLayout={(data, index) => ({
            length: 80, // Approximate item height
            offset: 80 * index,
            index,
          })}
        />
      </Animated.View>

      {/* INPUT BAR */}
      <Animated.View style={[
        styles.inputBar,
        {
          paddingBottom: Platform.OS === 'ios' ? insets.bottom : 8,
          transform: [
            { translateY: Animated.multiply(Animated.add(keyboardHeightAnim, pickerHeightAnim), -1) }
          ]
        }
      ]}>
        {isEditing && (
          <View style={styles.editingBanner}>
            <Text style={styles.editingText}>Editing message...</Text>
            <TouchableOpacity onPress={onCancelEdit}>
              <Ionicons name="close-circle" size={20} color="#666" />
            </TouchableOpacity>
          </View>
        )}
        {isRecording ? (
          <View style={styles.recordingRow}>
            <View style={styles.recordingIndicator}>
              <View style={styles.recordingDot} />
              <Text style={styles.recordingTime}>
                {Math.floor(recordingDuration / 60)}:{(recordingDuration % 60).toString().padStart(2, '0')}
              </Text>
            </View>
            <TouchableOpacity onPress={cancelRecording} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={stopRecording} style={styles.sendRecordBtn}>
              <Ionicons name="send" size={18} color="#fff" style={{ marginRight: 4 }} />
              <Text style={styles.sendRecordText}>Send</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.inputRow}>
            {newMessage.trim() === '' && (
              <>
                <TouchableOpacity onPress={onCamera} style={styles.iconBtn}>
                  <Ionicons name="camera-outline" size={24} color="#0084ff" />
                </TouchableOpacity>
                <TouchableOpacity onPress={onAttach} style={styles.iconBtn}>
                  <Ionicons name="attach-outline" size={24} color="#0084ff" />
                </TouchableOpacity>
              </>
            )}
            <View style={[styles.inputWrapper, { maxHeight: 100 }]}>
              <TextInput
                ref={(r) => { inputRef.current = r; }}
                value={newMessage}
                onChangeText={onChangeMessage}
                placeholder="Type a message..."
                placeholderTextColor="#999"
                style={[styles.textInput, { height: Math.max(36, inputHeight) }]}
                multiline
                onContentSizeChange={handleInputContentSizeChange}
              />
              {newMessage.trim() === '' && (
                <TouchableOpacity onPress={toggleEmojiPicker} style={styles.emojiBtn}>
                  <Ionicons name={showEmojiPicker ? "keypad-outline" : "happy-outline"} size={24} color="#0084ff" />
                </TouchableOpacity>
              )}
            </View>
            {newMessage.trim() ? (
              <TouchableOpacity onPress={isEditing ? onSaveEdit : handleSend} style={styles.sendBtn}>
                <Ionicons name={isEditing ? "checkmark" : "send"} size={isEditing ? 24 : 20} color="white" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={startRecording} style={styles.voiceBtn}>
                <Ionicons name="mic-outline" size={24} color="#0084ff" />
              </TouchableOpacity>
            )}
          </View>
        )}
      </Animated.View>

      {showEmojiPicker && (
        <Animated.View style={[styles.emojiPickerContainer, { height: pickerHeightAnim }]}>
          <EmojiPicker
            onSelect={handleEmojiSelect}
            onClose={() => {
              setShowEmojiPicker(false);
              Animated.timing(pickerHeightAnim, { toValue: 0, duration: 250, useNativeDriver: false }).start();
            }}
          />
        </Animated.View>
      )}

      {/* FULL SCREEN IMAGE PREVIEW MODAL */}
      <Modal
        visible={!!previewImage}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setPreviewImage(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalCloseBtn}
            onPress={() => setPreviewImage(null)}
          >
            <Ionicons name="close" size={30} color="white" />
          </TouchableOpacity>
          {previewImage && (
            <Image
              source={{ uri: previewImage }}
              style={styles.fullImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>

      {/* CONTEXT MENU MODAL */}
      <Modal
        visible={showContextMenu}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowContextMenu(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowContextMenu(false)}
        >
          <View style={styles.contextMenu}>
            {(selectedMessage?.senderId === userId || selectedMessage?.senderId === String(userId)) && (
              <>
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => handleOptionSelect('edit')}
                >
                  <Ionicons name="pencil-outline" size={20} color="#374151" />
                  <Text style={styles.menuText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => handleOptionSelect('deleteEveryone')}
                >
                  <Ionicons name="trash-outline" size={20} color="#ef4444" />
                  <Text style={[styles.menuText, { color: '#ef4444' }]}>Unsend (Delete for everyone)</Text>
                </TouchableOpacity>
              </>
            )}
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => handleOptionSelect('deleteMe')}
            >
              <Ionicons name="trash-outline" size={20} color="#374151" />
              <Text style={styles.menuText}>Remove for me</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.menuItem, { borderBottomWidth: 0 }]}
              onPress={() => setShowContextMenu(false)}
            >
              <Ionicons name="close-outline" size={20} color="#374151" />
              <Text style={styles.menuText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* CONVERSATION DETAILS OVERLAY */}
      <ConversationDetails
        isVisible={showDetails}
        onClose={() => setShowDetails(false)}
        contactName={contactName}
        contactAvatar={contactAvatar}
        messages={messages}
        resolveMediaUrl={resolveMediaUrl}
        setPreviewImage={setPreviewImage}
      />

      {isUploading && (
        <View style={styles.uploadingOverlay}>
          <ActivityIndicator size="large" color="#0084ff" />
          <Text style={styles.uploadingText}>Sending voice message...</Text>
        </View>
      )}
    </RootView>
  );
}

/* ---------- STYLES ---------- */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    marginBottom: 0,
    paddingBottom: 0,
    height: Platform.OS === 'web' ? '100%' : undefined,
    overflow: Platform.OS === 'web' ? 'hidden' : undefined,
    position: 'relative'
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 56,
    borderBottomWidth: 0.5,
    borderBottomColor: '#e5e5e5',
    backgroundColor: '#fff',
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  avatarWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#D1D5DB',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    marginHorizontal: 12,
  },
  avatarImage: { width: 40, height: 40, borderRadius: 20 },
  avatarText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  contactName: { fontWeight: '600', fontSize: 16 },
  typingText: { color: '#00bcd4', fontSize: 12, marginTop: 2 },
  callBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },

  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyTitle: { fontWeight: '700', fontSize: 17, color: '#2563eb', marginTop: 8 },

  bubble: {
    maxWidth: '75%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    marginHorizontal: 2,
  },

  inputBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#fff',
    borderTopWidth: 0.5,
    borderTopColor: '#e5e5e5',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: -2 },
    shadowRadius: 4,
    zIndex: 10,
  },
  emojiPickerContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    overflow: 'hidden',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
    paddingTop: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 4,
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f2f5',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginHorizontal: 4,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: '#000',
    minHeight: 36,
    maxHeight: 100,
  },
  emojiBtn: { marginLeft: 8 },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#0084ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },
  voiceBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
    padding: 8,
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
  fileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.05)',
    padding: 10,
    borderRadius: 8,
    marginBottom: 4,
    maxWidth: 220,
  },
  fileName: {
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
  },
  // Recording
  recordingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  recordingIndicator: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  recordingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#ff3b30',
    marginRight: 8,
  },
  recordingTime: {
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
  },
  cancelBtn: {
    paddingHorizontal: 12,
  },
  cancelText: {
    color: '#ff3b30',
    fontSize: 16,
  },
  sendRecordBtn: {
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#0084ff',
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 12,
  },
  sendRecordText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  contextMenu: {
    backgroundColor: 'white',
    borderRadius: 12,
    width: '80%',
    padding: 8,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 10,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#f3f4f6',
  },
  menuText: {
    fontSize: 16,
    marginLeft: 12,
    color: '#374151',
  },
  editingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderTopWidth: 0.5,
    borderTopColor: '#e5e7eb',
  },
  editingText: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  uploadingText: {
    marginTop: 10,
    color: '#0084ff',
    fontWeight: '600',
  },
});
