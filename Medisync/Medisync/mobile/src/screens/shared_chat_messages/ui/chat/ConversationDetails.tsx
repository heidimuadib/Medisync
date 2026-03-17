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
    Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Message } from '../../types/chat.types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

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

    const renderHeader = () => (
        <View style={styles.header}>
            <View style={styles.headerTop}>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                    <Ionicons name="close" size={24} color="#64748b" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Shared Content</Text>
                <View style={{ width: 40 }} /> 
            </View>

            <View style={styles.profileSummary}>
                <View style={styles.avatarWrap}>
                    {contactAvatar ? (
                        <Image source={{ uri: contactAvatar }} style={styles.avatarImage} />
                    ) : (
                        <View style={styles.avatarPlaceholder}>
                            <Text style={styles.avatarInitial}>{contactName?.charAt(0).toUpperCase()}</Text>
                        </View>
                    )}
                </View>
                <View style={styles.profileInfo}>
                    <Text style={styles.profileName} numberOfLines={1}>{contactName}</Text>
                    <Text style={styles.profileStatus}>Contact Info & Media</Text>
                </View>
            </View>
        </View>
    );

    const renderTabs = () => (
        <View style={styles.tabContainer}>
            <View style={styles.tabPill}>
                <TouchableOpacity
                    onPress={() => setActiveTab('media')}
                    style={[styles.tab, activeTab === 'media' && styles.activeTab]}
                >
                    <Ionicons name="images" size={16} color={activeTab === 'media' ? '#fff' : '#64748b'} />
                    <Text style={[styles.tabText, activeTab === 'media' && styles.activeTabText]}>Media</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={() => setActiveTab('files')}
                    style={[styles.tab, activeTab === 'files' && styles.activeTab]}
                >
                    <Ionicons name="document-attach" size={16} color={activeTab === 'files' ? '#fff' : '#64748b'} />
                    <Text style={[styles.tabText, activeTab === 'files' && styles.activeTabText]}>Files</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={() => setActiveTab('links')}
                    style={[styles.tab, activeTab === 'links' && styles.activeTab]}
                >
                    <Ionicons name="link" size={16} color={activeTab === 'links' ? '#fff' : '#64748b'} />
                    <Text style={[styles.tabText, activeTab === 'links' && styles.activeTabText]}>Links</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <View style={styles.fullscreen}>
            <TouchableOpacity 
                activeOpacity={1} 
                style={styles.backdrop} 
                onPress={onClose} 
            />
            <Animated.View style={styles.panel}>
                {renderHeader()}
                {renderTabs()}

                <ScrollView 
                    style={styles.content} 
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 40 }}
                >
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
                                                    <View style={styles.videoOverlay}>
                                                        <Ionicons name="play-circle" size={32} color="white" />
                                                    </View>
                                                    <Image
                                                        source={{ uri: resolveMediaUrl(item.videoUrl) }}
                                                        style={styles.mediaThumb}
                                                        resizeMode="cover"
                                                    />
                                                </View>
                                            )}
                                        </TouchableOpacity>
                                    ))
                                ) : (
                                    <View style={styles.emptyContainer}>
                                        <Ionicons name="image-outline" size={48} color="#e2e8f0" />
                                        <Text style={styles.emptyText}>No shared media</Text>
                                    </View>
                                )}
                            </View>
                        )}

                        {activeTab === 'files' && (
                            <View style={styles.list}>
                                {files.length > 0 ? (
                                    files.map((item, idx) => (
                                        <TouchableOpacity
                                            key={item.id + idx}
                                            style={styles.fileCard}
                                            onPress={() => {
                                                const url = resolveMediaUrl(item.fileUrl);
                                                if (url) {
                                                    if (Platform.OS === 'web') {
                                                        window.open(url, '_blank');
                                                    } else {
                                                        Alert.alert(
                                                            'Download Document',
                                                            `Do you want to download and open "${item.fileName || 'this document'}"?`,
                                                            [
                                                                { text: 'Cancel', style: 'cancel' },
                                                                { text: 'Open', onPress: () => Linking.openURL(url) }
                                                            ]
                                                        );
                                                    }
                                                }
                                            }}
                                        >
                                            <View style={styles.fileIconBox}>
                                                <Ionicons name="document-text" size={24} color="#0084ff" />
                                            </View>
                                            <View style={styles.fileInfo}>
                                                <Text style={styles.fileName} numberOfLines={1}>
                                                    {item.fileName || 'Document'}
                                                </Text>
                                                <Text style={styles.fileMeta}>
                                                    {new Date(item.timestamp).toLocaleDateString()}
                                                </Text>
                                            </View>
                                            <Ionicons name="chevron-forward" size={16} color="#94a3b8" />
                                        </TouchableOpacity>
                                    ))
                                ) : (
                                    <View style={styles.emptyContainer}>
                                        <Ionicons name="document-outline" size={48} color="#e2e8f0" />
                                        <Text style={styles.emptyText}>No shared files</Text>
                                    </View>
                                )}
                            </View>
                        )}

                        {activeTab === 'links' && (
                            <View style={styles.list}>
                                {links.length > 0 ? (
                                    links.map((link, idx) => (
                                        <TouchableOpacity
                                            key={idx}
                                            style={styles.linkCard}
                                            onPress={() => Linking.openURL(link.url)}
                                        >
                                            <View style={styles.linkIconBox}>
                                                <Ionicons name="link-outline" size={20} color="#0084ff" />
                                            </View>
                                            <View style={styles.linkInfo}>
                                                <Text style={styles.linkUrl} numberOfLines={1}>
                                                    {link.url}
                                                </Text>
                                                <Text style={styles.fileMeta}>Shared on {new Date(link.timestamp).toLocaleDateString()}</Text>
                                            </View>
                                            <Ionicons name="open-outline" size={16} color="#94a3b8" />
                                        </TouchableOpacity>
                                    ))
                                ) : (
                                    <View style={styles.emptyContainer}>
                                        <Ionicons name="link-outline" size={48} color="#e2e8f0" />
                                        <Text style={styles.emptyText}>No shared links</Text>
                                    </View>
                                )}
                            </View>
                        )}
                    </View>
                </ScrollView>
            </Animated.View>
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
        zIndex: 2000,
        justifyContent: 'flex-end', // For mobile feel, slide from bottom
        flexDirection: Platform.OS === 'web' ? 'row' : 'column',
        alignItems: Platform.OS === 'web' ? 'stretch' : 'flex-end',
    },
    backdrop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    panel: {
        width: Platform.OS === 'web' ? 380 : '100%',
        height: Platform.OS === 'web' ? '100%' : '85%',
        backgroundColor: '#fff',
        borderTopLeftRadius: Platform.OS === 'web' ? 0 : 24,
        borderTopRightRadius: Platform.OS === 'web' ? 0 : 24,
        shadowColor: '#000',
        shadowOffset: { width: -2, height: 0 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 20,
        overflow: 'hidden',
    },
    header: {
        paddingTop: Platform.OS === 'ios' ? 20 : 10,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
    },
    headerTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        height: 50,
    },
    closeBtn: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 20,
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#0f172a',
    },
    profileSummary: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        paddingTop: 8,
    },
    avatarWrap: {
        width: 54,
        height: 54,
        borderRadius: 27,
        backgroundColor: '#f1f5f9',
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#fff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    avatarImage: {
        width: '100%',
        height: '100%',
    },
    avatarPlaceholder: {
        width: '100%',
        height: '100%',
        backgroundColor: '#3b82f6',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarInitial: {
        color: '#fff',
        fontSize: 20,
        fontWeight: 'bold',
    },
    profileInfo: {
        marginLeft: 14,
        flex: 1,
    },
    profileName: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1e293b',
    },
    profileStatus: {
        fontSize: 13,
        color: '#64748b',
        marginTop: 2,
    },
    tabContainer: {
        padding: 16,
        backgroundColor: '#fff',
    },
    tabPill: {
        flexDirection: 'row',
        backgroundColor: '#f1f5f9',
        borderRadius: 12,
        padding: 4,
    },
    tab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        borderRadius: 10,
        gap: 6,
    },
    activeTab: {
        backgroundColor: '#0084ff',
        shadowColor: '#0084ff',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
    },
    tabText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#64748b',
    },
    activeTabText: {
        color: '#fff',
    },
    content: {
        flex: 1,
    },
    sectionContent: {
        padding: 16,
        paddingTop: 0,
    },
    mediaGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginHorizontal: -4,
    },
    mediaItem: {
        width: '31.33%',
        aspectRatio: 1,
        margin: '1%',
        borderRadius: 12,
        backgroundColor: '#f1f5f9',
        overflow: 'hidden',
        borderWidth: 0.5,
        borderColor: '#e2e8f0',
    },
    mediaThumb: {
        width: '100%',
        height: '100%',
    },
    videoPlaceholder: {
        width: '100%',
        height: '100%',
        position: 'relative',
    },
    videoOverlay: {
        position: 'absolute',
        zIndex: 1,
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    list: {
        gap: 12,
    },
    fileCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        backgroundColor: '#fff',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#f1f5f9',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 4,
    },
    fileIconBox: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#f0f9ff',
        justifyContent: 'center',
        alignItems: 'center',
    },
    fileInfo: {
        flex: 1,
        marginLeft: 12,
    },
    fileName: {
        fontSize: 14,
        fontWeight: '600',
        color: '#334155',
    },
    fileMeta: {
        fontSize: 11,
        color: '#94a3b8',
        marginTop: 2,
    },
    linkCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        backgroundColor: '#fff',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#f1f5f9',
    },
    linkIconBox: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: '#f0f7ff',
        justifyContent: 'center',
        alignItems: 'center',
    },
    linkInfo: {
        flex: 1,
        marginLeft: 12,
    },
    linkUrl: {
        fontSize: 14,
        color: '#0084ff',
        fontWeight: '500',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
        gap: 12,
    },
    emptyText: {
        fontSize: 14,
        color: '#94a3b8',
    },
});
