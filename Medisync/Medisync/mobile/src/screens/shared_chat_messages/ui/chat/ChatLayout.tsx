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
  // Optional pagination (non-breaking)
  loadingMore?: boolean;
  hasMoreMessages?: boolean;
  onLoadMore?: () => void;
  hasLoadedOnce?: boolean;
  messagesEndRef?: any;
  selectedStaffId?: string; // For doctor: ID of selected staff member
}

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
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const pickerHeightAnim = useRef(new Animated.Value(0)).current;

  // State for token
  const [token, setToken] = useState<string | undefined>(undefined);
  useEffect(() => {
    import('../../../../utils/secureStorage').then(({ secureStorage }) => {
      secureStorage.getItem('access_token').then(t => setToken(t || undefined));
    });
  }, []);

  // Use token for voice uploads
  const { isRecording, recordingDuration, startRecording, stopRecording, cancelRecording } = useVoiceRecorder(
    token,
    (audioUrl) => {
      if (onSendAudio) {
        onSendAudio(audioUrl, recordingDuration);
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
          data={[...messages].reverse()}
          inverted
          keyExtractor={(m) => `${m.id}`}
          ListEmptyComponent={null}
          ListHeaderComponent={null}
          renderItem={({ item: m }) => {
            const isDoctor = user?.role === 'DOCTOR';
            const isStaff = user?.role === 'STAFF';
            const isPatient = user?.role === 'PATIENT';

            // Determine if message is "mine" (right side) using simple rules:
            // - Right if I sent it
            // - Doctor view: right if selected staff sent it (acting on my behalf)
            // - Staff view: right if doctor sent to patient via me (viaStaff = me AND receiver is NOT me)
            const mine = (
              String(m.senderId) === String(userId)
              || (isDoctor && selectedStaffId && String(m.senderId) === String(selectedStaffId))
              || (isStaff && !!m.sentViaStaffId && String(m.sentViaStaffId) === String(userId) && String(m.receiverId) !== String(userId))
            );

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

            return (
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginVertical: 4 }}>
                {!mine && (
                  <View style={{ marginLeft: 0, marginRight: -2, marginBottom: 4 }}>
                    <MessageAvatar name={senderName} src={senderAvatar} size={32} />
                  </View>
                )}
                <View style={{ flex: 1, alignItems: mine ? 'flex-end' : 'flex-start' }}>
                  <View style={[styles.bubble, { backgroundColor: mine ? '#0084ff' : '#f0f0f0', borderBottomRightRadius: mine ? 4 : 18, borderBottomLeftRadius: mine ? 18 : 4 }]}>
                    {m.imageUrl ? (
                      <TouchableOpacity onPress={() => setPreviewImage(resolveMediaUrl(m.imageUrl) || null)}>
                        <Image
                          source={{ uri: resolveMediaUrl(m.imageUrl) || '' }}
                          style={{ width: 200, height: 200, borderRadius: 12, marginBottom: m.content ? 8 : 0, backgroundColor: '#e5e7eb' }}
                          resizeMode="cover"
                        />
                      </TouchableOpacity>
                    ) : null}
                    {m.audioUrl ? (
                      <VoiceMessage
                        uri={resolveMediaUrl(m.audioUrl) || ''}
                        duration={m.duration}
                        mine={mine}
                      />
                    ) : null}
                    {m.fileUrl ? (
                      <TouchableOpacity
                        style={styles.fileContainer}
                        onPress={() => {
                          const url = resolveMediaUrl(m.fileUrl);
                          if (url) Linking.openURL(url);
                        }}
                      >
                        <Ionicons name="document-text" size={24} color={mine ? 'white' : '#0084ff'} />
                        <Text style={[styles.fileName, { color: mine ? 'white' : '#1f2937' }]} numberOfLines={1}>
                          {m.fileName || 'Attached document'}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                    {m.content ? <Text style={{ color: mine ? 'white' : '#374151', fontSize: 15, lineHeight: 20 }}>{m.content}</Text> : null}
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 4 }}>
                      {timeDisplay ? (
                        <Text style={{
                          color: mine ? 'rgba(255,255,255,0.85)' : '#64748b',
                          fontSize: 11,
                          fontWeight: '500',
                          marginRight: 4
                        }}>{timeDisplay}</Text>
                      ) : null}
                      {/* Show read status for sent messages */}
                      {mine && m.status && (
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          {m.status === 'sending' && (
                            <Ionicons name="time-outline" size={12} color="rgba(255,255,255,0.6)" />
                          )}
                          {m.status === 'sent' && (
                            <Ionicons name="checkmark-outline" size={12} color="rgba(255,255,255,0.6)" />
                          )}
                          {m.status === 'delivered' && (
                            <Ionicons name="checkmark-done-outline" size={12} color="rgba(255,255,255,0.6)" />
                          )}
                          {m.status === 'read' && (
                            <Ionicons name="checkmark-done" size={12} color="rgba(255,255,255,0.9)" />
                          )}
                        </View>
                      )}
                      {/* Show "Read" indicator for received messages that have been read */}
                      {!mine && m.isRead && (
                        <Text style={{
                          color: '#64748b',
                          fontSize: 10,
                          fontWeight: '500',
                          fontStyle: 'italic'
                        }}>Read</Text>
                      )}
                    </View>
                  </View>
                </View>
              </View>
            );
          }}
          extraData={messagesKey}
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
          maintainVisibleContentPosition={{ minIndexForVisible: 1 }}
          contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 8 }}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={Platform.OS === 'android'}
          maxToRenderPerBatch={10}
          windowSize={5}
          initialNumToRender={15}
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
              <Ionicons name="send" size={20} color="#fff" />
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
              <TouchableOpacity onPress={handleSend} style={styles.sendBtn}>
                <Ionicons name="send" size={20} color="white" />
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
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#0084ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
});
