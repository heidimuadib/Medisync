import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import type { Contact, ContactsResult } from '../screens/shared_chat_messages/types/chat.types';
import { fetchContactsAndConversations, invalidateContactsCache } from '../screens/shared_chat_messages/services/contacts.service';
import { useSocket } from './SocketContext';
import { useAuth } from './AuthContext';
import { DeviceEventEmitter, Platform } from 'react-native';
import { buildRoomId, createSocket } from '../screens/shared_chat_messages/services/chat.service';

interface ChatContextType {
    conversations: Contact[];
    totalUnreadCount: number;
    loading: boolean;
    refresh: (force?: boolean) => Promise<void>;
    markAsRead: (contactId: string) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: ReactNode }) {
    const [conversations, setConversations] = useState<Contact[]>([]);
    const [loading, setLoading] = useState(false);
    const [activeChatId, setActiveChatId] = useState<string | null>(null);
    const { socket } = useSocket();
    const { user } = useAuth();
    const processedMessagesRef = React.useRef<Set<string>>(new Set());

    const totalUnreadCount = conversations.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0);

    const loadConversations = useCallback(async (force: boolean = false) => {
        if (!user?.id) return;

        try {
            const result: ContactsResult = await fetchContactsAndConversations({
                includePatients: user.role === 'DOCTOR' || user.role === 'STAFF',
                includeDoctors: user.role === 'PATIENT',
                includeStaff: user.role === 'PATIENT' || user.role === 'DOCTOR',
                currentUserId: user.id,
                conversationsOnly: true,
            }, 1, undefined, force);
            
            setConversations(result.conversations);
            
            // Sync count globally after any load
            const newTotal = result.conversations.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0);
            DeviceEventEmitter.emit('chatcontext:count_updated', { totalUnreadCount: newTotal });
            
        } catch (error) {
            console.error('[ChatContext] Error loading conversations:', error);
        }
    }, [user?.id, user?.role]);

    const refresh = async (force: boolean = false) => {
        setLoading(true);
        await loadConversations(force);
        setLoading(false);
    };

    const markAsRead = useCallback(async (contactId: string) => {
        setConversations(prev => {
            const updated = prev.map(conv =>
                String(conv.id) === String(contactId) ? { ...conv, unreadCount: 0 } : conv
            );
            
            // 💡 Sync count immediately after marking as read
            const newTotal = updated.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0);
            DeviceEventEmitter.emit('chatcontext:count_updated', { totalUnreadCount: newTotal });
            
            return updated;
        });

        // 🚀 Mark all as read on server for the medical team
        try {
            if (socket && user?.id && contactId) {
                const roomId = buildRoomId(user.id, contactId);
                socket.emit('chat:read', { roomId });
            }
        } catch (e) {
            console.error('[ChatContext] Error marking as read on server:', e);
        }
    }, [user?.id, socket]);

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
            const viaStaffId = String(msg.sentViaStaffId || msg.sent_via_staff_id || '');
            const currentUserId = String(user.id);
            const role = String(user.role).toUpperCase();
            const senderRole = (msg.senderRole || msg.sender_role || '').toUpperCase();
            const receiverRole = (msg.receiverRole || msg.receiver_role || '').toUpperCase();

            console.log('📬 [ChatContext] New Message:', {
                senderId, receiverId, senderRole, receiverRole, viaStaffId,
                currentUser: { id: user.id, role: role },
                activeChatId
            });

            // 🛡️ Deduplication safety: ignore if we already processed this message ID
            const messageId = String(msg.id || msg.messageId || '');
            if (messageId && processedMessagesRef.current.has(messageId)) {
                console.log(`🛡️ [ChatContext] Ignoring duplicate message ${messageId}`);
                return;
            }

            // 🛡️ Strict Ownership Check: If I am a PATIENT, I should ONLY process 
            // messages where I am explicitly the sender or receiver.
            if (role === 'PATIENT') {
                if (senderId !== currentUserId && receiverId !== currentUserId) {
                    console.warn(`🚨 [ChatContext] Unauthorized message drop: I am Patient ${currentUserId}, message is between ${senderId} and ${receiverId}`);
                    return;
                }
            }
            if (messageId) {
                processedMessagesRef.current.add(messageId);
                // Cleanup set occasionally or keep last 100 for safety
                if (processedMessagesRef.current.size > 100) {
                    const [first] = processedMessagesRef.current;
                    processedMessagesRef.current.delete(first);
                }
            }

            // Is this message part of a thread I am currently viewing?
            const isChatActive = activeChatId && (senderId === String(activeChatId) || receiverId === String(activeChatId));

            // Update conversation preview and unread count locally
            setConversations(prev => {
                let contactId = senderId === currentUserId ? receiverId : senderId;
                
                const originalId = contactId;

                // 💡 NEW Logic: If I am STAFF or DOCTOR, and this message involves a PATIENT, 
                // the conversation "thread" is always with the PATIENT.
                if (role === 'STAFF' || role === 'DOCTOR') {
                    if (senderRole === 'PATIENT') {
                        contactId = senderId;
                    } else if (receiverRole === 'PATIENT') {
                        contactId = receiverId;
                    } else if (viaStaffId && viaStaffId !== 'undefined' && viaStaffId !== 'null' && viaStaffId !== '') {
                        // Check if this is a team conversation with a patient
                        contactId = (senderRole === 'PATIENT' ? senderId : (receiverRole === 'PATIENT' ? receiverId : contactId));
                        
                        // If it's still not a patient, and it came via staff, it might be a message
                        // intended for a patient thread we are viewing.
                        if (viaStaffId === currentUserId && receiverRole === 'PATIENT') {
                            contactId = receiverId;
                        }
                    }
                }

                // 💡 PATIENT routing: When a doctor sends via staff, the patient's
                // conversation is with the STAFF, not the doctor.
                if (role === 'PATIENT') {
                    if (viaStaffId && viaStaffId !== 'undefined' && viaStaffId !== 'null' && viaStaffId !== '') {
                        // Doctor sent via staff → route to staff conversation
                        contactId = viaStaffId;
                    } else if (senderRole === 'STAFF' || senderRole === 'DOCTOR') {
                        contactId = senderId;
                    } else if (receiverRole === 'STAFF' || receiverRole === 'DOCTOR') {
                        contactId = receiverId;
                    }
                }

                // Final safety for Staff: If contactId is still a Doctor (detected by role), 
                // we should probably NOT create a new thread for it.
                if (role === 'STAFF' && senderRole === 'DOCTOR' && receiverRole === 'PATIENT') {
                    contactId = receiverId;
                }

                const exists = prev.some(c => String(c.id) === contactId);
                console.log(`🎯 [ChatContext] Routing: ${originalId} -> ${contactId} (Exists: ${exists})`);
                const messageContent = msg.messageText || msg.content || (
                    (msg.audioUrl || msg.audio_url) ? '🎤 Voice Message' : 
                    (msg.videoUrl || msg.video_url) ? '🎥 Video' :
                    (msg.imageUrl || msg.image_url) ? '📷 Image' : 
                    (msg.fileUrl || msg.file_url) ? '📄 Attachment' : 'New message'
                );
                const messageTime = msg.sent_at || msg.timestamp || new Date().toISOString();
                
                // 💡 TEAM-TO-TEAM Logic: If a team member is receiving a message 
                // from another team member, it should NEVER count as unread.
                const isTeamMember = role === 'STAFF' || role === 'DOCTOR';
                const isFromPatient = senderRole === 'PATIENT';
                const isTeamToTeam = isTeamMember && !isFromPatient;
                
                // 💡 CLEAR UNREAD Logic: If I am currently viewing this chat, OR it's a team-to-team message.
                const isChatActive = activeChatId && String(activeChatId) === String(contactId);
                const shouldClearUnread = isChatActive || isTeamToTeam || String(senderId) === String(currentUserId);

                if (exists) {
                    const updated = prev.map(c => {
                        if (String(c.id) === contactId) {
                            return {
                                ...c,
                                unreadCount: shouldClearUnread ? 0 : (c.unreadCount || 0) + 1,
                                lastMessage: messageContent,
                                lastMessageTime: messageTime,
                                lastMessageSenderId: senderId,
                                lastMessageSenderRole: senderRole,
                                sentViaStaffId: viaStaffId
                            };
                        }
                        return c;
                    }).sort((a, b) => {
                        const timeA = a.lastMessageTime ? new Date(a.lastMessageTime).getTime() : 0;
                        const timeB = b.lastMessageTime ? new Date(b.lastMessageTime).getTime() : 0;
                        return timeB - timeA;
                    });

                    // 🔑 Emit sync event
                    const newTotal = updated.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0);
                    DeviceEventEmitter.emit('chatcontext:count_updated', { totalUnreadCount: newTotal });

                    return updated;
                } else {
                    // 🔑 OPTIMISTIC ADD: If it's a new conversation
                    const fallbackName = senderRole === 'STAFF' ? 'Medical Staff' : (senderRole === 'DOCTOR' ? 'Doctor' : 'User');
                    const rawName = msg.senderName || msg.sender_name || fallbackName;
                    const nameParts = rawName.split(' ');
                    const firstName = nameParts[0] || '';
                    const lastName = nameParts.slice(1).join(' ') || '';

                    const newConversation = {
                        id: contactId,
                        email: msg.senderEmail || '', 
                        role: senderRole,
                        profile_picture_url: msg.senderAvatar || msg.sender_avatar || null,
                        first_name: firstName,
                        last_name: lastName,
                        name: rawName,
                        unreadCount: shouldClearUnread ? 0 : 1,
                        lastMessage: messageContent,
                        lastMessageTime: messageTime,
                        lastMessageSenderId: senderId,
                        lastMessageSenderRole: senderRole,
                        sentViaStaffId: viaStaffId
                    };

                    const updated = [newConversation, ...prev];
                    
                    // 🔑 Sync count immediately
                    const newTotal = updated.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0);
                    DeviceEventEmitter.emit('chatcontext:count_updated', { totalUnreadCount: newTotal });

                    // Still refresh in background to get full server-side data (like emails, other details)
                    loadConversations(true); 
                    return updated;
                }
            });
        };

        const handleReadReceipt = (data: { messageId?: string, roomId: string; userId?: string; role?: string; contactId?: string }) => {
            const readByUserId = String(data.userId || '');
            const readByRole = String(data.role || '').toUpperCase();
            
            // 💡 SHARED READ Logic: If someone from the medical team (DOCTOR/STAFF) read it, 
            // and I am also part of the medical team, clear my unread count too.
            const isTeamRead = readByRole === 'STAFF' || readByRole === 'DOCTOR';
            const userRoleNormalized = String(user.role).toUpperCase();
            const amITeam = userRoleNormalized === 'STAFF' || userRoleNormalized === 'DOCTOR';

            if (readByUserId !== String(user.id) && !(isTeamRead && amITeam)) {
                // Not me and not a team-wide read event
                return;
            }

            // 🎯 Identify target contact ID
            const targetIds = new Set<string>();
            if (data.contactId) {
                targetIds.add(String(data.contactId));
            }

            const participants = (data.roomId || '').replace('chat_', '').split(/[-_]/).map(p => p.replace('user:', ''));
            // 🎯 For team members, we want to clear unread counts for any participant in this room
            // that might be in our conversation list (usually the Patient).
            participants.forEach(p => {
                if (p !== String(user.id)) targetIds.add(p);
            });

            if (targetIds.size > 0) {
                setConversations(prev => {
                    const updated = prev.map(c =>
                        targetIds.has(String(c.id)) ? { ...c, unreadCount: 0 } : c
                    );

                    // 🔑 Emit sync event
                    const newTotal = updated.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0);
                    DeviceEventEmitter.emit('chatcontext:count_updated', { totalUnreadCount: newTotal });

                    return updated;
                });
            } else {
                loadConversations();
            }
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
            if (contactId) {
                setActiveChatId(String(contactId));
                markAsRead(String(contactId));
            }
        };

        const handleChatClosed = (data: any) => {
            const contactId = data?.contactId || data?.detail?.contactId;
            if (contactId) {
                setActiveChatId(prev => String(prev) === String(contactId) ? null : prev);
            } else {
                setActiveChatId(null);
            }
        };

        const handleRefresh = () => {
            loadConversations(true);
        };

        // Native
        const sub1 = DeviceEventEmitter.addListener('chat:opened', handleChatOpened);
        const sub2 = DeviceEventEmitter.addListener('chat:closed', handleChatClosed);
        const sub3 = DeviceEventEmitter.addListener('contacts:refresh', handleRefresh);

        // Web
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
            window.addEventListener('chat:opened', handleChatOpened as EventListener);
            window.addEventListener('chat:closed', handleChatClosed as EventListener);
            window.addEventListener('contacts:refresh', handleRefresh as EventListener);
        }

        return () => {
            sub1.remove();
            sub2.remove();
            sub3.remove();
            if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
                window.removeEventListener('chat:opened', handleChatOpened as EventListener);
                window.removeEventListener('chat:closed', handleChatClosed as EventListener);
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
