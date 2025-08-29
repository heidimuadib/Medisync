import React, { useRef } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import MessageBubble from './MessageBubble';
import type { ChatMessage, FormatTimestamp } from './types';

type Props = {
  messages: ChatMessage[];
  currentUserId: string | undefined;
  formatTimestamp: FormatTimestamp;
};

export default function MessageList({ messages, currentUserId, formatTimestamp }: Props) {
  const flatListRef = useRef<FlatList<ChatMessage>>(null);

  const createKey = (m: ChatMessage, index: number) => {
    return m.id && m.id !== '' ? m.id : `${m.timestamp.getTime()}_${index}`;
  };

  return (
    <FlatList
      ref={flatListRef}
      data={messages}
      renderItem={({ item }) => (
        <MessageBubble
          message={item}
          isOwnMessage={item.senderId === currentUserId}
          formatTimestamp={formatTimestamp}
        />
      )}
      keyExtractor={createKey}
      style={styles.list}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      removeClippedSubviews
      maxToRenderPerBatch={10}
      windowSize={10}
      initialNumToRender={20}
      onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
      onLayout={() => setTimeout(() => flatListRef.current?.scrollToEnd({ animated: false }), 100)}
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  content: { paddingHorizontal: 16, paddingVertical: 12 },
});
