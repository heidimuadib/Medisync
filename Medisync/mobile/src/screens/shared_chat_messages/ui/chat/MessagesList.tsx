import React from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';

interface Props {
  messages: any[];
  userId: string | number;
  renderBubble: (msg: any, mine: boolean) => React.ReactNode;
}

export default function MessagesList({ messages, userId, renderBubble }: Props) {
  return (
    <ScrollView style={styles.list} contentContainerStyle={{ paddingBottom: 16 }}>
      {messages.map((m, idx) => {
        const mine = String(m.senderId) === String(userId);
        return (
          <View key={m.id || idx} style={[styles.row, mine ? styles.rowMine : styles.rowOther]}>
            {renderBubble(m, mine)}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    paddingHorizontal: 8,
    paddingTop: 8,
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
});
