import React from 'react';
import { View, StyleSheet } from 'react-native';

interface Props {
  messages: any[];
  mine?: boolean;
  renderBubble: (msg: any, mine: boolean) => React.ReactNode;
}

export default function MessageGroup({ messages, mine, renderBubble }: Props) {
  return (
    <View style={[styles.group, mine ? styles.groupMine : styles.groupOther]}>
      {messages.map((msg, idx) => renderBubble(msg, mine))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    marginVertical: 4,
    gap: 2,
  },
  groupMine: {
    alignItems: 'flex-end',
  },
  groupOther: {
    alignItems: 'flex-start',
  },
});
