import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useWebNav } from '../WebNavContext';
import FloatingChatWindow from './FloatingChatWindow';

export default function FloatingChatOverlay() {
    const { floatingChats } = useWebNav();

    if (floatingChats.length === 0) return null;

    return (
        <View style={styles.overlay} pointerEvents="box-none">
            <View style={styles.chatContainer} pointerEvents="box-none">
                {floatingChats.map((chat, index) => (
                    <FloatingChatWindow
                        key={chat.id}
                        chat={chat}
                        index={index}
                    />
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        position: 'fixed' as any,
        bottom: 0,
        right: 0,
        zIndex: 9999,
        pointerEvents: 'none' as any,
    },
    chatContainer: {
        position: 'absolute' as any,
        bottom: 0,
        right: 20,
        flexDirection: 'row-reverse',
        alignItems: 'flex-end',
        gap: 12,
        pointerEvents: 'auto' as any,
    },
});
