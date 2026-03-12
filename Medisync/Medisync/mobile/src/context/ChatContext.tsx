import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import type { Contact, ContactsResult } from '../screens/shared_chat_messages/types/chat.types';
import { fetchContactsAndConversations, invalidateContactsCache } from '../screens/shared_chat_messages/services/contacts.service';
import { useSocket } from './SocketContext';
import { useAuth } from './AuthContext';
import { DeviceEventEmitter, Platform } from 'react-native';

interface ChatContextType {
    conversations: Contact[];
    totalUnreadCount: number;
    loading: boolean;
    refresh: () => Promise<void>;
    markAsRead: (contactId: string) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: ReactNode }) {
    const [conversations, setConversations] = useState<Contact[]>([]);
    const [loading, setLoading] = useState(false);
    const { socket } = useSocket();
    const { user } = useAuth();

    const totalUnreadCount = conversations.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0);

    const loadConversations = useCallback(async () => {
        if (!user?.id) return;

        // For doctors, we might need a specific staff ID filter if we want to mirror the MessagesScreen logic
        // But for a global badge, we probably want to see ALL unread messages across all staff?
        // The requirement says "chat icon sa babaw naay mo tatak 1".
        // For now, let's fetch default conversations.
        try {
            const result: ContactsResult = await fetchContactsAndConversations({
                includePatients: user.role === 'DOCTOR' || user.role === 'STAFF',
                includeDoctors: user.role === 'PATIENT',
                includeStaff: user.role === 'PATIENT' || user.role === 'DOCTOR',
            });
            setConversations(result.conversations);
        } catch (error) {
            console.error('[ChatContext] Error loading conversations:', error);
        }
    }, [user?.id, user?.role]);

    const refresh = async () => {
        setLoading(true);
        await loadConversations();
        setLoading(false);
    };

    const markAsRead = useCallback((contactId: string) => {
        setConversations(prev => prev.map(conv =>
            String(conv.id) === String(contactId) ? { ...conv, unreadCount: 0 } : conv
        ));
    }, []);

    useEffect(() => {
        if (user?.id) {
            refresh();
        } else {
            setConversations([]);
        }
    }, [user?.id]);

    useEffect(() => {
        if (!socket || !user?.id) return;

        const handleNewMessage = (msg: any) => {
            const senderId = String(msg.senderId);
            const receiverId = String(msg.receiverId);
            const currentUserId = String(user.id);

            // Update conversation preview and unread count locally
            setConversations(prev => {
                const contactId = senderId === currentUserId ? receiverId : senderId;
                const exists = prev.some(c => String(c.id) === contactId);
                const messageContent = msg.messageText || msg.content || (msg.imageUrl ? '📷 Image' : msg.fileUrl ? '📄 Attachment' : msg.audioUrl ? '🎤 Voice Message' : '');
                const messageTime = msg.sent_at || msg.timestamp || new Date().toISOString();

                if (exists) {
                    return prev.map(c =>
                        String(c.id) === contactId ? {
                            ...c,
                            unreadCount: receiverId === currentUserId ? (c.unreadCount || 0) + 1 : 0,
                            lastMessage: messageContent,
                            lastMessageTime: messageTime,
                            lastMessageSenderId: senderId
                        } : c
                    ).sort((a, b) => {
                        const timeA = a.lastMessageTime ? new Date(a.lastMessageTime).getTime() : 0;
                        const timeB = b.lastMessageTime ? new Date(b.lastMessageTime).getTime() : 0;
                        return timeB - timeA;
                    });
                } else {
                    // Re-fetch if it's a new conversation to get full details
                    loadConversations();
                    return prev;
                }
            });

            DeviceEventEmitter.emit('contacts:refresh');
        };

        const handleReadReceipt = (data: { roomId: string }) => {
            const participants = (data.roomId || '').split('-').map(p => p.replace('user:', ''));
            const otherId = participants.find(p => p !== String(user.id));

            if (otherId) {
                setConversations(prev => prev.map(c =>
                    String(c.id) === String(otherId) ? { ...c, unreadCount: 0 } : c
                ));
            } else {
                loadConversations();
            }
            DeviceEventEmitter.emit('contacts:refresh');
        };

        socket.on('chat:message', handleNewMessage);
        socket.on('chat:read_receipt', handleReadReceipt);

        return () => {
            socket.off('chat:message', handleNewMessage);
            socket.off('chat:read_receipt', handleReadReceipt);
        };
    }, [socket, user?.id, loadConversations]);

    // Listen for internal app events
    useEffect(() => {
        const handleChatOpened = (data: any) => {
            const contactId = data?.contactId || data?.detail?.contactId;
            if (contactId) markAsRead(contactId);
        };

        const handleRefresh = () => {
            loadConversations();
        };

        // Native
        const sub1 = DeviceEventEmitter.addListener('chat:opened', handleChatOpened);
        const sub2 = DeviceEventEmitter.addListener('contacts:refresh', handleRefresh);

        // Web
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
            window.addEventListener('chat:opened', handleChatOpened as EventListener);
            window.addEventListener('contacts:refresh', handleRefresh as EventListener);
        }

        return () => {
            sub1.remove();
            sub2.remove();
            if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
                window.removeEventListener('chat:opened', handleChatOpened as EventListener);
                window.removeEventListener('contacts:refresh', handleRefresh as EventListener);
            }
        };
    }, [markAsRead, loadConversations]);

    return (
        <ChatContext.Provider value={{ conversations, totalUnreadCount, loading, refresh, markAsRead }}>
            {children}
        </ChatContext.Provider>
    );
}

export function useChatContext() {
    const context = useContext(ChatContext);
    if (context === undefined) {
        throw new Error('useChatContext must be used within a ChatProvider');
    }
    return context;
}
