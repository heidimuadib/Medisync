import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, FlatList, StyleSheet, ActivityIndicator, Dimensions } from 'react-native';
import { useEmojiHub, Emoji } from '../../hooks/useEmojiHub';

interface Props {
    onSelect: (emoji: string) => void;
    onClose: () => void;
}

const CATEGORIES = [
    { id: 'smileys-and-people', label: '😀' },
    { id: 'animals-and-nature', label: '🐶' },
    { id: 'food-and-drink', label: '🍔' },
    { id: 'activities', label: '⚽' },
    { id: 'travel-and-places', label: '🚀' },
    { id: 'objects', label: '💡' },
    { id: 'symbols', label: '❤️' },
    { id: 'flags', label: '🚩' },
];

export default function EmojiPicker({ onSelect, onClose }: Props) {
    const { emojis, loading, fetchEmojis, decodeEmoji } = useEmojiHub();
    const [activeCategory, setActiveCategory] = useState('smileys-and-people');
    const [visibleCount, setVisibleCount] = useState(40);

    useEffect(() => {
        setVisibleCount((prev) => Math.min(emojis.length || 40, 40));
    }, [emojis]);

    const handleCategoryPress = (categoryId: string) => {
        setActiveCategory(categoryId);
        fetchEmojis(categoryId);
    };

    const renderEmoji = ({ item }: { item: Emoji }) => {
        const emojiStr = (item as any).char || decodeEmoji(item.htmlCode);
        return (
            <TouchableOpacity
                style={styles.emojiItem}
                onPress={() => onSelect(emojiStr)}
            >
                <Text style={styles.emojiText}>{emojiStr}</Text>
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <FlatList
                    data={CATEGORIES}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            style={[
                                styles.categoryItem,
                                activeCategory === item.id && styles.activeCategoryItem,
                            ]}
                            onPress={() => handleCategoryPress(item.id)}
                        >
                            <Text style={styles.categoryLabel}>{item.label}</Text>
                        </TouchableOpacity>
                    )}
                />
                <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                    <Text style={styles.closeText}>Close</Text>
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color="#0084ff" />
                </View>
            ) : (
                <FlatList
                    data={emojis.slice(0, visibleCount)}
                    numColumns={8}
                    keyExtractor={(item, index) => `${item.name}-${index}`}
                    renderItem={renderEmoji}
                    contentContainerStyle={styles.emojiList}
                    initialNumToRender={24}
                    windowSize={4}
                    maxToRenderPerBatch={24}
                    onEndReachedThreshold={0.3}
                    onEndReached={() => {
                        if (visibleCount < emojis.length) {
                            setVisibleCount((count) => Math.min(count + 40, emojis.length));
                        }
                    }}
                    getItemLayout={(_, index) => {
                        const size = Dimensions.get('window').width / 8 - 4;
                        return { length: size, offset: Math.floor(index / 8) * size, index };
                    }}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        height: 300,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#e5e5e5',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    categoryItem: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        marginHorizontal: 4,
    },
    activeCategoryItem: {
        backgroundColor: '#f0f7ff',
        borderWidth: 1,
        borderColor: '#0084ff',
    },
    categoryLabel: {
        fontSize: 20,
    },
    emojiList: {
        padding: 8,
    },
    emojiItem: {
        width: Dimensions.get('window').width / 8 - 4,
        height: Dimensions.get('window').width / 8 - 4,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emojiText: {
        fontSize: 24,
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeBtn: {
        paddingHorizontal: 12,
    },
    closeText: {
        color: '#0084ff',
        fontWeight: '600',
    },
});
