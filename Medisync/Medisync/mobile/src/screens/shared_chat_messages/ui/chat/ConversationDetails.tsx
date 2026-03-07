import React, { useState, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Image,
    Dimensions,
    Platform,
    Linking,
    Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Message } from '../../types/chat.types';

const { width } = Dimensions.get('window');
const COLUMN_WIDTH = (width - 48) / 3;

interface Props {
    isVisible: boolean;
    onClose: () => void;
    contactName: string;
    contactAvatar?: string;
    messages: Message[];
    resolveMediaUrl: (url?: string) => string | undefined;
    setPreviewImage: (url: string | null) => void;
}

type Tab = 'media' | 'files' | 'links';

const LINK_REGEX = /(https?:\/\/[^\s]+)/g;

export default function ConversationDetails({
    isVisible,
    onClose,
    contactName,
    contactAvatar,
    messages,
    resolveMediaUrl,
    setPreviewImage,
}: Props) {
    const [activeTab, setActiveTab] = useState<Tab>('media');

    const media = useMemo(() => {
        return messages.filter(m => m.imageUrl || m.videoUrl).reverse();
    }, [messages]);

    const files = useMemo(() => {
        return messages.filter(m => m.fileUrl && !m.videoUrl).reverse();
    }, [messages]);

    const links = useMemo(() => {
        const allLinks: { url: string; timestamp: string }[] = [];
        messages.forEach(m => {
            if (m.content) {
                const matches = m.content.match(LINK_REGEX);
                if (matches) {
                    matches.forEach(url => {
                        allLinks.push({ url, timestamp: m.timestamp });
                    });
                }
            }
        });
        return allLinks.reverse();
    }, [messages]);

    if (!isVisible) return null;

    return (
        <View style={styles.fullscreen}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={onClose} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#0084ff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Conversation Details</Text>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Profile Info */}
                <View style={styles.profileSection}>
                    <View style={styles.avatarWrap}>
                        {contactAvatar ? (
                            <Image source={{ uri: contactAvatar }} style={styles.avatarImage} />
                        ) : (
                            <View style={styles.avatarPlaceholder}>
                                <Ionicons name="person" size={48} color="#9ca3af" />
                            </View>
                        )}
                    </View>
                    <Text style={styles.profileName}>{contactName}</Text>
                </View>

                {/* Tab Switcher */}
                <View style={styles.tabContainer}>
                    <TouchableOpacity
                        onPress={() => setActiveTab('media')}
                        style={[styles.tab, activeTab === 'media' && styles.activeTab]}
                    >
                        <Text style={[styles.tabText, activeTab === 'media' && styles.activeTabText]}>Media</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => setActiveTab('files')}
                        style={[styles.tab, activeTab === 'files' && styles.activeTab]}
                    >
                        <Text style={[styles.tabText, activeTab === 'files' && styles.activeTabText]}>Files</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => setActiveTab('links')}
                        style={[styles.tab, activeTab === 'links' && styles.activeTab]}
                    >
                        <Text style={[styles.tabText, activeTab === 'links' && styles.activeTabText]}>Links</Text>
                    </TouchableOpacity>
                </View>

                {/* Content Section */}
                <View style={styles.sectionContent}>
                    {activeTab === 'media' && (
                        <View style={styles.mediaGrid}>
                            {media.length > 0 ? (
                                media.map((item, idx) => (
                                    <TouchableOpacity
                                        key={item.id + idx}
                                        style={styles.mediaItem}
                                        onPress={() => {
                                            const url = resolveMediaUrl(item.imageUrl || item.videoUrl);
                                            if (url) {
                                                if (item.imageUrl) {
                                                    setPreviewImage(url);
                                                } else {
                                                    Linking.openURL(url);
                                                }
                                            }
                                        }}
                                    >
                                        {item.imageUrl ? (
                                            <Image
                                                source={{ uri: resolveMediaUrl(item.imageUrl) || '' }}
                                                style={styles.mediaThumb}
                                                resizeMode="cover"
                                            />
                                        ) : (
                                            <View style={styles.videoPlaceholder}>
                                                <Ionicons name="play-circle" size={32} color="white" />
                                            </View>
                                        )}
                                    </TouchableOpacity>
                                ))
                            ) : (
                                <Text style={styles.emptyText}>No shared media</Text>
                            )}
                        </View>
                    )}

                    {activeTab === 'files' && (
                        <View style={styles.list}>
                            {files.length > 0 ? (
                                files.map((item, idx) => (
                                    <TouchableOpacity
                                        key={item.id + idx}
                                        style={[styles.listItem, { backgroundColor: '#f9fafb', padding: 12, borderRadius: 12, marginBottom: 8, borderBottomWidth: 0 }]}
                                        onPress={() => {
                                            const url = resolveMediaUrl(item.fileUrl);
                                            if (url) {
                                                if (Platform.OS === 'web') {
                                                    window.open(url, '_blank');
                                                } else {
                                                    Alert.alert(
                                                        'Download Document',
                                                        `Do you want to download and open "${item.fileName || 'this document'}" outside the app?`,
                                                        [
                                                            { text: 'Cancel', style: 'cancel' },
                                                            { text: 'Download / Open', onPress: () => Linking.openURL(url) }
                                                        ]
                                                    );
                                                }
                                            }
                                        }}
                                    >
                                        <View style={[styles.fileIcon, { backgroundColor: '#e0f2fe' }]}>
                                            <Ionicons name={
                                                String(item.fileName || '').toLowerCase().endsWith('.pdf') ? "document-text" : "document-attach"
                                            } size={24} color="#0084ff" />
                                        </View>
                                        <View style={{ flex: 1, marginLeft: 12 }}>
                                            <Text style={[styles.fileName, { fontWeight: '700', marginLeft: 0 }]} numberOfLines={1}>
                                                {item.fileName || 'Attached file'}
                                            </Text>
                                            <Text style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
                                                {(item.fileName?.split('.').pop()?.toUpperCase() || 'FILE')} • Tap to view/download
                                            </Text>
                                        </View>
                                    </TouchableOpacity>
                                ))
                            ) : (
                                <Text style={styles.emptyText}>No shared files</Text>
                            )}
                        </View>
                    )}

                    {activeTab === 'links' && (
                        <View style={styles.list}>
                            {links.length > 0 ? (
                                links.map((link, idx) => (
                                    <TouchableOpacity
                                        key={idx}
                                        style={styles.listItem}
                                        onPress={() => Linking.openURL(link.url)}
                                    >
                                        <View style={styles.linkIcon}>
                                            <Ionicons name="link" size={24} color="#0084ff" />
                                        </View>
                                        <Text style={styles.linkUrl} numberOfLines={1}>
                                            {link.url}
                                        </Text>
                                    </TouchableOpacity>
                                ))
                            ) : (
                                <Text style={styles.emptyText}>No shared links</Text>
                            )}
                        </View>
                    )}
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    fullscreen: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'white',
        zIndex: 1000,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 56,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#f3f4f6',
    },
    backBtn: {
        marginRight: 16,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1f2937',
    },
    content: {
        flex: 1,
    },
    profileSection: {
        alignItems: 'center',
        paddingVertical: 32,
        borderBottomWidth: 8,
        borderBottomColor: '#f9fafb',
    },
    avatarWrap: {
        width: 96,
        height: 96,
        borderRadius: 48,
        backgroundColor: '#f3f4f6',
        marginBottom: 16,
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarImage: {
        width: 96,
        height: 96,
    },
    avatarPlaceholder: {},
    profileName: {
        fontSize: 24,
        fontWeight: '700',
        color: '#111827',
    },
    tabContainer: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        marginTop: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#f3f4f6',
    },
    tab: {
        paddingVertical: 12,
        marginRight: 24,
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
    },
    activeTab: {
        borderBottomColor: '#0084ff',
    },
    tabText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#9ca3af',
    },
    activeTabText: {
        color: '#0084ff',
    },
    sectionContent: {
        padding: 16,
    },
    mediaGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginHorizontal: -4,
    },
    mediaItem: {
        width: COLUMN_WIDTH,
        height: COLUMN_WIDTH,
        margin: 4,
        borderRadius: 8,
        backgroundColor: '#f3f4f6',
        overflow: 'hidden',
    },
    mediaThumb: {
        width: '100%',
        height: '100%',
    },
    videoPlaceholder: {
        width: '100%',
        height: '100%',
        backgroundColor: '#000',
        justifyContent: 'center',
        alignItems: 'center',
    },
    list: {
        marginTop: 8,
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f9fafb',
    },
    fileIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#e0f2fe',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    linkIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#f3f4f6',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    fileName: {
        fontSize: 15,
        color: '#374151',
        flex: 1,
    },
    linkUrl: {
        fontSize: 15,
        color: '#3b82f6',
        flex: 1,
    },
    emptyText: {
        textAlign: 'center',
        color: '#9ca3af',
        marginTop: 32,
        fontSize: 15,
    },
});
