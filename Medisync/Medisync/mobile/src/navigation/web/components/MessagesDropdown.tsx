import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useContacts } from '../../../screens/shared_chat_messages/hooks/useContacts';
import { useAuth } from '../../../context/AuthContext';
import { useWebNav } from '../WebNavContext';
import StaffSelector from '../../../screens/doctorscreen/messagesTab/StaffSelector';

interface Props {
    onClose: () => void;
}

export default function MessagesDropdown({ onClose }: Props) {
    const { user } = useAuth();
    const { openFloatingChat, msgSelectedStaff, setMsgSelectedStaff } = useWebNav();
    const [activeTab, setActiveTab] = useState('All');

    const {
        loading,
        contacts: filteredContacts,
        conversations: filteredConversations,
        formatLastMessageTime, // Keep this as it's used later
        getInitials, // Keep this as it's used later
        searchQuery,
        setSearchQuery
    } = useContacts({
        // Doctors and Staff should see patients regardless of staff selection
        includePatients: user?.role !== 'PATIENT',
        includeDoctors: user?.role !== 'PATIENT', // Patients ONLY see staff
        includeStaff: true, // Show all registered staff
        selectedStaffId: msgSelectedStaff?.id
    });

    const handleSelect = (contact: any) => {
        // Only pass selectedStaffId if messaging a patient as a doctor
        const staffId = (user?.role === 'DOCTOR' && contact.role === 'PATIENT') ? msgSelectedStaff?.id : undefined;
        openFloatingChat(contact, staffId);
        onClose();
    };

    const tabs = ['All', 'Unread'];

    // Calculate unread counts per staff to show in selector
    const staffUnreadCounts = useMemo(() => {
        const counts: Record<string, number> = {};
        if (user?.role === 'DOCTOR') {
            filteredConversations.forEach((conv: any) => {
                const staffId = conv.sentViaStaffId;
                if (staffId && (conv.unreadCount || 0) > 0) {
                    counts[staffId] = (counts[staffId] || 0) + Number(conv.unreadCount);
                }
            });
        }
        return counts;
    }, [filteredConversations, user?.role]);

    // Combine conversations and staff contacts who don't have a conversation yet
    const displayList = useMemo(() => {
        // For Doctors, require a staff selection before showing any threads
        if (user?.role === 'DOCTOR') {
            if (!msgSelectedStaff) return [];

            // Get patients who have an active conversation
            const activeConversations = filteredConversations.filter(c => c.role === 'PATIENT');

            // Get all other patients from contacts who aren't in activeConversations
            const otherPatients = filteredContacts.filter(c =>
                c.role === 'PATIENT' &&
                !activeConversations.some(conv => String(conv.id) === String(c.id))
            );

            // Return active ones first, then everyone else
            return [...activeConversations, ...otherPatients];
        }

        const conversationsRaw = user?.role === 'PATIENT'
            ? filteredConversations.filter(c => c.role === 'STAFF') // Patients only see staff threads
            : filteredConversations;

        // Get staff from contacts who aren't already in the conversations list
        const staffContacts = filteredContacts.filter(c =>
            c.role === 'STAFF' && !conversationsRaw.some(conv => String(conv.id) === String(c.id))
        );

        // Show conversations first, then other staff
        return [...conversationsRaw, ...staffContacts];
    }, [filteredConversations, filteredContacts, user?.role, msgSelectedStaff]);

    return (
        <View style={styles.dropdown}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.title}>Chats</Text>
                <View style={styles.headerIcons}>
                    <TouchableOpacity style={styles.iconCircle}>
                        <Ionicons name="ellipsis-horizontal" size={18} color="#050505" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.iconCircle}>
                        <Ionicons name="expand-outline" size={18} color="#050505" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.iconCircle}>
                        <Ionicons name="create-outline" size={18} color="#050505" />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Staff Selector for Doctors */}
            {user?.role === 'DOCTOR' && (
                <View style={styles.staffSelectorSection}>
                    <StaffSelector
                        selectedStaff={msgSelectedStaff}
                        onStaffSelect={setMsgSelectedStaff}
                        compact={true}
                        unreadCounts={staffUnreadCounts}
                    />
                </View>
            )}

            {/* Search - Hidden for Doctors */}
            {user?.role !== 'DOCTOR' && (
                <View style={styles.searchSection}>
                    <View style={styles.searchBar}>
                        <Ionicons name="search-outline" size={18} color="#65676b" style={{ marginLeft: 12 }} />
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Search Messenger"
                            placeholderTextColor="#65676b"
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                        />
                    </View>
                </View>
            )}

            {/* Tabs - Hidden for Doctors */}
            {user?.role !== 'DOCTOR' && (
                <View style={styles.tabsRow}>
                    {tabs.map(tab => (
                        <TouchableOpacity
                            key={tab}
                            style={[styles.tab, activeTab === tab && styles.activeTab]}
                            onPress={() => setActiveTab(tab)}
                        >
                            <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>{tab}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}

            {/* List */}
            <ScrollView style={styles.list} showsVerticalScrollIndicator={true}>
                {loading ? (
                    <ActivityIndicator size="small" color="#0084ff" style={{ marginVertical: 40 }} />
                ) : displayList.length === 0 ? (
                    <View style={styles.empty}>
                        <View style={styles.emptyIcon}>
                            <Ionicons name="chatbubbles-outline" size={48} color="#bccad6" />
                        </View>
                        <Text style={styles.emptyText}>
                            {user?.role === 'DOCTOR' && !msgSelectedStaff
                                ? 'Select a staff member to view conversations'
                                : 'No recent messages'}
                        </Text>
                    </View>
                ) : (
                    displayList.map((item) => {
                        // Filter unread if on Unread tab
                        if (activeTab === 'Unread' && (item.unreadCount || 0) === 0) return null;

                        return (
                            <TouchableOpacity
                                key={item.id}
                                style={styles.item}
                                onPress={() => handleSelect(item)}
                            >
                                <View style={styles.avatarContainer}>
                                    <View style={styles.avatar}>
                                        <Text style={styles.avatarText}>{getInitials(item.first_name, item.last_name)}</Text>
                                    </View>
                                    <View style={styles.onlineBadge} />
                                </View>
                                <View style={styles.content}>
                                    <Text style={[styles.name, (item.unreadCount || 0) > 0 && styles.unreadName]} numberOfLines={1}>
                                        {item.first_name} {item.last_name}
                                    </Text>
                                    <View style={styles.messageRow}>
                                        <Text style={[styles.preview, (item.unreadCount || 0) > 0 && styles.unreadPreview]} numberOfLines={1}>
                                            {(item.unreadCount || 0) > 0 ? (item.lastMessage || 'New message') : (item.lastMessage || 'No messages yet')}
                                        </Text>
                                        <View style={styles.dotSeparator} />
                                        <Text style={styles.time}>{formatLastMessageTime(item.lastMessageTime)}</Text>
                                    </View>
                                </View>
                                {(item.unreadCount || 0) > 0 && (
                                    <View style={styles.unreadDot}>
                                        <Text style={styles.unreadBadgeText}>
                                            {(item.unreadCount || 0) > 99 ? '99+' : (item.unreadCount || 0)}
                                        </Text>
                                    </View>
                                )}
                            </TouchableOpacity>
                        );
                    })
                )}
                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    dropdown: {
        position: 'absolute',
        top: 54,
        right: -210, // Full pidpid sa edge (aligned to the absolute right)
        width: 440,
        maxHeight: 900, // Even taller as requested
        backgroundColor: '#fff',
        borderRadius: 12,
        boxShadow: '0 12px 28px 0 rgba(0, 0, 0, 0.2), 0 2px 4px 0 rgba(0, 0, 0, 0.1), inset 0 0 0 1px rgba(255, 255, 255, 0.5)',
        zIndex: 5000,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
    },
    header: {
        paddingTop: 16,
        paddingHorizontal: 16,
        paddingBottom: 4,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: '800',
        color: '#050505',
    },
    headerIcons: {
        flexDirection: 'row',
        gap: 10,
    },
    iconCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#f0f2f5',
        alignItems: 'center',
        justifyContent: 'center',
    },
    searchSection: {
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f0f2f5',
        borderRadius: 24,
        height: 40,
    },
    searchInput: {
        flex: 1,
        fontSize: 15,
        paddingHorizontal: 12,
        color: '#050505',
        outlineStyle: 'none',
    } as any,
    staffSelectorSection: {
        paddingHorizontal: 16,
        paddingBottom: 8,
    },
    tabsRow: {
        flexDirection: 'row',
        paddingHorizontal: 12,
        paddingVertical: 4,
        gap: 6,
    },
    tab: {
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 20,
    },
    activeTab: {
        backgroundColor: '#e7f3ff',
    },
    tabText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#65676b',
    },
    activeTabText: {
        color: '#0064d1',
    },
    list: {
        flex: 1,
    },
    item: {
        flexDirection: 'row',
        paddingVertical: 16, // Tall chat items
        paddingHorizontal: 12,
        alignItems: 'center',
        marginHorizontal: 8,
        borderRadius: 12,
        cursor: 'pointer',
    } as any,
    avatarContainer: {
        position: 'relative',
        marginRight: 14,
    },
    avatar: {
        width: 64, // Bigger avatars
        height: 64,
        borderRadius: 32,
        backgroundColor: '#0084ff',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        color: '#fff',
        fontSize: 20,
        fontWeight: 'bold',
    },
    onlineBadge: {
        position: 'absolute',
        bottom: 2,
        right: 2,
        width: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: '#31a24c',
        borderWidth: 3,
        borderColor: '#fff',
    },
    content: {
        flex: 1,
        paddingRight: 10,
    },
    name: {
        fontSize: 16,
        fontWeight: '400', // Normal for read
        color: '#65676b', // Gray for read
        marginBottom: 4,
    },
    unreadName: {
        fontWeight: '700', // Semi-bold for unread
        color: '#050505', // Black for unread
    },
    messageRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    preview: {
        fontSize: 14,
        color: '#65676b',
        maxWidth: '70%',
    },
    unreadPreview: {
        color: '#050505',
        fontWeight: '700',
    },
    dotSeparator: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#65676b',
        marginHorizontal: 6,
    },
    time: {
        fontSize: 13,
        color: '#65676b',
    },
    unreadDot: {
        minWidth: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: '#0084ff',
        marginLeft: 8,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
        borderWidth: 1,
        borderColor: '#fff',
    },
    unreadBadgeText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: 'bold',
    },
    empty: {
        paddingVertical: 80,
        alignItems: 'center',
    },
    emptyIcon: {
        marginBottom: 16,
        opacity: 0.5,
    },
    emptyText: {
        color: '#65676b',
        fontSize: 16,
        fontWeight: '500',
    },
});
