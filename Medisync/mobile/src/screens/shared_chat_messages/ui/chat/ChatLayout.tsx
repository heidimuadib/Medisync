import React, { useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  ActivityIndicator, 
  Platform, 
  StyleSheet, 
  ScrollView, 
  KeyboardAvoidingView, 
  SafeAreaView 
} from 'react-native';
import type { Message } from '../../types/chat.types';
import MessageInput from './input/MessageInput';
import MessageAvatar from './MessageAvatar';
import MessagesList from './MessagesList';

interface Props {
  contactName: string;
  contactEmail?: string;
  contactAvatar?: string;
  initials?: string;
  userId?: string | number;
  messages: Message[];
  newMessage: string;
  loading?: boolean;
  loadingMore?: boolean;
  hasMoreMessages?: boolean;
  onLoadMore?: () => void;
  isTyping?: boolean;
  messagesEndRef?: any;
  onBack?: () => void;
  onChangeMessage: (v: string) => void;
  onSend: () => void;
  onAttach?: () => void;
  onEmoji?: () => void;
  onVoice?: () => void;
  onCamera?: () => void;
  formatTime: (iso: string) => string;
  formatDate?: (iso: string) => string;
}

export default function ChatLayout(props: Props) {
  const { 
    contactName, 
    contactEmail, 
    contactAvatar,
    initials, 
    userId, 
    messages, 
    newMessage, 
    loading, 
    loadingMore,
    hasMoreMessages,
    onLoadMore,
    isTyping, 
    messagesEndRef, 
    onBack, 
    onChangeMessage, 
    onSend, 
    onAttach, 
    onEmoji, 
    onVoice, 
    onCamera, 
    formatTime 
  } = props;

  const scrollViewRef = useRef<ScrollView>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messages.length > 0 && scrollViewRef.current && !loading) {
      // Small delay only for new messages to ensure smooth animation
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 50);
    }
  }, [messages.length]); // Only trigger when message count changes

  // Instantly scroll to bottom when chat loads
  useEffect(() => {
    if (!loading && messages.length > 0) {
      // Immediate scroll with no delay or animation
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: false });
      }, 0);
    }
  }, [loading, messages.length]);

  // Common content for both iOS and Android
  const renderMessagesAndInput = () => (
    <>
      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#60a5fa" />
          <Text style={{ color: '#9ca3af', marginTop: 8 }}>Loading chat…</Text>
        </View>
      ) : (
        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesScrollView}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
          scrollEnabled={true}
          removeClippedSubviews={false}
          keyboardShouldPersistTaps="handled"
        >
          {!loading && messages.length === 0 && (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 400 }}>
              <Text style={{ fontSize: 32, color: '#60a5fa', marginBottom: 10 }}>💬</Text>
              <Text style={{ color: '#2563eb', fontWeight: '700', fontSize: 17, marginBottom: 2 }}>No messages yet</Text>
              <Text style={{ color: '#64748b', fontSize: 13 }}>Start the conversation!</Text>
            </View>
          )}
          {messages.length > 0 && messages.map((m) => {
            const mine = String(m.senderId) === String(userId);
            return (
              <View key={m.id} style={{ marginVertical: 6, alignItems: mine ? 'flex-end' : 'flex-start' }}>
                <View style={{
                  maxWidth: '80%',
                  backgroundColor: mine ? '#1f2937' : '#0f172a',
                  borderWidth: 1,
                  borderColor: '#111827',
                  padding: 10,
                  borderRadius: 12
                }}>
                  <Text style={{ color: 'white' }}>{m.content}</Text>
                  <Text style={{ color: '#9ca3af', fontSize: 11, marginTop: 4, textAlign: 'right' }}>
                    {formatTime(m.timestamp)}
                  </Text>
                </View>
              </View>
            );
          })}
          <View ref={messagesEndRef} style={{ height: 20 }} />
          {isTyping ? <Text style={{ color: '#9ca3af', fontSize: 12, marginTop: 6 }}>Typing…</Text> : null}
        </ScrollView>
      )}
      <MessageInput
        value={newMessage}
        onChange={onChangeMessage}
        onSend={onSend}
        onAttach={onAttach || (() => {})}
        onEmoji={onEmoji || (() => {})}
        onVoice={onVoice || (() => {})}
        onCamera={onCamera || (() => {})}
      />
    </>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header - Always fixed at top */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backBtnText}>&larr;</Text>
        </TouchableOpacity>
        <View style={styles.avatarWrap}>
          <Text style={styles.avatarText}>
            {initials || (contactName?.[0] || '').toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.contactName}>{contactName}</Text>
          {contactEmail ? (
            <Text style={styles.contactEmail}>{contactEmail}</Text>
          ) : null}
        </View>
      </View>

      {/* Chat Content - ScrollView + Input */}
      {Platform.OS === 'ios' ? (
        <KeyboardAvoidingView
          style={styles.chatContent}
          behavior="padding"
          keyboardVerticalOffset={0}
        >
          {renderMessagesAndInput()}
        </KeyboardAvoidingView>
      ) : (
        <View style={styles.chatContent}>
          {renderMessagesAndInput()}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e7ef',
    backgroundColor: '#ffffff',
    height: 60,
  },
  chatContent: {
    flex: 1,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  backBtnText: {
    color: '#3b82f6',
    fontSize: 24,
    fontWeight: '700',
  },
  avatarWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    shadowColor: '#3b82f6',
    shadowOpacity: 0.18,
    shadowRadius: 8,
  },
  avatarText: {
    color: 'white',
    fontWeight: '800',
    fontSize: 16,
    letterSpacing: 1.2,
  },
  contactName: {
    color: '#0f172a',
    fontWeight: '700',
    fontSize: 16,
    marginBottom: 2,
  },
  contactEmail: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 0,
  },
  messagesScrollView: {
    flex: 1,
    flexGrow: 1,
  },
  messagesContent: {
    paddingTop: 12,
    paddingBottom: 8,
    paddingHorizontal: 16,
    flexGrow: 1,
  },
});
