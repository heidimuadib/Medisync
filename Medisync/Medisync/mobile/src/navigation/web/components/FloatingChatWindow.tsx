import React, { useRef, useEffect, useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput, FlatList, ActivityIndicator, Platform, Image, Modal, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Video, ResizeMode } from 'expo-av';
import { useWebNav, FloatingChat } from '../WebNavContext';
import { useChat } from '../../../screens/shared_chat_messages/hooks/useChat';
import { useAuth } from '../../../context/AuthContext';
import { getBackendUrl } from '../../../utils/networkConfig';
import VoiceMessage from '../../../screens/shared_chat_messages/ui/chat/VoiceMessage';
import { useImagePicker } from '../../../screens/shared_chat_messages/hooks/useImagePicker';
import { useVoiceRecorder } from '../../../screens/shared_chat_messages/hooks/useVoiceRecorder';
import ConversationDetails from '../../../screens/shared_chat_messages/ui/chat/ConversationDetails';
import { secureStorage } from '../../../utils/secureStorage';
import { useNavigation } from '@react-navigation/native';

interface Props {
    chat: FloatingChat;
    index: number;
}

export default function FloatingChatWindow({ chat, index }: Props) {
    const { closeFloatingChat, toggleMinimizeFloatingChat, setCallParams, setActiveScreen } = useWebNav();
    const { user } = useAuth();
    const [token, setToken] = useState<string | undefined>();
    const [previewImage, setPreviewImage] = useState<string | null>(null);
    const [previewVideo, setPreviewVideo] = useState<string | null>(null);
    const [showDetails, setShowDetails] = useState(false);
    const flatListRef = useRef<FlatList>(null);

    // Safely attempt to use navigation, fallback to WebNavContext on web portals
    let navigation: any = null;
    try {
        navigation = useNavigation();
    } catch (e) {
        // useNavigation fails if not inside a NavigationContainer (e.g., custom web portals)
    }

    useEffect(() => {
        secureStorage.getItem('access_token').then(t => setToken(t || undefined));
    }, []);

    // Convert chat info to Contact shape for useChat
    const contact = {
        id: chat.id,
        first_name: chat.name.split(' ')[0],
        last_name: chat.name.split(' ').slice(1).join(' '),
        role: chat.role
    };

    const selectedStaffObject = useMemo(() => {
        if (!chat.selectedStaffId) return null;
        return { id: chat.selectedStaffId, first_name: '', last_name: '', email: '' }; // Minimal object for useChat
    }, [chat.selectedStaffId]);

    const {
        messages,
        newMessage,
        setNewMessage,
        loading,
        sendMessage,
        sendImage,
        sendAudio,
        sendFile,
        sendVideo,
        isTyping,
    } = useChat(contact as any, selectedStaffObject);

    // Media hooks
    const { uploading: imageUploading, showImageOptions, pickDocument } = useImagePicker(
        token,
        (url) => sendImage(url),
        (url, name) => sendFile(url, name),
        (url) => sendVideo(url)
    );

    const { isRecording, recordingDuration, isUploading: audioUploading, startRecording, stopRecording, cancelRecording } = useVoiceRecorder(
        token,
        (url) => sendAudio(url, recordingDuration)
    );

    const resolveMediaUrl = (url?: string) => {
        if (!url) return url;
        const base = getBackendUrl().replace(/\/$/, '');
        if (url.startsWith('http')) return url;
        return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
    };

    const handleVideoCall = () => {
        if (contact?.id) {
            if (navigation) {
                const screenName = user?.role === 'PATIENT' ? 'Call' :
                    user?.role === 'DOCTOR' ? 'DoctorCall' : 'StaffCall';
                // @ts-ignore
                navigation.navigate(screenName, {
                    targetId: contact.id,
                    targetName: chat.name,
                    type: 'video'
                });
            } else {
                setCallParams({ targetId: contact.id, targetName: chat.name, type: 'video' });
                setActiveScreen('call');
            }
        }
    };

    const handleAudioCall = () => {
        if (contact?.id) {
            if (navigation) {
                const screenName = user?.role === 'PATIENT' ? 'Call' :
                    user?.role === 'DOCTOR' ? 'DoctorCall' : 'StaffCall';
                // @ts-ignore
                navigation.navigate(screenName, {
                    targetId: contact.id,
                    targetName: chat.name,
                    type: 'audio'
                });
            } else {
                setCallParams({ targetId: contact.id, targetName: chat.name, type: 'audio' });
                setActiveScreen('call');
            }
        }
    };

    if (chat.minimized) {
        return (
            <TouchableOpacity
                style={[styles.minimizedTab, { right: 20 + (index * 60) }]}
                onPress={() => toggleMinimizeFloatingChat(chat.id)}
            >
                <View style={styles.avatarMini}>
                    <Text style={styles.avatarTextMini}>{chat.name[0]}</Text>
                </View>
            </TouchableOpacity>
        );
    }

    return (
        <View style={styles.window}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.headerInfo} onPress={() => setShowDetails(true)}>
                    <View style={styles.avatarSmall}>
                        <Text style={styles.avatarTextSmall}>{chat.name[0]}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.name} numberOfLines={1}>{chat.name}</Text>
                        <Text style={styles.status}>{isTyping ? 'typing...' : 'Active now'}</Text>
                    </View>
                </TouchableOpacity>

                <View style={styles.headerActions}>
                    <TouchableOpacity onPress={handleAudioCall} style={styles.actionBtn}>
                        <Ionicons name="call" size={18} color="#0084ff" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleVideoCall} style={styles.actionBtn}>
                        <Ionicons name="videocam" size={18} color="#0084ff" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => toggleMinimizeFloatingChat(chat.id)} style={styles.actionBtn}>
                        <Ionicons name="remove" size={20} color="#0084ff" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => closeFloatingChat(chat.id)} style={styles.actionBtn}>
                        <Ionicons name="close" size={20} color="#0084ff" />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Messages Area */}
            <View style={styles.messageArea}>
                {loading && messages.length === 0 ? (
                    <ActivityIndicator size="small" color="#0084ff" style={{ marginTop: 20 }} />
                ) : (
                    <FlatList
                        ref={flatListRef}
                        data={[...messages].reverse()}
                        inverted={true}
                        keyExtractor={(m, i) => m.id || String(i)}
                        contentContainerStyle={styles.messageContent}
                        renderItem={({ item: m, index: i }) => {
                            const isPatientChat = chat.role === 'PATIENT';
                            const isMine = isPatientChat ? (String(m.senderId) !== String(chat.id)) : (String(m.senderId) === String(user?.id));
                            const isCallLog = !!(m.content && m.content.toLowerCase().includes('call ended'));
                            const senderName = m.senderName || (isMine ? 'Me' : chat.name);
                            const senderInitial = senderName[0]?.toUpperCase() || '?';

                            return (
                                <View style={[styles.messageRow, isMine ? styles.myRow : styles.theirRow]}>
                                    {!isMine && (
                                        <View style={styles.avatarTheirContainer}>
                                            <View style={styles.avatarTheir}>
                                                <Text style={styles.avatarTheirText}>{senderInitial}</Text>
                                            </View>
                                        </View>
                                    )}

                                    <View style={isCallLog ? styles.callLogContainer : styles.bubbleContainer}>
                                        {isCallLog ? (
                                            <View style={styles.callLogBubble}>
                                                <View style={styles.callLogMain}>
                                                    <View style={styles.callLogIconCircle}>
                                                        <Ionicons name={m.content.toLowerCase().includes('video') ? "videocam" : "call"} size={14} color="#65676b" />
                                                    </View>
                                                    <View>
                                                        <Text style={styles.callLogTitle}>{m.content.toLowerCase().includes('video') ? 'Video call' : 'Audio call'}</Text>
                                                        <Text style={styles.callLogStatus}>{m.content.split(' ').slice(2).join(' ') || 'Ended'}</Text>
                                                    </View>
                                                </View>
                                                <TouchableOpacity
                                                    style={styles.callAgainBtn}
                                                    onPress={m.content.toLowerCase().includes('video') ? handleVideoCall : handleAudioCall}
                                                >
                                                    <Text style={styles.callAgainText}>Call again</Text>
                                                </TouchableOpacity>
                                            </View>
                                        ) : (
                                            <View style={[styles.bubble, isMine ? styles.myBubble : styles.theirBubble, (m.imageUrl || m.videoUrl) && { backgroundColor: 'transparent', padding: 0 }]}>
                                                {m.imageUrl && (
                                                    <TouchableOpacity onPress={() => setPreviewImage(resolveMediaUrl(m.imageUrl) || null)}>
                                                        <Image
                                                            source={{ uri: resolveMediaUrl(m.imageUrl) }}
                                                            style={[styles.imageMsg, { objectFit: 'contain' } as any]}
                                                            resizeMode="contain"
                                                        />
                                                    </TouchableOpacity>
                                                )}
                                                {m.videoUrl && (
                                                    <TouchableOpacity
                                                        style={styles.videoContainer}
                                                        onPress={() => setPreviewVideo(resolveMediaUrl(m.videoUrl) || null)}
                                                    >
                                                        <Video
                                                            source={{ uri: resolveMediaUrl(m.videoUrl) || '' }}
                                                            style={[styles.videoMsg, { objectFit: 'contain' } as any]}
                                                            resizeMode={ResizeMode.CONTAIN}
                                                            shouldPlay={false}
                                                            usePoster={true}
                                                            posterSource={{ uri: resolveMediaUrl(m.videoUrl) }}
                                                            posterStyle={{ resizeMode: 'contain' } as any}
                                                        />
                                                        <View style={styles.playOverlay}>
                                                            <Ionicons name="play-circle" size={50} color="rgba(255,255,255,0.8)" />
                                                        </View>
                                                    </TouchableOpacity>
                                                )}
                                                {m.audioUrl && (
                                                    <VoiceMessage
                                                        uri={resolveMediaUrl(m.audioUrl) || ''}
                                                        duration={m.duration || 0}
                                                        mine={isMine}
                                                    />
                                                )}
                                                {m.fileUrl && (
                                                    <TouchableOpacity
                                                        style={[styles.fileContainer, isMine ? { backgroundColor: 'rgba(255,255,255,0.15)' } : { backgroundColor: '#fff' }]}
                                                        onPress={() => Linking.openURL(resolveMediaUrl(m.fileUrl) || '')}
                                                    >
                                                        <View style={styles.fileIconCircle}>
                                                            <Ionicons name="document-text" size={24} color={isMine ? "#fff" : "#0084ff"} />
                                                        </View>
                                                        <View style={styles.fileInfo}>
                                                            <Text style={[styles.fileName, { color: isMine ? "#fff" : "#050505" }]} numberOfLines={1}>
                                                                {m.fileName || 'Document'}
                                                            </Text>
                                                            <Text style={[styles.fileSize, { color: isMine ? "rgba(255,255,255,0.8)" : "#65676b" }]}>
                                                                Tap to view
                                                            </Text>
                                                        </View>
                                                    </TouchableOpacity>
                                                )}
                                                {m.content ? (
                                                    <Text style={[styles.messageText, isMine ? styles.myText : styles.theirText]}>
                                                        {m.content}
                                                    </Text>
                                                ) : null}
                                            </View>
                                        )}
                                    </View>
                                </View>
                            );
                        }}
                    />
                )}
            </View>

            {/* Input Overlay for Recording */}
            {isRecording && (
                <View style={styles.recordingOverlay}>
                    <Ionicons name="mic" size={20} color="#ff3b30" />
                    <Text style={styles.recordingText}>{Math.floor(recordingDuration / 60)}:{String(recordingDuration % 60).padStart(2, '0')}</Text>
                    <TouchableOpacity onPress={cancelRecording} style={[styles.stopRecordingBtn, { backgroundColor: 'transparent', marginRight: 4 }]}>
                        <Text style={[styles.stopRecordingText, { color: '#ff3b30' }]}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={stopRecording} style={[styles.stopRecordingBtn, { backgroundColor: '#0084ff' }]}>
                        <Text style={[styles.stopRecordingText, { color: '#fff' }]}>Send</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* Input Area */}
            <View style={styles.inputArea}>
                <TouchableOpacity style={styles.inputIcon} onPress={showImageOptions}>
                    <Ionicons name="images" size={22} color="#0084ff" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.inputIcon} onPress={pickDocument}>
                    <Ionicons name="attach" size={24} color="#0084ff" />
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.inputIcon}
                    onPress={isRecording ? stopRecording : startRecording}
                >
                    <Ionicons name={isRecording ? "send" : "mic"} size={20} color={isRecording ? "#0084ff" : "#0084ff"} />
                </TouchableOpacity>
                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.input}
                        placeholder="Aa"
                        value={newMessage}
                        onChangeText={setNewMessage}
                        onSubmitEditing={sendMessage}
                    />
                    <TouchableOpacity style={styles.emojiIcon}>
                        <Ionicons name="happy-outline" size={20} color="#0084ff" />
                    </TouchableOpacity>
                </View>
                <TouchableOpacity onPress={sendMessage} style={styles.sendBtn}>
                    <Ionicons name="send" size={20} color={newMessage.trim() ? "#0084ff" : "#bccad6"} />
                </TouchableOpacity>
            </View>

            {(imageUploading || audioUploading) && (
                <View style={styles.uploadingMini}>
                    <ActivityIndicator size="small" color="#0084ff" />
                </View>
            )}

            {/* Image Preview Modal */}
            <Modal visible={!!previewImage} transparent={true} onRequestClose={() => setPreviewImage(null)}>
                <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setPreviewImage(null)}>
                    <TouchableOpacity style={styles.closePreview} onPress={() => setPreviewImage(null)}>
                        <Ionicons name="close" size={30} color="#fff" />
                    </TouchableOpacity>
                    {previewImage && <Image source={{ uri: previewImage }} style={styles.fullImage} resizeMode="contain" />}
                </TouchableOpacity>
            </Modal>

            {/* Video Preview Modal */}
            <Modal visible={!!previewVideo} transparent={true} onRequestClose={() => setPreviewVideo(null)}>
                <View style={styles.modalOverlay}>
                    <TouchableOpacity style={styles.closePreview} onPress={() => setPreviewVideo(null)}>
                        <Ionicons name="close" size={30} color="#fff" />
                    </TouchableOpacity>
                    {previewVideo && <Video source={{ uri: previewVideo }} style={styles.fullVideo} useNativeControls resizeMode={ResizeMode.CONTAIN} shouldPlay={true} />}
                </View>
            </Modal>

            {/* Shared Content Overlay */}
            {showDetails && (
                <ConversationDetails
                    isVisible={showDetails}
                    onClose={() => setShowDetails(false)}
                    contactName={chat.name}
                    contactAvatar={chat.avatar}
                    messages={messages}
                    resolveMediaUrl={resolveMediaUrl}
                    setPreviewImage={setPreviewImage}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    window: {
        width: 400,
        height: 'min(500px, calc(100dvh - 80px))' as any,
        maxHeight: 'calc(100dvh - 80px)' as any,
        minHeight: 300,
        backgroundColor: '#fff',
        borderTopLeftRadius: 10,
        borderTopRightRadius: 10,
        boxShadow: '0 12px 28px 0 rgba(0, 0, 0, 0.2), 0 2px 4px 0 rgba(0, 0, 0, 0.1)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
    },
    minimizedTab: {
        position: 'absolute',
        bottom: 0,
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#fff',
        boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        height: 54,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
        backgroundColor: '#fff',
    },
    headerInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        marginRight: 10,
    },
    avatarSmall: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#0084ff',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    avatarTextSmall: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    avatarMini: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#0084ff',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarTextMini: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    name: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#050505',
    },
    status: {
        fontSize: 12,
        color: '#65676b',
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    actionBtn: {
        padding: 5,
    },
    messageArea: {
        flex: 1,
        backgroundColor: '#fff',
        minHeight: 0,
        overflow: 'hidden' as any,
    },
    messageContent: {
        padding: 12,
    },
    messageRow: {
        marginVertical: 4,
        flexDirection: 'row',
        alignItems: 'flex-end',
        maxWidth: '90%',
    },
    myRow: {
        alignSelf: 'flex-end',
        flexDirection: 'row-reverse',
    },
    theirRow: {
        alignSelf: 'flex-start',
    },
    avatarTheirContainer: {
        marginRight: 10,
        width: 36,
        height: 36,
    },
    avatarTheir: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#f0f2f5',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarTheirText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#65676b',
    },
    bubbleContainer: {
        flexShrink: 1,
    },
    bubble: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 18,
    },
    myBubble: {
        backgroundColor: '#0084ff',
    },
    theirBubble: {
        backgroundColor: '#f0f0f0',
    },
    messageText: {
        fontSize: 14,
        lineHeight: 18,
    },
    myText: {
        color: '#fff',
    },
    theirText: {
        color: '#050505',
    },
    imageMsg: {
        width: 250,
        height: 180,
        borderRadius: 12,
        marginBottom: 4,
        backgroundColor: '#000',
    },
    videoContainer: {
        width: 250,
        height: 180,
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: '#000',
        marginBottom: 4,
        position: 'relative',
    },
    videoMsg: {
        width: '100%',
        height: '100%',
    },
    playOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.1)',
    },
    callLogContainer: {
        width: 180,
    },
    callLogBubble: {
        backgroundColor: '#f0f2f5',
        padding: 10,
        borderRadius: 16,
        width: 180,
        alignItems: 'center',
    },
    callLogMain: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        marginBottom: 8,
    },
    callLogIconCircle: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#e4e6eb',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
    },
    callLogTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: '#050505',
    },
    callLogStatus: {
        fontSize: 11,
        color: '#65676b',
    },
    callAgainBtn: {
        backgroundColor: '#fff',
        width: '100%',
        paddingVertical: 6,
        borderRadius: 8,
        alignItems: 'center',
        boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
    },
    callAgainText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#050505',
    },
    fileContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 8,
        borderRadius: 12,
        width: 220,
        marginBottom: 4,
    },
    fileIconCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    fileInfo: {
        flex: 1,
    },
    fileName: {
        fontSize: 13,
        fontWeight: '600',
    },
    fileSize: {
        fontSize: 11,
    },
    inputArea: {
        height: 56,
        minHeight: 56,
        flexShrink: 0,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
    },
    inputIcon: {
        padding: 6,
    },
    inputContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f0f2f5',
        borderRadius: 20,
        paddingHorizontal: 12,
        marginHorizontal: 6,
        height: 40,
    },
    input: {
        flex: 1,
        height: '100%',
        fontSize: 14,
        outlineStyle: 'none',
    } as any,
    emojiIcon: {
        padding: 4,
    },
    sendBtn: {
        padding: 6,
    },
    recordingOverlay: {
        position: 'absolute',
        bottom: 56,
        left: 10,
        right: 10,
        height: 40,
        backgroundColor: '#fff',
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
        zIndex: 100,
    },
    recordingText: {
        marginLeft: 8,
        fontSize: 14,
        color: '#ff3b30',
        fontWeight: 'bold',
        flex: 1,
    },
    stopRecordingBtn: {
        backgroundColor: '#f0f2f5',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
    },
    stopRecordingText: {
        fontSize: 12,
        color: '#050505',
        fontWeight: '600',
    },
    uploadingMini: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(255,255,255,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 100,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.9)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    closePreview: {
        position: 'absolute',
        top: 40,
        right: 20,
        zIndex: 10,
        padding: 10,
    },
    fullImage: {
        width: '90%',
        height: '80%',
    },
    fullVideo: {
        width: '90%',
        height: '80%',
    }
});
