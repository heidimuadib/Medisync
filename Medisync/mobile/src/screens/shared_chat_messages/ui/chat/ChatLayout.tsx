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
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { Message } from '../../types/chat.types';

interface Props {
  contactName: string;
  contactAvatar?: string;
  initials?: string;
  userId?: string | number;
  messages: Message[];
  newMessage: string;
  loading?: boolean;
  isTyping?: boolean;
  onBack?: () => void;
  onCall?: () => void;
  onChangeMessage: (v: string) => void;
  onSend: () => void;
  onAttach?: () => void;
  onEmoji?: () => void;
  onVoice?: () => void;
  onCamera?: () => void;
  formatTime: (iso: string) => string;
  // Optional pagination (non-breaking)
  loadingMore?: boolean;
  hasMoreMessages?: boolean;
  onLoadMore?: () => void;
  hasLoadedOnce?: boolean;
}

export default function ChatLayout({
  contactName,
  contactAvatar,
  initials,
  userId,
  messages,
  newMessage,
  loading,
  isTyping,
  onBack,
  onCall,
  onChangeMessage,
  onSend,
  onAttach,
  onEmoji,
  onVoice,
  onCamera,
  formatTime,
  loadingMore,
  hasMoreMessages,
  onLoadMore,
  hasLoadedOnce,
}: Props) {
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<Message>>(null);
  const inputRef = useRef<TextInput | null>(null);

  const [inputHeight, setInputHeight] = useState(50);
  const keyboardHeightAnim = useRef(new Animated.Value(0)).current;
  const [isAtBottom, setIsAtBottom] = useState(true);

  // Reliable scroll to bottom: double scroll, with delay to handle layout timing
  const reliableScrollToBottom = (animated = true) => {
    requestAnimationFrame(() => {
      listRef.current?.scrollToOffset({ offset: 0, animated });
      setTimeout(() => {
        listRef.current?.scrollToOffset({ offset: 0, animated: false });
      }, 80);
    });
  };

  // Track bottom position (for inverted list, offset ~0 means bottom)
  const handleListScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    setIsAtBottom(y < 80); // less strict buffer for isAtBottom
  };

  // Keyboard animate spacer and scroll if already bottom
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, e => {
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

  // New messages → only if at bottom
  useEffect(() => { if (messages.length > 0 && isAtBottom) reliableScrollToBottom(); }, [messages, isAtBottom]);

  // After initial load completes, ensure we jump to the latest message
  useEffect(() => {
    if (hasLoadedOnce) reliableScrollToBottom(false);
  }, [hasLoadedOnce]);

  // Handle content size change to reinforce auto-scroll reliability for FlatList
  const handleListContentSizeChange = (w: number, h: number) => {
    if (messages.length > 0 && isAtBottom) reliableScrollToBottom(false);
  };

  // Handle TextInput content size (event-based signature)
  const handleInputContentSizeChange = (e: any) => {
    const h = Math.min(100, Math.max(40, e?.nativeEvent?.contentSize?.height ?? 40));
    setInputHeight(h);
    if (isAtBottom) reliableScrollToBottom(false);
  };

  const handleSend = () => { if (newMessage.trim()) onSend(); };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#0084ff" />
        </TouchableOpacity>
        <View style={styles.avatarWrap}>
          {contactAvatar ? (
            <Image source={{ uri: contactAvatar }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarText}>{initials || contactName[0]}</Text>
          )}
        </View>
        <View style={{ flex: 1, marginLeft: 8 }}>
          <Text style={styles.contactName} numberOfLines={1}>{contactName}</Text>
          {isTyping ? <Text style={styles.typingText}>typing...</Text> : null}
        </View>
        {onCall ? (
          <TouchableOpacity onPress={onCall} style={styles.callBtn}>
            <Ionicons name="call-outline" size={24} color="#0084ff" />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* MESSAGES (inverted FlatList) */}
      <Animated.View style={{ flex: 1, paddingBottom: Animated.add(keyboardHeightAnim, new Animated.Value(70)) }}>
        {!hasLoadedOnce && loading && messages.length === 0 ? (
          <View style={styles.loading}><ActivityIndicator size="large" color="#3b82f6" /></View>
        ) : (
          <FlatList
            ref={listRef}
            data={[...messages].reverse()} // messages are already deduped/sorted in the hook
            inverted
            keyExtractor={(m) => `${m.id}`}
            ListEmptyComponent={null}
            ListHeaderComponent={null}
            renderItem={({ item: m, index }) => {
              const mine = String(m.senderId) === String(userId);
              return (
                <View style={{ alignItems: mine ? 'flex-end' : 'flex-start', marginVertical: 4 }}>
                  <View style={[styles.bubble, { backgroundColor: mine ? '#0084ff' : '#f0f0f0', borderBottomRightRadius: mine ? 4 : 18, borderBottomLeftRadius: mine ? 18 : 4 }]}>
                    <Text style={{ color: mine ? 'white' : '#000', fontSize: 15 }}>{m.content}</Text>
                    <Text style={{ color: mine ? 'rgba(255,255,255,0.7)' : '#999', fontSize: 11, marginTop: 4 }}>{formatTime(m.timestamp)}</Text>
                  </View>
                </View>
              );
            }}
            onScroll={handleListScroll}
            scrollEventThrottle={16}
            onContentSizeChange={handleListContentSizeChange}
            ListFooterComponent={loadingMore ? (
              <View style={{ paddingVertical: 10 }}><ActivityIndicator color="#3b82f6" /></View>
            ) : null}
            onEndReachedThreshold={0.1}
            onEndReached={() => {
              if (hasMoreMessages && onLoadMore && !loadingMore) onLoadMore();
            }}
            maintainVisibleContentPosition={{ minIndexForVisible: 1 }}
            contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 8 }}
            showsVerticalScrollIndicator={false}
          />
        )}
      </Animated.View>

      {/* INPUT BAR */}
      <Animated.View style={[styles.inputBar, { paddingBottom: Platform.OS === 'ios' ? insets.bottom : 8, transform: [{ translateY: Animated.multiply(keyboardHeightAnim, -1) }] }]}>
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
              <TouchableOpacity onPress={onEmoji} style={styles.emojiBtn}>
                <Ionicons name="happy-outline" size={24} color="#0084ff" />
              </TouchableOpacity>
            )}
          </View>
          {newMessage.trim() ? (
            <TouchableOpacity onPress={handleSend} style={styles.sendBtn}>
              <Ionicons name="send" size={20} color="white" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={onVoice} style={styles.voiceBtn}>
              <Ionicons name="mic-outline" size={24} color="#0084ff" />
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

/* ---------- STYLES ---------- */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },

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
    backgroundColor: '#0084ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 12,
  },
  avatarImage: { width: 40, height: 40, borderRadius: 20 },
  avatarText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  contactName: { fontWeight: '600', fontSize: 16 },
  typingText: { color: '#00bcd4', fontSize: 12, marginTop: 2 },
  callBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },

  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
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
});
