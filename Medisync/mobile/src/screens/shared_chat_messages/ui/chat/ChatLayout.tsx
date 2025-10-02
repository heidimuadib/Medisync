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

interface Props {
  contactName: string;
  contactEmail?: string;
  initials?: string;
  userId?: string | number;
  messages: Message[];
  newMessage: string;
  loading?: boolean;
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
    initials, 
    userId, 
    messages, 
    newMessage, 
    loading, 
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

  return (
    <SafeAreaView style={styles.container}>
      {/* Fixed Header */}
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

      {/* Messages + Input shift with keyboard */}
      <KeyboardAvoidingView
        style={styles.chatContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0} // adjust for header height
      >
        {/* Messages */}
        <View style={styles.body}>
          {loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color="#3b82f6" />
              <Text style={styles.loadingText}>Loading chat…</Text>
            </View>
          ) : (
            <ScrollView
              ref={scrollViewRef}
              style={styles.messagesScrollView}
              contentContainerStyle={styles.messagesContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {messages.map((m) => {
                const mine = String(m.senderId) === String(userId);
                return (
                  <View 
                    key={m.id} 
                    style={[
                      styles.messageRow, 
                      mine ? styles.messageRowMine : styles.messageRowOther
                    ]}
                  >
                    {!mine && <MessageAvatar name={contactName} size={32} />}
                    <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}>
                      <Text style={styles.bubbleText}>{m.content}</Text>
                      <Text style={styles.bubbleTime}>{formatTime(m.timestamp)}</Text>
                    </View>
                  </View>
                );
              })}
              <View ref={messagesEndRef} />
              {isTyping ? <Text style={styles.typingText}>Typing…</Text> : null}
            </ScrollView>
          )}
        </View>

        {/* Input */}
        <MessageInput
          value={newMessage}
          onChange={onChangeMessage}
          onSend={onSend}
          onAttach={onAttach || (() => {})}
          onEmoji={onEmoji || (() => {})}
          onVoice={onVoice || (() => {})}
          onCamera={onCamera || (() => {})}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    shadowColor: '#3b82f6',
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e7ef',
    gap: 12,
    backgroundColor: 'rgba(255,255,255,0.95)',
    zIndex: 1000,
  },
  backBtn: {
    paddingRight: 12,
    paddingVertical: 4,
  },
  backBtnText: {
    color: '#3b82f6',
    fontSize: 22,
    fontWeight: '700',
  },
  avatarWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    shadowColor: '#3b82f6',
    shadowOpacity: 0.18,
    shadowRadius: 8,
  },
  avatarText: {
    color: 'white',
    fontWeight: '800',
    fontSize: 18,
    letterSpacing: 1.2,
  },
  contactName: {
    color: '#0f172a',
    fontWeight: '700',
    fontSize: 16,
  },
  contactEmail: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 2,
  },
  body: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: '#64748b',
    marginTop: 8,
  },
  messageRow: {
    marginVertical: 6,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  messageRowMine: {
    justifyContent: 'flex-end',
  },
  messageRowOther: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e0e7ef',
    marginHorizontal: 4,
    marginBottom: 2,
    shadowColor: '#3b82f6',
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  bubbleMine: {
    backgroundColor: '#3b82f6',
    borderTopRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderTopLeftRadius: 4,
  },
  bubbleText: {
    color: '#0f172a',
    fontSize: 15,
    fontWeight: '500',
  },
  bubbleTime: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 4,
    textAlign: 'right',
  },
  typingText: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 6,
    marginLeft: 8,
  },
  messagesScrollView: {
    flex: 1,
  },
  messagesContent: {
    paddingBottom: 16,
    flexGrow: 1,
  },
  chatContainer: {
    flex: 1,
  },
});
