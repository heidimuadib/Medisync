import React, { useCallback, useMemo } from 'react';
import { FlatList, View, StyleSheet, ActivityIndicator, Text } from 'react-native';

interface Props {
  messages: any[];
  userId: string | number;
  renderBubble: (msg: any, mine: boolean) => React.ReactNode;
  loading?: boolean;
  loadingMore?: boolean;
  hasMoreMessages?: boolean;
  onLoadMore?: () => void;
}

const MESSAGE_HEIGHT = 80; // Approximate height for virtualization

export default function MessagesList({ 
  messages, 
  userId, 
  renderBubble, 
  loading = false,
  loadingMore = false,
  hasMoreMessages = false,
  onLoadMore
}: Props) {
  
  // Memoize message data for FlatList
  const messageData = useMemo(() => 
    messages.map((message, index) => ({ ...message, index })), 
    [messages]
  );

  // Optimized getItemLayout for better performance
  const getItemLayout = useCallback((data: any, index: number) => ({
    length: MESSAGE_HEIGHT,
    offset: MESSAGE_HEIGHT * index,
    index,
  }), []);

  // Load more messages when reaching the top
  const handleEndReached = useCallback(() => {
    if (hasMoreMessages && !loadingMore && onLoadMore) {
      onLoadMore();
    }
  }, [hasMoreMessages, loadingMore, onLoadMore]);

  // Render loading indicator for pagination
  const renderFooter = useCallback(() => {
    if (!loadingMore) return null;
    
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color="#666" />
        <Text style={styles.loadingText}>Loading older messages...</Text>
      </View>
    );
  }, [loadingMore]);

  // Render empty state
  const renderEmpty = useCallback(() => {
    if (loading) {
      return (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color="#666" />
          <Text style={styles.emptyText}>Loading messages...</Text>
        </View>
      );
    }
    
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No messages yet</Text>
        <Text style={styles.emptySubtext}>Start the conversation!</Text>
      </View>
    );
  }, [loading]);

  // Render individual message
  const renderMessage = useCallback(({ item: m }: { item: any }) => {
    const mine = String(m.senderId) === String(userId);
    return (
      <View style={[styles.row, mine ? styles.rowMine : styles.rowOther]}>
        {renderBubble(m, mine)}
      </View>
    );
  }, [userId, renderBubble]);

  if (loading && messages.length === 0) {
    return (
      <View style={styles.container}>
        {renderEmpty()}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={messageData}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id || item.index}
        // Performance optimizations
        getItemLayout={getItemLayout}
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        windowSize={10}
        initialNumToRender={20}
        updateCellsBatchingPeriod={50}
        // Pagination
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmpty}
        // Chat-specific props
        inverted={true} // Newest messages at bottom
        style={styles.list}
        contentContainerStyle={styles.contentContainer}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  list: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 16,
  },
  row: {
    marginVertical: 4,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  rowMine: {
    justifyContent: 'flex-end',
  },
  rowOther: {
    justifyContent: 'flex-start',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  loadingText: {
    color: '#666',
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 18,
    color: '#666',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
  },
});
